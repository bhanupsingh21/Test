import { Response } from 'express'

type SuccessMeta = {
  requestId: string
  timestamp: string
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export const sendSuccess = <T extends object | string | number | boolean | null | Array<unknown>>(
  res: Response,
  data: T,
  meta: Partial<SuccessMeta> = {},
) => {
  return res.json({
    success: true,
    data,
    error: null,
    meta: {
      requestId: res.locals.requestId,
      timestamp: new Date().toISOString(),
      ...meta,
    },
  })
}

export const sendError = (res: Response, status: number, code: string, message: string) => {
  return res.status(status).json({
    success: false,
    data: null,
    error: {
      code,
      message,
    },
    meta: {
      requestId: res.locals.requestId,
      timestamp: new Date().toISOString(),
    },
  })
}
