import { randomUUID } from 'node:crypto'
import pinoHttp from 'pino-http'
import { logger } from '../../config/logger'

export const requestLoggerMiddleware = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const incoming = req.headers['x-request-id'] as string | undefined
    if (incoming) return incoming
    const existing = res.getHeader('x-request-id')
    if (typeof existing === 'string') return existing
    return randomUUID()
  },
  customProps: (req) => ({ requestId: (req as { requestId?: string }).requestId }),
})