import { NextFunction, Request, Response } from 'express'
import { sendSuccess } from '../../utils/response'
import { trendsService } from './trends.service'

const normalizeQueryString = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined
  }

  return value
}

export const trendsController = {
  async genreDistribution(req: Request, res: Response, next: NextFunction) {
    try {
      const apps = normalizeQueryString(req.query.apps)
      const data = await trendsService.getGenreDistribution(apps)
      sendSuccess(res, { data })
    } catch (error) {
      next(error)
    }
  },

  async genreMomentum(req: Request, res: Response, next: NextFunction) {
    try {
      const apps = normalizeQueryString(req.query.apps)
      const range = normalizeQueryString(req.query.range)
      const data = await trendsService.getGenreMomentum(apps, range)
      sendSuccess(res, { data })
    } catch (error) {
      next(error)
    }
  },

  async genreTimeseries(req: Request, res: Response, next: NextFunction) {
    try {
      const apps = normalizeQueryString(req.query.apps)
      const range = normalizeQueryString(req.query.range)
      const genres = normalizeQueryString(req.query.genres)
      const data = await trendsService.getGenreTimeseries(apps, range, genres)
      sendSuccess(res, { data })
    } catch (error) {
      next(error)
    }
  },

  async hookAnalysis(req: Request, res: Response, next: NextFunction) {
    try {
      const apps = normalizeQueryString(req.query.apps)
      const data = await trendsService.getHookAnalysis(apps)
      sendSuccess(res, { data })
    } catch (error) {
      next(error)
    }
  },

  async appGenreMatrix(req: Request, res: Response, next: NextFunction) {
    try {
      const apps = normalizeQueryString(req.query.apps)
      const data = await trendsService.getAppGenreMatrix(apps)
      sendSuccess(res, { data })
    } catch (error) {
      next(error)
    }
  },

  async appSpecialization(req: Request, res: Response, next: NextFunction) {
    try {
      const apps = normalizeQueryString(req.query.apps)
      const data = await trendsService.getAppSpecialization(apps)
      sendSuccess(res, { data })
    } catch (error) {
      next(error)
    }
  },

  async insights(req: Request, res: Response, next: NextFunction) {
    try {
      const apps = normalizeQueryString(req.query.apps)
      const range = normalizeQueryString(req.query.range)
      const data = await trendsService.getInsights(apps, range)
      sendSuccess(res, { data })
    } catch (error) {
      next(error)
    }
  },
}
