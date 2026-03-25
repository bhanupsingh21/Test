import type { NextFunction, Request, Response } from 'express'
import type { AnyZodObject } from 'zod'
import { AppError } from '../errors/app-error'
import { ERROR_CODES } from '../errors/error-codes'

export function validateMiddleware(schema: {
  body?: AnyZodObject
  query?: AnyZodObject
  params?: AnyZodObject
}) {
  return function validate(req: Request, _res: Response, next: NextFunction): void {
    try {
      if (schema.body) req.body = schema.body.parse(req.body)
      if (schema.query) req.query = schema.query.parse(req.query)
      if (schema.params) req.params = schema.params.parse(req.params)
      next()
    } catch (error) {
      next(new AppError(ERROR_CODES.VALIDATION_FAILED, 'Request validation failed', 400, error))
    }
  }
}