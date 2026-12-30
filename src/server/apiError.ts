import type { FastifyError } from 'fastify'
import { ZodError } from 'zod'
import type { ApiError, ApiErrorCode } from '../shared/contracts.ts'
import { OrderError } from './orders/orderError.ts'

/** Erro esperado, com mensagem segura para mostrar a quem usa o site. */
export class RequestError extends Error {
  readonly statusCode: number
  readonly code: ApiErrorCode

  constructor(statusCode: number, code: ApiErrorCode, message: string) {
    super(message)
    this.statusCode = statusCode
    this.code = code
  }
}

export function toApiError(error: FastifyError | Error): { statusCode: number; body: ApiError } {
  if (error instanceof RequestError) {
    return { statusCode: error.statusCode, body: { code: error.code, message: error.message } }
  }
  if (error instanceof OrderError) {
    const statusCode = error.code === 'erpUnavailable' ? 503 : 409
    return { statusCode, body: { code: error.code, message: error.message } }
  }
  const statusCode = 'statusCode' in error ? (error.statusCode ?? 500) : 500
  if (statusCode === 429) {
    return { statusCode, body: { code: 'tooManyRequests', message: 'Muitas tentativas. Aguarde um minuto.' } }
  }
  if (error instanceof ZodError || (statusCode >= 400 && statusCode < 500)) {
    return { statusCode: 400, body: { code: 'invalidRequest', message: 'Confira os dados e tente de novo.' } }
  }
  return { statusCode: 500, body: { code: 'unexpectedError', message: 'Algo falhou aqui. Tente de novo.' } }
}
