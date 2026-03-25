import { Router } from 'express'
import { authMiddleware } from '../../common/middleware/auth'
import { validateMiddleware } from '../../common/middleware/validate'
import { trendsController } from './trends.controller'
import { trendsBaseQuerySchema, trendsTimeseriesQuerySchema } from './trends.schema'
import { asyncHandler } from '../../common/middleware/async-handler'

export const trendsRouter = Router()

trendsRouter.use(authMiddleware)

trendsRouter.get('/genre-distribution', validateMiddleware({ query: trendsBaseQuerySchema }), asyncHandler(trendsController.genreDistribution))
trendsRouter.get('/genre-momentum', validateMiddleware({ query: trendsBaseQuerySchema }), asyncHandler(trendsController.genreMomentum))
trendsRouter.get('/genre-timeseries', validateMiddleware({ query: trendsTimeseriesQuerySchema }), asyncHandler(trendsController.genreTimeseries))
trendsRouter.get('/hook-analysis', validateMiddleware({ query: trendsBaseQuerySchema }), asyncHandler(trendsController.hookAnalysis))
trendsRouter.get('/app-genre-matrix', validateMiddleware({ query: trendsBaseQuerySchema }), asyncHandler(trendsController.appGenreMatrix))
trendsRouter.get('/app-specialization', validateMiddleware({ query: trendsBaseQuerySchema }), asyncHandler(trendsController.appSpecialization))
trendsRouter.get('/insights', validateMiddleware({ query: trendsBaseQuerySchema }), asyncHandler(trendsController.insights))
