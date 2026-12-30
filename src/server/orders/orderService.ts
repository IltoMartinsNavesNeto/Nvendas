import { randomInt } from 'node:crypto'
import type { OrderConfirmation, OrderItemRequest, OrderRequest, Product } from '../../shared/contracts.ts'
import type { CatalogRepository } from '../catalog/catalogRepository.ts'
import type { ErpOrderGateway } from '../erp/erpOrderGateway.ts'
import { OrderError } from './orderError.ts'
import { buildOrderMessage, buildWhatsappUrl, type OrderLine } from './whatsappMessage.ts'

const orderNumberAlphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const orderNumberLength = 6
const maxRememberedOrders = 1000

interface RememberedOrder {
  fingerprint: string
  order?: OrderConfirmation
  processing?: Promise<OrderConfirmation>
}

interface OrderServiceOptions {
  catalogRepository: CatalogRepository
  orderGateway: ErpOrderGateway
  reportError: (error: unknown) => void
  priceTableCode: string
  storeWhatsappNumber: string
}

function createOrderNumber(): string {
  const characters = Array.from(
    { length: orderNumberLength },
    () => orderNumberAlphabet[randomInt(orderNumberAlphabet.length)],
  )
  return `N-${characters.join('')}`
}

function createOrderLine(item: OrderItemRequest, product: Product | undefined): OrderLine {
  if (!product) {
    throw new OrderError('productUnavailable', 'Um produto saiu do catálogo. Atualizamos seu pedido.')
  }
  if (item.quantity > product.stockQuantity) {
    throw new OrderError('insufficientStock', `${product.name}: restam ${product.stockQuantity} em estoque.`)
  }
  return {
    name: product.name,
    code: product.code,
    quantity: item.quantity,
    unit: product.unit,
    unitPriceCents: product.priceCents,
    totalCents: item.quantity * product.priceCents,
  }
}

export class OrderService {
  private readonly options: OrderServiceOptions
  private readonly rememberedOrders = new Map<string, RememberedOrder>()

  constructor(options: OrderServiceOptions) {
    this.options = options
  }

  async placeOrder(request: OrderRequest): Promise<OrderConfirmation> {
    const rememberedOrder = this.rememberOrder(request)
    rememberedOrder.processing ??= this.processOrder(request, rememberedOrder)
    try {
      return await rememberedOrder.processing
    } finally {
      rememberedOrder.processing = undefined
      if (!rememberedOrder.order) this.rememberedOrders.delete(request.requestKey)
    }
  }

  // Lançar e confirmar são passos separados para que repetir o envio não lance o pedido de novo.
  private async processOrder(request: OrderRequest, rememberedOrder: RememberedOrder): Promise<OrderConfirmation> {
    rememberedOrder.order ??= await this.launchOrder(request)
    if (rememberedOrder.order.status === 'awaitingConfirmation') {
      rememberedOrder.order = await this.confirmOrder(rememberedOrder.order)
    }
    return rememberedOrder.order
  }

  private async launchOrder(request: OrderRequest): Promise<OrderConfirmation> {
    const lines = await this.createOrderLines(request.items)
    const totalCents = lines.reduce((total, line) => total + line.totalCents, 0)
    if (totalCents !== request.expectedTotalCents) {
      throw new OrderError('priceChanged', 'O preço mudou. Confira o novo total antes de confirmar.')
    }

    const orderNumber = createOrderNumber()
    const erpOrderNumber = await this.sendToErp(orderNumber, lines)
    const message = buildOrderMessage(orderNumber, erpOrderNumber, lines, totalCents)
    return {
      orderNumber,
      erpOrderNumber,
      status: 'awaitingConfirmation',
      createdAt: new Date().toISOString(),
      totalCents,
      whatsappUrl: buildWhatsappUrl(this.options.storeWhatsappNumber, message),
    }
  }

  private async createOrderLines(items: OrderItemRequest[]): Promise<OrderLine[]> {
    const { catalogRepository, priceTableCode } = this.options
    const productCodes = items.map((item) => item.productCode)
    const products = await catalogRepository.findProductsByCodes(productCodes, priceTableCode)
    const productsByCode = new Map(products.map((product) => [product.code, product]))
    return items.map((item) => createOrderLine(item, productsByCode.get(item.productCode)))
  }

  private async sendToErp(orderNumber: string, lines: OrderLine[]): Promise<number> {
    try {
      return await this.options.orderGateway.launchOrder({ orderNumber, lines })
    } catch (error) {
      this.options.reportError(error)
      throw new OrderError('erpUnavailable', 'O Sankhya não respondeu. Seu carrinho continua salvo.')
    }
  }

  private async confirmOrder(order: OrderConfirmation): Promise<OrderConfirmation> {
    try {
      await this.options.orderGateway.confirmOrder(order.erpOrderNumber)
      return { ...order, status: 'confirmed' }
    } catch (error) {
      this.options.reportError(error)
      return order
    }
  }

  private rememberOrder(request: OrderRequest): RememberedOrder {
    const fingerprint = JSON.stringify([request.expectedTotalCents, request.items])
    const existingOrder = this.rememberedOrders.get(request.requestKey)
    if (existingOrder) {
      if (existingOrder.fingerprint === fingerprint) return existingOrder
      throw new OrderError('requestKeyReused', 'O pedido mudou durante o envio. Tente de novo.')
    }

    if (this.rememberedOrders.size >= maxRememberedOrders) {
      const oldestKey = this.rememberedOrders.keys().next().value
      if (oldestKey) this.rememberedOrders.delete(oldestKey)
    }
    const rememberedOrder: RememberedOrder = { fingerprint }
    this.rememberedOrders.set(request.requestKey, rememberedOrder)
    return rememberedOrder
  }
}
