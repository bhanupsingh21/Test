import { randomUUID } from 'crypto'
import { NextFunction, Request, Response } from 'express'

export const requestId = (req: Request, res: Response, next: NextFunction) => {
  const incomingRequestId = req.header('x-request-id')
  const requestIdValue = incomingRequestId && incomingRequestId.trim() ? incomingRequestId : randomUUID()

  res.locals.requestId = requestIdValue
  req.requestId = requestIdValue
  res.setHeader('x-request-id', requestIdValue)

  next()
}
