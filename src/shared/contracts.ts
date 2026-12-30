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

export interface StoreInfo {
  categories: string[]
  isSimulation: boolean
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
