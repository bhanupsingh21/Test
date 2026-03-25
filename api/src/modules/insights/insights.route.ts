import { Router } from 'express'
import { authMiddleware } from '../../common/middleware/auth'
import { validateMiddleware } from '../../common/middleware/validate'
import { insightsController } from './insights.controller'
import { insightsQuerySchema } from './insights.schema'
import { asyncHandler } from '../../common/middleware/async-handler'

export const insightsRouter = Router()

insightsRouter.use(authMiddleware)

insightsRouter.get('/summaries', validateMiddleware({ query: insightsQuerySchema }), asyncHandler(insightsController.summaries))
insightsRouter.get('/patterns', validateMiddleware({ query: insightsQuerySchema }), asyncHandler(insightsController.patterns))