import { NextFunction, Request, Response } from 'express'
import { config } from '../../config'
import { AppError, ERROR_CODES } from '../../utils/errors'
import { sendSuccess } from '../../utils/response'
import { authService } from './auth.service'

export const authController = {
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = req.body as { email: string; password: string }
      const data = await authService.login(payload.email, payload.password)
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = req.body as { token: string }
      const data = await authService.refresh(payload.token)
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id ?? req.auth?.id

      if (!userId) {
        throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Authentication required')
      }

      const data = await authService.me(userId)
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },

  async exchange(req: Request, res: Response, next: NextFunction) {
    try {
      const exchangeSecret = req.header('x-auth-exchange-secret')
      if (!exchangeSecret || exchangeSecret !== config.AUTH_EXCHANGE_SECRET) {
        throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid exchange credentials')
      }

      const payload = req.body as { email: string; name?: string }
      const data = await authService.exchange(payload.email, payload.name)
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },
}
