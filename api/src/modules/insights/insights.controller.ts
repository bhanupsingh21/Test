import type { Request, Response } from 'express'
import { sendSuccess } from '../../common/utils/response'
import { insightsService } from './insights.service'

export const insightsController = {
  async summaries(req: Request, res: Response) {
    const source = req.query.source as string | undefined
    const result = await insightsService.summaries(source)
    return sendSuccess(res, result, { placeholder: true, filters: { source } })
  },

  async patterns(req: Request, res: Response) {
    const source = req.query.source as string | undefined
    const result = await insightsService.patterns(source)
    return sendSuccess(res, result, { placeholder: true, filters: { source } })
  },
}