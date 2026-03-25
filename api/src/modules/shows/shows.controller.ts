import { NextFunction, Request, Response } from 'express'
import { parsePagination, buildPaginationMeta } from '../../utils/pagination'
import { sendSuccess } from '../../utils/response'
import { showsService } from './shows.service'

export const showsController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req.query as { page?: string; limit?: string })
      const query = req.query as Record<string, string | string[] | undefined>
      const result = await showsService.listShows(query, pagination)

      sendSuccess(res, result.items, buildPaginationMeta(result.total, pagination.page, pagination.limit))
    } catch (error) {
      next(error)
    }
  },

  async stats(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await showsService.getStats()
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },

  async featured(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await showsService.getFeaturedShows()
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const showId = Number(req.params.id)
      const data = await showsService.getShowById(showId)
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await showsService.createShow(
        req.body as {
          title: string
          source?: string
          app: string
          genre: string
          hooks: string[]
          tone?: string
          cliffhangerStyle?: string
          advertisingIntensity?: string
          language?: string
          thumbnailColor?: string
        },
      )

      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const showId = Number(req.params.id)
      const data = await showsService.updateShow(
        showId,
        req.body as {
          title?: string
          source?: string
          app?: string
          genre?: string
          hooks?: string[]
          tone?: string
          cliffhangerStyle?: string
          advertisingIntensity?: string
          language?: string
          thumbnailColor?: string
        },
      )

      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const showId = Number(req.params.id)
      const data = await showsService.deleteShow(showId)
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },
}
