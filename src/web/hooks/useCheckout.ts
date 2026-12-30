import { useEffect, useRef, useState } from 'react'
import type { OrderConfirmation, Session } from '../../shared/contracts.ts'
import { ApiRequestError, createOrder, getErrorMessage } from '../apiClient.ts'
import type { OrderStorage } from '../orderStorage.ts'
import { toOrderItems, type Cart } from './useCart.ts'
import { useQuote } from './useQuote.ts'

interface CheckoutAttempt {
  fingerprint: string
  requestKey: string
}

export interface OrderChoices {
  paymentTermCode: string
  deliveryCode: string
  discountPercent: number
  purchaseNumber: string
  notes: string
}

function createRequestKey(): string {
  const randomBytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function createChoices({ paymentTerms, deliveryOptions }: Session): OrderChoices {
  return {
    paymentTermCode: paymentTerms[0]?.code ?? '',
    deliveryCode: deliveryOptions[0]?.code ?? '',
    discountPercent: 0,
    purchaseNumber: '',
    notes: '',
  }
}

export type Checkout = ReturnType<typeof useCheckout>

export function useCheckout(cart: Cart, session: Session, storage: OrderStorage) {
  const [orders, setOrders] = useState(storage.readOrders)
  const [choices, setChoices] = useState(() => createChoices(session))
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null)
  const [finishedOrderCount, setFinishedOrderCount] = useState(0)
  const [isSending, setIsSending] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const attemptRef = useRef<CheckoutAttempt | null>(null)
  const refreshedQuoteRef = useRef<unknown>(null)

  const items = toOrderItems(cart.lines)
  const { paymentTermCode, deliveryCode, discountPercent } = choices
  const { quote, isCurrent, errorMessage: quoteErrorMessage, reload } = useQuote({
    items,
    paymentTermCode,
    deliveryCode,
    discountPercent,
  })

  const { replaceItems, totalCents: cartTotalCents } = cart
  const hasOldPrices = isCurrent && quote !== null && quote.subtotalCents !== cartTotalCents
  useEffect(() => {
    // O preço mudou desde que o produto entrou no carrinho; busca de novo uma vez por cotação.
    if (!hasOldPrices || refreshedQuoteRef.current === quote) return
    refreshedQuoteRef.current = quote
    replaceItems(items).catch(() => undefined)
  }, [hasOldPrices, quote])

  function getRequestKey(fingerprint: string): string {
    if (attemptRef.current?.fingerprint !== fingerprint) {
      attemptRef.current = { fingerprint, requestKey: createRequestKey() }
    }
    return attemptRef.current.requestKey
  }

  async function submitOrder() {
    if (!quote || !isCurrent) return
    const order = { ...choices, items, expectedTotalCents: quote.totalCents }
    const requestKey = getRequestKey(JSON.stringify(order))
    setIsSending(true)
    setErrorMessage('')
    try {
      const newConfirmation = await createOrder({ ...order, requestKey })
      setConfirmation(newConfirmation)
      setOrders(storage.saveOrder(newConfirmation, items))
      setFinishedOrderCount((count) => count + 1)
      setChoices(createChoices(session))
      attemptRef.current = null
      cart.clearCart()
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
      if (error instanceof ApiRequestError) {
        await replaceItems(items).catch(() => undefined)
        reload()
      }
    } finally {
      setIsSending(false)
    }
  }

  function changeChoices(changes: Partial<OrderChoices>) {
    setErrorMessage('')
    setChoices((current) => ({ ...current, ...changes }))
  }

  function reset() {
    setConfirmation(null)
    setErrorMessage('')
  }

  function clearOrders() {
    storage.deleteOrders()
    setOrders([])
  }

  return {
    orders,
    choices,
    quote,
    isQuoteCurrent: isCurrent,
    confirmation,
    finishedOrderCount,
    isSending,
    errorMessage: errorMessage || quoteErrorMessage,
    changeChoices,
    submitOrder,
    clearOrders,
    reset,
  }
}
