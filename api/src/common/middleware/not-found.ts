import type { Request, Response, NextFunction } from 'express'
import { AppError } from '../errors/app-error'
import { ERROR_CODES } from '../errors/error-codes'

export function notFoundMiddleware(_req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(ERROR_CODES.NOT_FOUND, 'Endpoint not found', 404))
}