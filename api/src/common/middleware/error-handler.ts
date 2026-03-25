import { Prisma } from '@prisma/client'
import type { NextFunction, Request, Response } from 'express'
import { logger } from '../../config/logger'
import { AppError } from '../errors/app-error'
import { ERROR_CODES } from '../errors/error-codes'
import { sendError } from '../utils/response'

export function errorHandlerMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof AppError) {
    sendError(res, error.status, {
      code: error.code,
      message: error.message,
      details: error.details,
    })
    return
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    sendError(res, 409, {
      code: ERROR_CODES.DB_CONSTRAINT,
      message: 'Database constraint violation',
      details: { code: error.code, meta: error.meta },
    })
    return
  }

  logger.error({ err: error }, 'Unhandled server error')

  sendError(res, 500, {
    code: ERROR_CODES.INTERNAL_ERROR,
    message: 'Internal server error',
  })
}