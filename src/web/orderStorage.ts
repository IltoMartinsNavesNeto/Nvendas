import type { OrderItemRequest } from '../shared/contracts.ts'

type StorageKey = 'nvendas.cart' | 'nvendas.lastOrder'

function isOrderItem(value: unknown): value is OrderItemRequest {
  if (typeof value !== 'object' || value === null) return false
  const { productCode, quantity } = value as Partial<OrderItemRequest>
  return typeof productCode === 'string' && Number.isInteger(quantity) && Number(quantity) > 0
}

export function readStoredItems(key: StorageKey): OrderItemRequest[] {
  try {
    const storedValue: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(storedValue) ? storedValue.filter(isOrderItem) : []
  } catch {
    return []
  }
}

export function storeItems(key: StorageKey, items: OrderItemRequest[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items))
  } catch {
    // Navegação privada pode bloquear o armazenamento; a compra continua sem ele.
  }
}
