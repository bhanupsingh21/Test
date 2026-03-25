import cors from 'cors'
import { env } from '../../config/env'

export const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true)
    if (env.corsOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('CORS origin denied'))
  },
  credentials: true,
})