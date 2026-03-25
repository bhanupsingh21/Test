import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string().min(16).optional(),
  JWT_ACCESS_SECRET: z.string().min(16).optional(),
  JWT_EXPIRES_IN: z.string().optional(),
  JWT_ACCESS_TTL: z.string().optional(),
  AUTH_EXCHANGE_SECRET: z.string().min(16).optional(),
  CORS_ORIGIN: z.string().optional(),
  ALLOWED_ORIGINS: z.string().optional(),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().default(100),
})

const parsedConfig = configSchema.safeParse(process.env)

if (!parsedConfig.success) {
  const formattedErrors = parsedConfig.error.errors
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ')

  throw new Error(`Invalid environment configuration: ${formattedErrors}`)
}

const resolvedJwtSecret = parsedConfig.data.JWT_SECRET ?? parsedConfig.data.JWT_ACCESS_SECRET
if (!resolvedJwtSecret) {
  throw new Error('Invalid environment configuration: JWT_SECRET or JWT_ACCESS_SECRET is required')
}

const resolvedCorsOrigin =
  parsedConfig.data.CORS_ORIGIN ??
  parsedConfig.data.ALLOWED_ORIGINS?.split(',').map((value) => value.trim()).filter(Boolean)[0] ??
  'http://localhost:3000'

const resolvedJwtExpiresIn = parsedConfig.data.JWT_EXPIRES_IN ?? parsedConfig.data.JWT_ACCESS_TTL ?? '7d'
const resolvedAuthExchangeSecret =
  parsedConfig.data.AUTH_EXCHANGE_SECRET ??
  (parsedConfig.data.NODE_ENV === 'production' ? undefined : 'local-dev-auth-exchange-secret')

if (!resolvedAuthExchangeSecret) {
  throw new Error('Invalid environment configuration: AUTH_EXCHANGE_SECRET is required in production')
}

export const config = {
  NODE_ENV: parsedConfig.data.NODE_ENV,
  PORT: parsedConfig.data.PORT,
  DATABASE_URL: parsedConfig.data.DATABASE_URL,
  JWT_SECRET: resolvedJwtSecret,
  JWT_EXPIRES_IN: resolvedJwtExpiresIn,
  AUTH_EXCHANGE_SECRET: resolvedAuthExchangeSecret,
  CORS_ORIGIN: resolvedCorsOrigin,
  RATE_LIMIT_WINDOW_MS: parsedConfig.data.RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX: parsedConfig.data.RATE_LIMIT_MAX,
  isProduction: parsedConfig.data.NODE_ENV === 'production',
} as const

export type AppConfig = typeof config
