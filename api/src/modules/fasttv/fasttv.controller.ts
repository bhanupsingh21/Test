import type { Request, Response } from 'express'
import { parseListQuery } from '../../common/utils/query-parser'
import { sendSuccess } from '../../common/utils/response'
import { fastTvService } from './fasttv.service'

export const fastTvController = {
  async list(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await fastTvService.list(query)

    return sendSuccess(res, result.items, {
      pagination: result.meta,
      sort: { sortBy: query.sortBy, sortOrder: query.sortOrder },
      filters: query.filters,
    })
  },
}