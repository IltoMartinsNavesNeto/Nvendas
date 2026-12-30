import { useEffect, useState } from 'react'
import type { Quote, QuoteRequest } from '../../shared/contracts.ts'
import { fetchQuote, getErrorMessage } from '../apiClient.ts'

const quoteDelayMs = 250

interface QuoteResult {
  requestText: string
  quote: Quote | null
  errorMessage: string
}

/** O servidor calcula desconto, frete e regras; o navegador só mostra. */
export function useQuote(request: QuoteRequest) {
  const requestText = JSON.stringify(request)
  const hasItems = request.items.length > 0
  const [result, setResult] = useState<QuoteResult>({ requestText: '', quote: null, errorMessage: '' })
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    if (!hasItems) return
    const abortController = new AbortController()
    async function loadQuote() {
      try {
        const quote = await fetchQuote(requestText, abortController.signal)
        if (!abortController.signal.aborted) setResult({ requestText, quote, errorMessage: '' })
      } catch (error) {
        if (abortController.signal.aborted) return
        setResult({ requestText, quote: null, errorMessage: getErrorMessage(error) })
      }
    }
    const timer = setTimeout(loadQuote, quoteDelayMs)
    return () => {
      clearTimeout(timer)
      abortController.abort()
    }
  }, [requestText, hasItems, reloadCount])

  const isCurrent = result.requestText === requestText
  return {
    /** Enquanto recalcula, mantém o último valor para a tela não piscar. */
    quote: hasItems ? result.quote : null,
    isCurrent,
    errorMessage: isCurrent && hasItems ? result.errorMessage : '',
    reload: () => {
      setResult((current) => ({ ...current, requestText: '' }))
      setReloadCount((count) => count + 1)
    },
  }
}
