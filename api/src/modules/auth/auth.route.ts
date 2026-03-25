import { Router } from 'express'
import { authController } from './auth.controller'
import { authRateLimitMiddleware } from '../../common/middleware/rate-limit'
import { validateMiddleware } from '../../common/middleware/validate'
import { exchangeSchema, loginSchema, refreshSchema } from './auth.schema'
import { authMiddleware } from '../../common/middleware/auth'
import { asyncHandler } from '../../common/middleware/async-handler'

export const authRouter = Router()

authRouter.post(
  '/login',
  authRateLimitMiddleware,
  validateMiddleware({ body: loginSchema }),
  asyncHandler(authController.login),
)

authRouter.post(
  '/refresh',
  authRateLimitMiddleware,
  validateMiddleware({ body: refreshSchema }),
  asyncHandler(authController.refresh),
)

authRouter.post(
  '/exchange',
  authRateLimitMiddleware,
  validateMiddleware({ body: exchangeSchema }),
  asyncHandler(authController.exchange),
)

authRouter.get('/me', authMiddleware, asyncHandler(authController.me))
