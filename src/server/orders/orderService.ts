import { randomInt } from 'node:crypto'
import type { OrderConfirmation, OrderItemRequest, OrderRequest, Product } from '../../shared/contracts.ts'
import type { CatalogRepository } from '../catalog/catalogRepository.ts'
import { OrderError } from './orderError.ts'
import { buildOrderMessage, buildWhatsappUrl, type OrderLine } from './whatsappMessage.ts'

const orderNumberAlphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const orderNumberLength = 6
const maxRememberedOrders = 1000

interface RememberedOrder {
  fingerprint: string
  confirmation: Promise<OrderConfirmation>
}

interface OrderServiceOptions {
  catalogRepository: CatalogRepository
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
    totalCents: item.quantity * product.priceCents,
  }
}

export class OrderService {
  private readonly options: OrderServiceOptions
  private readonly rememberedOrders = new Map<string, RememberedOrder>()

  constructor(options: OrderServiceOptions) {
    this.options = options
  }

  async createOrder(request: OrderRequest): Promise<OrderConfirmation> {
    const fingerprint = JSON.stringify([request.expectedTotalCents, request.items])
    const rememberedOrder = this.rememberedOrders.get(request.requestKey)
    if (rememberedOrder) {
      if (rememberedOrder.fingerprint !== fingerprint) {
        throw new OrderError('requestKeyReused', 'O pedido mudou durante o envio. Tente de novo.')
      }
      return rememberedOrder.confirmation
    }

    const confirmation = this.confirmOrder(request)
    this.rememberOrder(request.requestKey, { fingerprint, confirmation })
    try {
      return await confirmation
    } catch (error) {
      this.rememberedOrders.delete(request.requestKey)
      throw error
    }
  }

  private async confirmOrder(request: OrderRequest): Promise<OrderConfirmation> {
    const { catalogRepository, priceTableCode, storeWhatsappNumber } = this.options
    const productCodes = request.items.map((item) => item.productCode)
    const products = await catalogRepository.findProductsByCodes(productCodes, priceTableCode)
    const productsByCode = new Map(products.map((product) => [product.code, product]))
    const lines = request.items.map((item) => createOrderLine(item, productsByCode.get(item.productCode)))
    const totalCents = lines.reduce((total, line) => total + line.totalCents, 0)

    if (totalCents !== request.expectedTotalCents) {
      throw new OrderError('priceChanged', 'O preço mudou. Confira o novo total antes de fechar.')
    }

    const orderNumber = createOrderNumber()
    const message = buildOrderMessage(orderNumber, lines, totalCents)
    return { orderNumber, totalCents, whatsappUrl: buildWhatsappUrl(storeWhatsappNumber, message) }
  }

  private rememberOrder(requestKey: string, order: RememberedOrder): void {
    if (this.rememberedOrders.size >= maxRememberedOrders) {
      const oldestKey = this.rememberedOrders.keys().next().value
      if (oldestKey) this.rememberedOrders.delete(oldestKey)
    }
    this.rememberedOrders.set(requestKey, order)
  }
}
