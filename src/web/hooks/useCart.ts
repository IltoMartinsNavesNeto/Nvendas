import { useEffect, useState } from 'react'
import {
  maxItemsPerOrder,
  maxQuantityPerItem,
  type OrderItemRequest,
  type Product,
} from '../../shared/contracts.ts'
import { fetchProductsByCodes } from '../apiClient.ts'
import type { OrderStorage } from '../orderStorage.ts'

export interface CartLine {
  product: Product
  quantity: number
}

function limitQuantity(quantity: number, product: Product): number {
  const { quantityStep, stockQuantity } = product
  const largestQuantity = Math.floor(Math.min(stockQuantity, maxQuantityPerItem) / quantityStep) * quantityStep
  const roundedQuantity = Math.ceil((Math.trunc(quantity) || 0) / quantityStep) * quantityStep
  return Math.max(0, Math.min(roundedQuantity, largestQuantity))
}

async function loadCartLines(items: OrderItemRequest[]): Promise<CartLine[]> {
  const products = await fetchProductsByCodes(items.map((item) => item.productCode))
  const productsByCode = new Map(products.map((product) => [product.code, product]))
  return items.flatMap(({ productCode, quantity }) => {
    const product = productsByCode.get(productCode)
    const availableQuantity = product ? limitQuantity(quantity, product) : 0
    return product && availableQuantity > 0 ? [{ product, quantity: availableQuantity }] : []
  })
}

export function toOrderItems(lines: CartLine[]): OrderItemRequest[] {
  return lines.map(({ product, quantity }) => ({ productCode: product.code, quantity }))
}

export type Cart = ReturnType<typeof useCart>

export function useCart(storage: OrderStorage) {
  const [lines, setLines] = useState<CartLine[]>([])
  const [isRestored, setIsRestored] = useState(false)

  useEffect(() => {
    let isCurrent = true
    loadCartLines(storage.readCart()).then(
      (restoredLines) => {
        if (!isCurrent) return
        setLines((current) => (current.length > 0 ? current : restoredLines))
        setIsRestored(true)
      },
      // Sem conexão, o carrinho salvo é mantido até a próxima abertura ou alteração.
      () => undefined,
    )
    return () => {
      isCurrent = false
    }
  }, [])

  useEffect(() => {
    if (isRestored || lines.length > 0) storage.storeCart(toOrderItems(lines))
  }, [lines, isRestored])

  function changeQuantity(product: Product, requestedQuantity: number) {
    const quantity = limitQuantity(requestedQuantity, product)
    setIsRestored(true)
    setLines((current) => {
      const isInCart = current.some((line) => line.product.code === product.code)
      if (quantity === 0) return current.filter((line) => line.product.code !== product.code)
      if (isInCart) {
        return current.map((line) => (line.product.code === product.code ? { product, quantity } : line))
      }
      return current.length < maxItemsPerOrder ? [...current, { product, quantity }] : current
    })
  }

  async function replaceItems(items: OrderItemRequest[]): Promise<CartLine[]> {
    const nextLines = await loadCartLines(items)
    setIsRestored(true)
    setLines(nextLines)
    return nextLines
  }

  function clearCart() {
    setIsRestored(true)
    setLines([])
  }

  return {
    lines,
    totalCents: lines.reduce((total, line) => total + line.quantity * line.product.priceCents, 0),
    quantitiesByCode: new Map(lines.map((line) => [line.product.code, line.quantity])),
    changeQuantity,
    replaceItems,
    clearCart,
  }
}
