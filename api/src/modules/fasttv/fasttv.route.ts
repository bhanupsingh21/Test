import { Router } from 'express'
import { authMiddleware } from '../../common/middleware/auth'
import { validateMiddleware } from '../../common/middleware/validate'
import { fastTvController } from './fasttv.controller'
import { fastTvListQuerySchema } from './fasttv.schema'
import { asyncHandler } from '../../common/middleware/async-handler'

export const fastTvRouter = Router()

fastTvRouter.use(authMiddleware)

fastTvRouter.get('/', validateMiddleware({ query: fastTvListQuerySchema }), asyncHandler(fastTvController.list))