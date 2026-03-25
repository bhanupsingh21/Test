import { Router } from 'express'
import { authMiddleware } from '../../common/middleware/auth'
import { moduleAccessMiddleware } from '../../common/middleware/page-access'
import { validateMiddleware } from '../../common/middleware/validate'
import { tvListQuerySchema } from './tv.schema'
import { tvController } from './tv.controller'
import { asyncHandler } from '../../common/middleware/async-handler'

export const tvRouter = Router()

tvRouter.use(authMiddleware)
tvRouter.use(asyncHandler(moduleAccessMiddleware('raydar.tv')))

tvRouter.get('/slides/hero-movers', validateMiddleware({ query: tvListQuerySchema }), asyncHandler(tvController.heroMovers))
tvRouter.get('/slides/top-gainers', validateMiddleware({ query: tvListQuerySchema }), asyncHandler(tvController.topGainers))
tvRouter.get('/slides/new-entries', validateMiddleware({ query: tvListQuerySchema }), asyncHandler(tvController.newEntries))
tvRouter.get('/slides/genre-pulse', validateMiddleware({ query: tvListQuerySchema }), asyncHandler(tvController.genrePulse))
