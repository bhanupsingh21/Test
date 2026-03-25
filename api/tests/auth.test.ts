import jwt from 'jsonwebtoken'
import request from 'supertest'
import { AppError, ERROR_CODES } from '../src/utils/errors'

jest.mock('../src/modules/auth/auth.service', () => ({
  authService: {
    login: jest.fn(),
    refresh: jest.fn(),
    me: jest.fn(),
    exchange: jest.fn(),
  },
}))

describe('auth module', () => {
  let app: ReturnType<typeof import('../src/server')['createApp']>
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const authService = require('../src/modules/auth/auth.service').authService as {
    login: jest.Mock
    refresh: jest.Mock
    me: jest.Mock
    exchange: jest.Mock
  }

  beforeAll(async () => {
    process.env.NODE_ENV = 'test'
    process.env.PORT = '3001'
    process.env.DATABASE_URL =
      'postgresql://postgres:password@localhost:5432/creative_os?options=--search_path%3D"rule book"'
    process.env.JWT_SECRET = 'test-secret-key-with-at-least-thirty-two-characters'
    process.env.JWT_EXPIRES_IN = '7d'
    process.env.AUTH_EXCHANGE_SECRET = 'test-auth-exchange-secret'
    process.env.CORS_ORIGIN = 'http://localhost:3000'
    process.env.RATE_LIMIT_WINDOW_MS = '900000'
    process.env.RATE_LIMIT_MAX = '1000'

    const serverModule = await import('../src/server')
    app = serverModule.createApp()
  })

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('POST /v1/auth/login with valid credentials returns token', async () => {
    authService.login.mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: { id: 1, email: 'admin@example.com', role: 'admin' },
    })

    const res = await request(app).post('/v1/auth/login').send({
      email: 'admin@example.com',
      password: 'Password@123',
    })

    expect(res.status).toBe(200)
    expect(res.body.data.accessToken).toBe('access-token')
  })

  it('POST /v1/auth/login with wrong password returns 401', async () => {
    authService.login.mockRejectedValue(
      new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid email or password'),
    )

    const res = await request(app).post('/v1/auth/login').send({
      email: 'admin@example.com',
      password: 'wrong-password',
    })

    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe(ERROR_CODES.UNAUTHORIZED)
  })

  it('GET /v1/auth/me without token returns 401', async () => {
    const res = await request(app).get('/v1/auth/me')

    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe(ERROR_CODES.UNAUTHORIZED)
  })

  it('GET /v1/auth/me with valid token returns user', async () => {
    authService.me.mockResolvedValue({
      id: 1,
      email: 'admin@example.com',
      role: 'admin',
    })

    const token = jwt.sign(
      {
        sub: '1',
        email: 'admin@example.com',
        role: 'admin',
        type: 'access',
      },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' },
    )

    const res = await request(app).get('/v1/auth/me').set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.data.email).toBe('admin@example.com')
  })

  it('POST /v1/auth/exchange with valid exchange secret returns token pair', async () => {
    authService.exchange.mockResolvedValue({
      accessToken: 'exchange-access-token',
      refreshToken: 'exchange-refresh-token',
      user: {
        id: 7,
        email: 'viewer@example.com',
        role: 'viewer',
      },
    })

    const res = await request(app)
      .post('/v1/auth/exchange')
      .set('x-auth-exchange-secret', process.env.AUTH_EXCHANGE_SECRET!)
      .send({
        email: 'viewer@example.com',
      })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.accessToken).toBe('exchange-access-token')
    expect(authService.exchange).toHaveBeenCalledWith('viewer@example.com')
  })

  it('POST /v1/auth/exchange with invalid secret returns 401', async () => {
    const res = await request(app)
      .post('/v1/auth/exchange')
      .set('x-auth-exchange-secret', 'invalid-secret')
      .send({
        email: 'viewer@example.com',
      })

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe(ERROR_CODES.UNAUTHORIZED)
  })
})
