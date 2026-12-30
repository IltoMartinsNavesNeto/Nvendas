import { useRef, useState } from 'react'
import type { OrderConfirmation } from '../../shared/contracts.ts'
import { ApiRequestError, createOrder, getErrorMessage } from '../apiClient.ts'
import { deleteOrders, readOrders, saveOrder } from '../orderStorage.ts'
import { toOrderItems, type Cart } from './useCart.ts'

interface CheckoutAttempt {
  fingerprint: string
  requestKey: string
}

function createRequestKey(): string {
  const randomBytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function useCheckout(cart: Cart) {
  const [orders, setOrders] = useState(readOrders)
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null)
  const [finishedOrderCount, setFinishedOrderCount] = useState(0)
  const [isSending, setIsSending] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const attemptRef = useRef<CheckoutAttempt | null>(null)

  function getRequestKey(fingerprint: string): string {
    if (attemptRef.current?.fingerprint !== fingerprint) {
      attemptRef.current = { fingerprint, requestKey: createRequestKey() }
    }
    return attemptRef.current.requestKey
  }

  async function submitOrder() {
    const items = toOrderItems(cart.lines)
    const requestKey = getRequestKey(JSON.stringify([cart.totalCents, items]))
    setIsSending(true)
    setErrorMessage('')
    try {
      const order = await createOrder({ requestKey, expectedTotalCents: cart.totalCents, items })
      setConfirmation(order)
      setOrders(saveOrder(order, items))
      setFinishedOrderCount((count) => count + 1)
      attemptRef.current = null
      cart.clearCart()
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
      if (error instanceof ApiRequestError) await cart.replaceItems(items).catch(() => undefined)
    } finally {
      setIsSending(false)
    }
  }

  function reset() {
    setConfirmation(null)
    setErrorMessage('')
  }

  function clearOrders() {
    deleteOrders()
    setOrders([])
  }

  return { orders, confirmation, finishedOrderCount, isSending, errorMessage, submitOrder, clearOrders, reset }
}
