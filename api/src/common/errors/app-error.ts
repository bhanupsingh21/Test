import type { ErrorCode } from './error-codes'

export class AppError extends Error {
  public readonly code: ErrorCode
  public readonly status: number
  public readonly details?: unknown

  constructor(code: ErrorCode, message: string, status: number, details?: unknown) {
    super(message)
    this.code = code
    this.status = status
    this.details = details
  }
}