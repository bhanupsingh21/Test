import type { NextFunction, Request, Response } from 'express'
import { randomUUID } from 'node:crypto'

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const requestId = (req.headers['x-request-id'] as string) || randomUUID()
  req.requestId = requestId
  res.locals.requestId = requestId
  res.setHeader('x-request-id', requestId)
  next()
}