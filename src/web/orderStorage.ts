import type { OrderConfirmation, OrderItemRequest } from '../shared/contracts.ts'

const cartKey = 'nvendas.cart'
const ordersKey = 'nvendas.orders'
const maxSavedOrders = 30

export interface SavedOrder extends Omit<OrderConfirmation, 'whatsappUrl'> {
  items: OrderItemRequest[]
}

function isOrderItem(value: unknown): value is OrderItemRequest {
  if (typeof value !== 'object' || value === null) return false
  const { productCode, quantity } = value as Partial<OrderItemRequest>
  return typeof productCode === 'string' && Number.isInteger(quantity) && Number(quantity) > 0
}

function isSavedOrder(value: unknown): value is SavedOrder {
  if (typeof value !== 'object' || value === null) return false
  const order = value as Partial<SavedOrder>
  return (
    typeof order.orderNumber === 'string' &&
    typeof order.erpOrderNumber === 'number' &&
    typeof order.totalCents === 'number' &&
    typeof order.createdAt === 'string' &&
    !Number.isNaN(Date.parse(order.createdAt)) &&
    Array.isArray(order.items) &&
    order.items.every(isOrderItem)
  )
}

function readList<Item>(key: string, isItem: (value: unknown) => value is Item): Item[] {
  try {
    const storedValue: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(storedValue) ? storedValue.filter(isItem) : []
  } catch {
    return []
  }
}

function storeList(key: string, items: unknown[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items))
  } catch {
    // Navegação privada pode bloquear o armazenamento; a compra continua sem ele.
  }
}

export const readCart = () => readList(cartKey, isOrderItem)
export const storeCart = (items: OrderItemRequest[]) => storeList(cartKey, items)
export const readOrders = () => readList(ordersKey, isSavedOrder)

export const deleteOrders = () => storeList(ordersKey, [])

export function saveOrder(confirmation: OrderConfirmation, items: OrderItemRequest[]): SavedOrder[] {
  const { whatsappUrl: _whatsappUrl, ...orderDetails } = confirmation
  const orders = [{ ...orderDetails, items }, ...readOrders()].slice(0, maxSavedOrders)
  storeList(ordersKey, orders)
  return orders
}
