import type { Request, Response } from 'express'
import { parseListQuery } from '../../common/utils/query-parser'
import { sendSuccess } from '../../common/utils/response'
import { tvService } from './tv.service'

export const tvController = {
  async heroMovers(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await tvService.heroMovers(query)
    return sendSuccess(res, result, { filters: query.filters })
  },

  async topGainers(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await tvService.topGainers(query)
    return sendSuccess(res, result, { filters: query.filters })
  },

  async newEntries(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await tvService.newEntries(query)
    return sendSuccess(res, result, { filters: query.filters })
  },

  async genrePulse(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await tvService.genrePulse(query)
    return sendSuccess(res, result, { filters: query.filters })
  },
}