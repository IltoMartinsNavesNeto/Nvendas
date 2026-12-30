import type { ApiError, ApiErrorCode, OrderConfirmation, OrderRequest, Product, ProductPage, StoreInfo } from '../shared/contracts.ts'

const requestTimeoutMs = 15_000
// Lançar e confirmar no ERP passa pelas regras da empresa e pode demorar.
const orderTimeoutMs = 120_000

export class ApiRequestError extends Error {
  readonly code: ApiErrorCode

  constructor(apiError: ApiError) {
    super(apiError.message)
    this.code = apiError.code
  }
}

async function requestJson<ResponseBody>(
  url: string,
  options: RequestInit = {},
  timeoutMs = requestTimeoutMs,
): Promise<ResponseBody> {
  const timeoutSignal = AbortSignal.timeout(timeoutMs)
  const signal = options.signal ? AbortSignal.any([options.signal, timeoutSignal]) : timeoutSignal
  const response = await fetch(url, { ...options, signal })
  const body = await response.json()
  if (!response.ok) throw new ApiRequestError(body)
  return body
}

export function fetchStore(): Promise<StoreInfo> {
  return requestJson('/api/store')
}

export function fetchProducts(
  search: string,
  category: string,
  page: number,
  signal: AbortSignal,
): Promise<ProductPage> {
  const parameters = new URLSearchParams({ search, category, page: String(page) })
  return requestJson(`/api/products?${parameters}`, { signal })
}

export async function fetchProductsByCodes(productCodes: string[]): Promise<Product[]> {
  if (productCodes.length === 0) return []
  return requestJson(`/api/products/by-code?${new URLSearchParams({ codes: productCodes.join(',') })}`)
}

export function createOrder(order: OrderRequest): Promise<OrderConfirmation> {
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  }
  return requestJson('/api/orders', options, orderTimeoutMs)
}

export function getErrorMessage(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : 'Sem conexão com a loja. Tente de novo.'
}
