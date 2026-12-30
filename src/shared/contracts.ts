export const maxQuantityPerItem = 9999
export const maxItemsPerOrder = 100

export interface Product {
  code: string
  name: string
  category: string
  unit: string
  priceCents: number
  stockQuantity: number
}

export interface ProductPage {
  products: Product[]
  totalProducts: number
  hasNextPage: boolean
}

export interface OrderItemRequest {
  productCode: string
  quantity: number
}

export interface OrderRequest {
  requestKey: string
  expectedTotalCents: number
  items: OrderItemRequest[]
}

export interface PriceTable {
  code: string
  name: string
}

export interface StoreInfo {
  priceTables: PriceTable[]
  orderPriceTableCode: string
  notice: string
}

export type OrderStatus = 'confirmed' | 'awaitingConfirmation'

export interface OrderConfirmation {
  orderNumber: string
  erpOrderNumber: number
  status: OrderStatus
  createdAt: string
  totalCents: number
  whatsappUrl: string
}

export type ApiErrorCode =
  | 'invalidRequest'
  | 'productUnavailable'
  | 'insufficientStock'
  | 'priceChanged'
  | 'requestKeyReused'
  | 'erpUnavailable'
  | 'tooManyRequests'
  | 'unexpectedError'

export interface ApiError {
  code: ApiErrorCode
  message: string
}

export interface PaymentTerm {
  code: string
  name: string
  /** Um prazo em dias para cada parcela. Zero é à vista. */
  dueInDays: number[]
  discountPercent: number
}

export interface DeliveryOption {
  code: string
  name: string
  feeCents: number
  /** A partir deste valor a entrega é grátis. */
  freeFromCents: number | null
  businessDays: number | null
}

export interface Installment {
  dueInDays: number
  amountCents: number
}

export type RuleCode =
  | 'customerBlocked'
  | 'minimumOrder'
  | 'discountAboveLimit'
  | 'overdueInvoices'
  | 'creditExceeded'
  | 'minimumInstallment'

export interface RuleIssue {
  code: RuleCode
  message: string
}

export interface Quote {
  subtotalCents: number
  discountCents: number
  deliveryFeeCents: number
  totalCents: number
  installments: Installment[]
  /** O pedido só pode ser confirmado com esta lista vazia. */
  issues: RuleIssue[]
  /** Valor que falta para a entrega grátis, quando existe essa opção. */
  missingForFreeDeliveryCents: number
}

export interface Customer {
  code: string
  name: string
  isBlocked: boolean
  overdueInvoiceCount: number
  /** Nulo quando o cadastro não informa um limite. */
  creditLimitCents: number | null
  openBalanceCents: number
}

export type UserRole = 'buyer' | 'seller'

export function getAvailableCreditCents({ creditLimitCents, openBalanceCents }: Customer): number | null {
  return creditLimitCents === null ? null : Math.max(0, creditLimitCents - openBalanceCents)
}
