import type { Response } from 'express'
import type { ApiMeta, ApiResponse } from '../types/api-response'

export function sendSuccess<T>(res: Response, data: T, meta: Partial<ApiMeta> = {}): Response<ApiResponse<T>> {
  const requestId = res.locals.requestId ?? 'unknown-request-id'
  const payload: ApiResponse<T> = {
    success: true,
    data,
    error: null,
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
      ...meta,
    },
  }

  return res.json(payload)
}

export function sendError(
  res: Response,
  status: number,
  error: { code: string; message: string; details?: unknown },
): Response<ApiResponse<null>> {
  const requestId = res.locals.requestId ?? 'unknown-request-id'
  const payload: ApiResponse<null> = {
    success: false,
    data: null,
    error: {
      code: error.code,
      message: error.message,
      details: error.details,
      requestId,
    },
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
    },
  }

  return res.status(status).json(payload)
}
