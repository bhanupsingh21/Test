import { Prisma } from '@prisma/client'
import { NextFunction, Request, Response } from 'express'
import pino from 'pino'
import { ZodError } from 'zod'
import { config } from '../config'
import { AppError, ERROR_CODES } from '../utils/errors'
import { sendError } from '../utils/response'

const logger = pino({ name: 'creative_os_api_error_handler' })

type LegacyAppErrorShape = {
  code?: string
  message?: string
  status?: number
  statusCode?: number
}

const isLegacyAppError = (error: unknown): error is LegacyAppErrorShape => {
  if (!error || typeof error !== 'object') {
    return false
  }

  const candidate = error as Record<string, unknown>

  return (
    typeof candidate.code === 'string' &&
    typeof candidate.message === 'string' &&
    (typeof candidate.status === 'number' || typeof candidate.statusCode === 'number')
  )
}

const normalizeLegacyCode = (code: string): string => {
  if (code === 'VALIDATION_FAILED') {
    return ERROR_CODES.VALIDATION_ERROR
  }

  return code
}

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (error instanceof AppError) {
    sendError(res, error.statusCode, error.code, error.message)
    return
  }

  if (error instanceof ZodError) {
    const message = error.issues.map((issue) => issue.message).join('; ')
    sendError(res, 400, ERROR_CODES.VALIDATION_ERROR, message)
    return
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      sendError(res, 409, ERROR_CODES.DB_ERROR, 'Unique constraint violation')
      return
    }

    sendError(res, 500, ERROR_CODES.DB_ERROR, 'Database request failed')
    return
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    sendError(res, 400, ERROR_CODES.VALIDATION_ERROR, 'Invalid database query payload')
    return
  }

  if (isLegacyAppError(error)) {
    const statusCode =
      typeof error.statusCode === 'number'
        ? error.statusCode
        : typeof error.status === 'number'
          ? error.status
          : 500

    sendError(res, statusCode, normalizeLegacyCode(error.code ?? ERROR_CODES.INTERNAL_ERROR), error.message ?? 'Internal server error')
    return
  }

  logger.error({ err: error, requestId: res.locals.requestId }, 'unhandled_error')

  if (config.isProduction) {
    sendError(res, 500, ERROR_CODES.INTERNAL_ERROR, 'Internal server error')
    return
  }

  const message = error instanceof Error ? error.message : 'Unknown error'
  sendError(res, 500, ERROR_CODES.INTERNAL_ERROR, message)
}
