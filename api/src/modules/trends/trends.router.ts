import { NextFunction, Request, Response, Router } from 'express'
import { requireAuth } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { trendsController } from './trends.controller'
import { trendsBaseQuerySchema, trendsTimeseriesQuerySchema } from './trends.schema'

const asyncHandler = (
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res, next).catch(next)
  }
}

export const trendsRouter = Router()

trendsRouter.use(requireAuth)

trendsRouter.get(
  '/genre-distribution',
  validate({ query: trendsBaseQuerySchema }),
  asyncHandler(trendsController.genreDistribution),
)

trendsRouter.get(
  '/genre-momentum',
  validate({ query: trendsBaseQuerySchema }),
  asyncHandler(trendsController.genreMomentum),
)

trendsRouter.get(
  '/genre-timeseries',
  validate({ query: trendsTimeseriesQuerySchema }),
  asyncHandler(trendsController.genreTimeseries),
)

trendsRouter.get(
  '/hook-analysis',
  validate({ query: trendsBaseQuerySchema }),
  asyncHandler(trendsController.hookAnalysis),
)

trendsRouter.get(
  '/app-genre-matrix',
  validate({ query: trendsBaseQuerySchema }),
  asyncHandler(trendsController.appGenreMatrix),
)

trendsRouter.get(
  '/app-specialization',
  validate({ query: trendsBaseQuerySchema }),
  asyncHandler(trendsController.appSpecialization),
)

trendsRouter.get('/insights', validate({ query: trendsBaseQuerySchema }), asyncHandler(trendsController.insights))
