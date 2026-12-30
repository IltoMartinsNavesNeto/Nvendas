import { useRef, useState } from 'react'
import type { OrderConfirmation } from '../../shared/contracts.ts'
import { ApiRequestError, createOrder, getErrorMessage } from '../apiClient.ts'
import { readOrders, saveOrder } from '../orderStorage.ts'
import { toOrderItems, type useCart } from './useCart.ts'

interface CheckoutAttempt {
  fingerprint: string
  requestKey: string
}

function createRequestKey(): string {
  const randomBytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function useCheckout(cart: ReturnType<typeof useCart>) {
  const [orders, setOrders] = useState(readOrders)
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null)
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

  return { orders, confirmation, isSending, errorMessage, submitOrder, reset }
}
