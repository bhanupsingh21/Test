import { NextFunction, Request, Response } from 'express'
import { buildPaginationMeta, parsePagination } from '../../utils/pagination'
import { sendSuccess } from '../../utils/response'
import { notificationsService } from './notifications.service'

export const notificationsController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req.query as { page?: string; limit?: string })
      const query = req.query as Record<string, string | undefined>
      const result = await notificationsService.list(query, pagination)

      sendSuccess(res, result.items, buildPaginationMeta(result.total, pagination.page, pagination.limit))
    } catch (error) {
      next(error)
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const notificationId = Number(req.params.id)
      const data = await notificationsService.getById(notificationId)
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = req.body as {
        showId: number
        type: 'payment' | 'advertisement' | 'show'
        content?: string
        source: string
        date: string
        time: string
      }
      const data = await notificationsService.create(payload)
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const notificationId = Number(req.params.id)
      const data = await notificationsService.remove(notificationId)
      sendSuccess(res, data)
    } catch (error) {
      next(error)
    }
  },
}
