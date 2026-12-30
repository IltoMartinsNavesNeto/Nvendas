import type { OrderConfirmation, OrderItemRequest } from '../shared/contracts.ts'

const maxSavedOrders = 30

export interface SavedOrder extends Omit<OrderConfirmation, 'whatsappUrl' | 'summary'> {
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

export type OrderStorage = ReturnType<typeof createOrderStorage>

/** Separa por usuário e cliente, para um não ver o pedido do outro no mesmo aparelho. */
export function createOrderStorage(login: string, customerCode: string) {
  const cartKey = `nvendas.cart.${login}.${customerCode}`
  const ordersKey = `nvendas.orders.${login}.${customerCode}`
  const readOrders = () => readList(ordersKey, isSavedOrder)
  return {
    readCart: () => readList(cartKey, isOrderItem),
    storeCart: (items: OrderItemRequest[]) => storeList(cartKey, items),
    readOrders,
    deleteOrders: () => storeList(ordersKey, []),
    saveOrder(confirmation: OrderConfirmation, items: OrderItemRequest[]): SavedOrder[] {
      const { whatsappUrl: _whatsappUrl, summary: _summary, ...orderDetails } = confirmation
      const orders = [{ ...orderDetails, items }, ...readOrders()].slice(0, maxSavedOrders)
      storeList(ordersKey, orders)
      return orders
    },
  }
}
