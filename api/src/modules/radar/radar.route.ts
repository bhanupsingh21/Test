import { Router } from 'express'
import { radarController } from './radar.controller'
import { authMiddleware } from '../../common/middleware/auth'
import { validateMiddleware } from '../../common/middleware/validate'
import { listQuerySchema, showDetailParamsSchema } from './radar.schema'
import { asyncHandler } from '../../common/middleware/async-handler'

export const radarRouter = Router()

radarRouter.use(authMiddleware)

radarRouter.get('/ticker', validateMiddleware({ query: listQuerySchema }), asyncHandler(radarController.ticker))
radarRouter.get('/signal-summary', validateMiddleware({ query: listQuerySchema }), asyncHandler(radarController.signalSummary))
radarRouter.get('/hero-placements', validateMiddleware({ query: listQuerySchema }), asyncHandler(radarController.heroPlacements))
radarRouter.get('/rail-placements', validateMiddleware({ query: listQuerySchema }), asyncHandler(radarController.railPlacements))
radarRouter.get('/content-events', validateMiddleware({ query: listQuerySchema }), asyncHandler(radarController.contentEvents))
radarRouter.get(
  '/shows/:showId/detail',
  validateMiddleware({ params: showDetailParamsSchema }),
  asyncHandler(radarController.showDetail),
)