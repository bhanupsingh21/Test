import express from 'express'
import helmet from 'helmet'
import { API_PREFIX } from './config/constants'
import { corsMiddleware } from './common/middleware/cors'
import { requestIdMiddleware } from './common/middleware/request-id'
import { requestLoggerMiddleware } from './common/middleware/request-logger'
import { globalRateLimitMiddleware } from './common/middleware/rate-limit'
import { notFoundMiddleware } from './common/middleware/not-found'
import { errorHandlerMiddleware } from './common/middleware/error-handler'
import { healthRouter } from './modules/health/health.route'
import { authRouter } from './modules/auth/auth.route'
import { adminRouter } from './modules/admin/admin.route'
import { radarRouter } from './modules/radar/radar.route'
import { tvRouter } from './modules/tv/tv.route'
import { contentRouter } from './modules/content/content.route'
import { trendsRouter } from './modules/trends/trends.route'
import { insightsRouter } from './modules/insights/insights.route'
import { fastTvRouter } from './modules/fasttv/fasttv.route'

export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(corsMiddleware)
  app.use(express.json())
  app.use(requestIdMiddleware)
  app.use(requestLoggerMiddleware)
  app.use(globalRateLimitMiddleware)

  app.use(`${API_PREFIX}/health`, healthRouter)
  app.use(`${API_PREFIX}/auth`, authRouter)
  app.use(`${API_PREFIX}/admin`, adminRouter)
  app.use(`${API_PREFIX}/raydar`, radarRouter)
  app.use(`${API_PREFIX}/tv`, tvRouter)
  app.use(`${API_PREFIX}/content`, contentRouter)
  app.use(`${API_PREFIX}/trends`, trendsRouter)
  app.use(`${API_PREFIX}/insights`, insightsRouter)
  app.use(`${API_PREFIX}/fasttv`, fastTvRouter)

  app.use(notFoundMiddleware)
  app.use(errorHandlerMiddleware)

  return app
}
