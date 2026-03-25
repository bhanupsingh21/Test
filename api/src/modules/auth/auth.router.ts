import { NextFunction, Request, Response, Router } from 'express'
import { requireAuth } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { authController } from './auth.controller'
import { exchangeSchema, loginSchema, refreshSchema } from './auth.schema'

const asyncHandler = (
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res, next).catch(next)
  }
}

export const authRouter = Router()

authRouter.post('/login', validate({ body: loginSchema }), asyncHandler(authController.login))
authRouter.post('/refresh', validate({ body: refreshSchema }), asyncHandler(authController.refresh))
authRouter.post('/exchange', validate({ body: exchangeSchema }), asyncHandler(authController.exchange))
authRouter.get('/me', requireAuth, asyncHandler(authController.me))
