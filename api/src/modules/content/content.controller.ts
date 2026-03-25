import type { Request, Response } from 'express'
import { parseListQuery } from '../../common/utils/query-parser'
import { sendSuccess } from '../../common/utils/response'
import { contentService } from './content.service'

export const contentController = {
  async library(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await contentService.listLibrary(query)

    return sendSuccess(res, result.items, {
      pagination: result.meta,
      sort: { sortBy: query.sortBy, sortOrder: query.sortOrder },
      filters: query.filters,
    })
  },

  async search(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await contentService.listLibrary(query)

    return sendSuccess(res, result.items, {
      pagination: result.meta,
      sort: { sortBy: query.sortBy, sortOrder: query.sortOrder },
      filters: query.filters,
    })
  },
}