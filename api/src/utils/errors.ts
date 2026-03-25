export const ERROR_CODES = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  SHOW_NOT_FOUND: 'SHOW_NOT_FOUND',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  DUPLICATE_SHOW_NAME: 'DUPLICATE_SHOW_NAME',
  DUPLICATE_EPISODE_ID: 'DUPLICATE_EPISODE_ID',
  INVALID_APP_ID: 'INVALID_APP_ID',
  INVALID_GENRE: 'INVALID_GENRE',
  DB_ERROR: 'DB_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES]

export class AppError extends Error {
  readonly statusCode: number
  readonly code: ErrorCode

  constructor(statusCode: number, code: ErrorCode, message: string) {
    super(message)
    this.statusCode = statusCode
    this.code = code
  }
}
