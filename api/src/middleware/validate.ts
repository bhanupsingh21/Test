import { NextFunction, Request, Response } from 'express'
import { ZodTypeAny } from 'zod'
import { AppError, ERROR_CODES } from '../utils/errors'

type ValidationSchemas = {
  body?: ZodTypeAny
  query?: ZodTypeAny
  params?: ZodTypeAny
}

export const validate = (schemas: ValidationSchemas) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body)
      }

      if (schemas.query) {
        req.query = schemas.query.parse(req.query)
      }

      if (schemas.params) {
        req.params = schemas.params.parse(req.params)
      }

      next()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid request payload'
      next(new AppError(400, ERROR_CODES.VALIDATION_ERROR, message))
    }
  }
}
