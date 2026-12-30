import { randomInt } from 'node:crypto'
import type {
  OrderConfirmation,
  OrderItemRequest,
  OrderRequest,
  Product,
  Quote,
  QuoteRequest,
} from '../../shared/contracts.ts'
import type { CatalogRepository } from '../catalog/catalogRepository.ts'
import type { CustomerRecord } from '../customers/customerRepository.ts'
import type { ErpOrder, ErpOrderGateway } from '../erp/erpOrderGateway.ts'
import { evaluateOrder } from '../sales/orderRules.ts'
import type { SalesPolicy } from '../sales/salesPolicy.ts'
import { OrderError } from './orderError.ts'
import { buildOrderSummary, buildWhatsappUrl, type OrderLine } from './orderSummary.ts'

const orderNumberAlphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const orderNumberLength = 6
const maxRememberedOrders = 1000

/** Quem compra e em quais condições, sempre definido pela sessão no servidor. */
export interface Buyer {
  login: string
  customer: CustomerRecord
  priceTableCode: string
  maxDiscountPercent: number
}

interface PricedOrder {
  lines: OrderLine[]
  quote: Quote
  paymentTermName: string
  deliveryName: string
}

interface RememberedOrder {
  fingerprint: string
  order?: OrderConfirmation
  processing?: Promise<OrderConfirmation>
}

interface OrderServiceOptions {
  catalogRepository: CatalogRepository
  orderGateway: ErpOrderGateway
  reportError: (error: unknown) => void
  salesPolicy: SalesPolicy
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
  if (item.quantity % product.quantityStep !== 0) {
    throw new OrderError('invalidQuantity', `${product.name}: vendido de ${product.quantityStep} em ${product.quantityStep}.`)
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

function findChoice<Choice extends { code: string }>(choices: Choice[], code: string): Choice {
  const choice = choices.find((option) => option.code === code)
  if (!choice) throw new OrderError('businessRule', 'Escolha de novo o pagamento e a entrega.')
  return choice
}

export class OrderService {
  private readonly options: OrderServiceOptions
  private readonly rememberedOrders = new Map<string, RememberedOrder>()

  constructor(options: OrderServiceOptions) {
    this.options = options
  }

  async quoteOrder(request: QuoteRequest, buyer: Buyer): Promise<Quote> {
    return (await this.priceOrder(request, buyer)).quote
  }

  async placeOrder(request: OrderRequest, buyer: Buyer): Promise<OrderConfirmation> {
    const memoryKey = JSON.stringify([buyer.login, buyer.customer.code, request.requestKey])
    const rememberedOrder = this.rememberOrder(memoryKey, request)
    rememberedOrder.processing ??= this.processOrder(request, buyer, rememberedOrder)
    try {
      return await rememberedOrder.processing
    } finally {
      rememberedOrder.processing = undefined
      if (!rememberedOrder.order) this.rememberedOrders.delete(memoryKey)
    }
  }

  // Lançar e confirmar são passos separados para que repetir o envio não lance o pedido de novo.
  private async processOrder(
    request: OrderRequest,
    buyer: Buyer,
    rememberedOrder: RememberedOrder,
  ): Promise<OrderConfirmation> {
    rememberedOrder.order ??= await this.launchOrder(request, buyer)
    if (rememberedOrder.order.status === 'awaitingConfirmation') {
      rememberedOrder.order = await this.confirmOrder(rememberedOrder.order)
    }
    return rememberedOrder.order
  }

  private async launchOrder(request: OrderRequest, buyer: Buyer): Promise<OrderConfirmation> {
    const { quote, ...pricedOrder } = await this.priceOrder(request, buyer)
    const [firstIssue] = quote.issues
    if (firstIssue) throw new OrderError('businessRule', firstIssue.message)
    if (quote.totalCents !== request.expectedTotalCents) {
      throw new OrderError('priceChanged', 'O preço mudou. Confira o novo total antes de confirmar.')
    }

    const orderNumber = createOrderNumber()
    const { purchaseNumber, notes } = request
    const erpOrderNumber = await this.sendToErp({
      orderNumber,
      customerCode: buyer.customer.code,
      lines: pricedOrder.lines,
      discountCents: quote.discountCents,
      deliveryFeeCents: quote.deliveryFeeCents,
      purchaseNumber,
      notes,
    })
    const summary = buildOrderSummary({
      ...pricedOrder,
      orderNumber,
      erpOrderNumber,
      customerName: buyer.customer.name,
      quote,
      purchaseNumber,
      notes,
    })
    return {
      orderNumber,
      erpOrderNumber,
      status: 'awaitingConfirmation',
      createdAt: new Date().toISOString(),
      totalCents: quote.totalCents,
      summary,
      whatsappUrl: buildWhatsappUrl(this.options.storeWhatsappNumber, summary),
    }
  }

  private async priceOrder(request: QuoteRequest, buyer: Buyer): Promise<PricedOrder> {
    const { salesPolicy } = this.options
    const paymentTerm = findChoice(salesPolicy.paymentTerms, request.paymentTermCode)
    const delivery = findChoice(salesPolicy.deliveryOptions, request.deliveryCode)
    const lines = await this.createOrderLines(request.items, buyer.priceTableCode)
    const quote = evaluateOrder({
      subtotalCents: lines.reduce((total, line) => total + line.totalCents, 0),
      customer: buyer.customer,
      paymentTerm,
      delivery,
      discountPercent: request.discountPercent,
      maxDiscountPercent: buyer.maxDiscountPercent,
      minimumOrderCents: salesPolicy.minimumOrderCents,
      minimumInstallmentCents: salesPolicy.minimumInstallmentCents,
    })
    return { lines, quote, paymentTermName: paymentTerm.name, deliveryName: delivery.name }
  }

  private async createOrderLines(items: OrderItemRequest[], priceTableCode: string): Promise<OrderLine[]> {
    const productCodes = items.map((item) => item.productCode)
    const products = await this.options.catalogRepository.findProductsByCodes(productCodes, priceTableCode)
    const productsByCode = new Map(products.map((product) => [product.code, product]))
    return items.map((item) => createOrderLine(item, productsByCode.get(item.productCode)))
  }

  private async sendToErp(order: ErpOrder): Promise<number> {
    try {
      return await this.options.orderGateway.launchOrder(order)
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

  private rememberOrder(memoryKey: string, request: OrderRequest): RememberedOrder {
    const fingerprint = JSON.stringify(request)
    const existingOrder = this.rememberedOrders.get(memoryKey)
    if (existingOrder) {
      if (existingOrder.fingerprint === fingerprint) return existingOrder
      throw new OrderError('requestKeyReused', 'O pedido mudou durante o envio. Tente de novo.')
    }

    if (this.rememberedOrders.size >= maxRememberedOrders) {
      const oldestKey = this.rememberedOrders.keys().next().value
      if (oldestKey) this.rememberedOrders.delete(oldestKey)
    }
    const rememberedOrder: RememberedOrder = { fingerprint }
    this.rememberedOrders.set(memoryKey, rememberedOrder)
    return rememberedOrder
  }
}
