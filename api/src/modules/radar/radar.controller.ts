import type { Request, Response } from 'express'
import { parseListQuery } from '../../common/utils/query-parser'
import { sendSuccess } from '../../common/utils/response'
import { radarService } from './radar.service'

export const radarController = {
  async ticker(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await radarService.getTicker(query)
    return sendSuccess(res, result.items, radarService.buildMeta(query, result.total, result.diagnostics))
  },

  async signalSummary(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await radarService.getSignalSummary(query)
    return sendSuccess(res, result.data, {
      filters: query.filters,
      diagnostics: result.diagnostics,
    })
  },

  async heroPlacements(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await radarService.getHeroPlacements(query)
    return sendSuccess(res, result.items, radarService.buildMeta(query, result.total, result.diagnostics))
  },

  async railPlacements(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await radarService.getRailPlacements(query)
    return sendSuccess(res, result.items, radarService.buildMeta(query, result.total, result.diagnostics))
  },

  async contentEvents(req: Request, res: Response) {
    const query = parseListQuery(req.query as Record<string, unknown>)
    const result = await radarService.getContentEvents(query)
    return sendSuccess(res, result.items, radarService.buildMeta(query, result.total, result.diagnostics))
  },

  async showDetail(req: Request, res: Response) {
    const result = await radarService.getShowDetail(req.params.showId)
    return sendSuccess(res, result)
  },
}
