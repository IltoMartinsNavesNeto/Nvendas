import type {
  ApiError,
  ApiErrorCode,
  OrderConfirmation,
  OrderRequest,
  Product,
  ProductPage,
  Quote,
  Session,
  SessionStatus,
  StoreInfo,
  UserRole,
} from '../shared/contracts.ts'

// A primeira leitura do catálogo no ERP leva mais que as seguintes.
const requestTimeoutMs = 30_000
// Lançar e confirmar no ERP passa pelas regras da empresa e pode demorar.
const orderTimeoutMs = 120_000

export const sessionEndedEvent = 'nvendas:sessionEnded'

export class ApiRequestError extends Error {
  readonly code: ApiErrorCode

  constructor(apiError: ApiError) {
    super(apiError.message)
    this.code = apiError.code
  }
}

export function isSessionEnded(error: unknown): boolean {
  return error instanceof ApiRequestError && error.code === 'notAuthenticated'
}

function createJsonOptions(method: 'POST' | 'PUT', body: string): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body }
}

async function requestJson<ResponseBody>(
  url: string,
  options: RequestInit = {},
  timeoutMs = requestTimeoutMs,
): Promise<ResponseBody> {
  const timeoutSignal = AbortSignal.timeout(timeoutMs)
  const signal = options.signal ? AbortSignal.any([options.signal, timeoutSignal]) : timeoutSignal
  const response = await fetch(url, { ...options, signal })
  const body = response.status === 204 ? undefined : await response.json()
  if (response.ok) return body
  const error = new ApiRequestError(body)
  if (isSessionEnded(error)) dispatchEvent(new Event(sessionEndedEvent))
  throw error
}

export async function fetchSession(): Promise<Session | null> {
  const { session } = await requestJson<SessionStatus>('/api/session')
  return session
}

export function signIn(login: string, password: string): Promise<Session> {
  return requestJson('/api/session', createJsonOptions('POST', JSON.stringify({ login, password })))
}

export function signInToDemo(role: UserRole): Promise<Session> {
  return requestJson('/api/session/demo', createJsonOptions('POST', JSON.stringify({ role })))
}

export function signOut(): Promise<void> {
  return requestJson('/api/session', { method: 'DELETE' })
}

export function changeCustomer(customerCode: string): Promise<Session> {
  return requestJson('/api/session/customer', createJsonOptions('PUT', JSON.stringify({ customerCode })))
}

export function fetchStore(): Promise<StoreInfo> {
  return requestJson('/api/store')
}

export function fetchCategories(priceTable: string): Promise<string[]> {
  return requestJson(`/api/categories?${new URLSearchParams({ priceTable })}`)
}

export interface ProductFilter {
  search: string
  category: string
  priceTable: string
  onlyInStock: boolean
}

export function fetchProducts(filter: ProductFilter, page: number, signal: AbortSignal): Promise<ProductPage> {
  const { onlyInStock, ...textFilters } = filter
  const parameters = new URLSearchParams({
    ...textFilters,
    onlyInStock: String(onlyInStock),
    page: String(page),
  })
  return requestJson(`/api/products?${parameters}`, { signal })
}

export async function fetchProductsByCodes(productCodes: string[]): Promise<Product[]> {
  if (productCodes.length === 0) return []
  return requestJson(`/api/products/by-code?${new URLSearchParams({ codes: productCodes.join(',') })}`)
}

export function fetchQuote(requestText: string, signal: AbortSignal): Promise<Quote> {
  return requestJson('/api/orders/quote', { ...createJsonOptions('POST', requestText), signal })
}

export function createOrder(order: OrderRequest): Promise<OrderConfirmation> {
  return requestJson('/api/orders', createJsonOptions('POST', JSON.stringify(order)), orderTimeoutMs)
}

export function getErrorMessage(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : 'Sem conexão com a loja. Tente de novo.'
}
