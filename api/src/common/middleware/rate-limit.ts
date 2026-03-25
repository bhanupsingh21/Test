import type { Request, Response } from 'express'
import rateLimit from 'express-rate-limit'
import { env } from '../../config/env'
import { ERROR_CODES } from '../errors/error-codes'

function buildRateLimitHandler(message: string) {
  return (_req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      data: null,
      error: {
        code: ERROR_CODES.RATE_LIMITED,
        message,
        requestId: res.locals.requestId,
      },
      meta: {
        requestId: res.locals.requestId,
        timestamp: new Date().toISOString(),
      },
    })
  }
}

export const globalRateLimitMiddleware = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildRateLimitHandler('Too many requests'),
})

export const authRateLimitMiddleware = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_AUTH_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildRateLimitHandler('Too many auth requests'),
})