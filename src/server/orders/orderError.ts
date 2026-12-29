import type { ApiErrorCode } from '../../shared/contracts.ts'

export class OrderError extends Error {
  readonly code: ApiErrorCode

  constructor(code: ApiErrorCode, message: string) {
    super(message)
    this.code = code
  }
}
