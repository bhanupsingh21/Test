import cors from 'cors'
import express, { NextFunction, Request, Response } from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import pino from 'pino'
import { config } from './config'
import { authRouter } from './modules/auth/auth.router'
import { notificationsRouter } from './modules/notifications/notifications.router'
import { showsRouter } from './modules/shows/shows.router'
import { trendsRouter } from './modules/trends/trends.router'
import { adminRouter } from './modules/admin/admin.route'
import { contentRouter } from './modules/content/content.route'
import { fastTvRouter } from './modules/fasttv/fasttv.route'
import { insightsRouter } from './modules/insights/insights.route'
import { radarRouter } from './modules/radar/radar.route'
import { tvRouter } from './modules/tv/tv.route'
import { errorHandler } from './middleware/errorHandler'
import { requestId } from './middleware/requestId'
import { ERROR_CODES } from './utils/errors'
import { sendError } from './utils/response'

const logger = pino({
  name: 'creative_os_api',
  level: config.NODE_ENV === 'production' ? 'info' : 'debug',
})

export const createApp = () => {
  const app = express()
  const isDevelopment = config.NODE_ENV !== 'production'
  const resolvedApiRateLimitMax = isDevelopment ? Math.max(config.RATE_LIMIT_MAX, 5000) : config.RATE_LIMIT_MAX
  const resolvedAuthRateLimitMax = isDevelopment ? 500 : 10

  app.disable('x-powered-by')
  app.use(requestId)
  app.use(helmet())
  app.use(
    cors({
      origin: config.CORS_ORIGIN,
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '1mb' }))

  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now()

    res.on('finish', () => {
      logger.info(
        {
          requestId: res.locals.requestId,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Date.now() - start,
        },
        'request_completed',
      )
    })

    next()
  })

  const apiRateLimiter = rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: resolvedApiRateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
  })

  const authRateLimiter = rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: resolvedAuthRateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
  })

  app.use('/v1', apiRateLimiter)
  app.use('/v1/auth', authRateLimiter)

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' })
  })

  app.use('/v1/auth', authRouter)
  app.use('/v1/admin', adminRouter)
  app.use('/v1/raydar', radarRouter)
  app.use('/v1/tv', tvRouter)
  app.use('/v1/content', contentRouter)
  app.use('/v1/insights', insightsRouter)
  app.use('/v1/fasttv', fastTvRouter)
  app.use('/v1/shows', showsRouter)
  app.use('/v1/trends', trendsRouter)
  app.use('/v1/notifications', notificationsRouter)

  app.use((_: Request, res: Response) => {
    sendError(res, 404, ERROR_CODES.NOT_FOUND, 'Route not found')
  })

  app.use(errorHandler)

  return app
}

if (require.main === module) {
  const app = createApp()
  app.listen(config.PORT, () => {
    logger.info({ port: config.PORT }, 'api_server_started')
  })
}
