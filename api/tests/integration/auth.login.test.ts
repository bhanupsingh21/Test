import bcrypt from 'bcryptjs'
import request from 'supertest'
import { beforeAll, describe, expect, it, vi } from 'vitest'

const repoMock = {
  findUserByEmail: vi.fn(),
  findUserById: vi.fn(),
  createRefreshToken: vi.fn(),
  findRefreshToken: vi.fn(),
  revokeRefreshToken: vi.fn(),
  revokeAllUserRefreshTokens: vi.fn(),
  listSourceInfoNames: vi.fn(),
  listSourceMapRows: vi.fn(),
  upsertSourceMap: vi.fn(),
}

vi.mock('../../src/db/repositories/users.repository', () => ({
  usersRepository: repoMock,
}))

let app: ReturnType<typeof import('../../src/app').createApp>

beforeAll(async () => {
  ;(process.env as Record<string, string | undefined>).NODE_ENV = 'test'
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=rule%20book'
  process.env.JWT_ACCESS_SECRET = 'test-access-secret-1234'
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-1234'
  process.env.BCRYPT_ROUNDS = '10'
  process.env.ALLOWED_ORIGINS = 'http://localhost:3000'
  process.env.RATE_LIMIT_WINDOW_MS = '60000'
  process.env.RATE_LIMIT_MAX = '1000'
  process.env.RATE_LIMIT_AUTH_MAX = '1000'

  const mod = await import('../../src/app')
  app = mod.createApp()
})

describe('POST /v1/auth/login', () => {
  it('logs in with valid credentials', async () => {
    const passwordHash = await bcrypt.hash('Password@123', 10)
    repoMock.findUserByEmail.mockResolvedValueOnce({
      id: 1,
      email: 'admin@example.com',
      passwordHash,
      isActive: true,
      tokenVersion: 0,
      roles: [{ role: { roleName: 'admin' } }],
    })
    repoMock.createRefreshToken.mockResolvedValueOnce({})

    const res = await request(app).post('/v1/auth/login').send({
      email: 'admin@example.com',
      password: 'Password@123',
    })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.accessToken).toBeTypeOf('string')
    expect(res.body.data.user.role).toBe('admin')
  })

  it('fails with invalid credentials', async () => {
    repoMock.findUserByEmail.mockResolvedValueOnce(null)

    const res = await request(app).post('/v1/auth/login').send({
      email: 'x@example.com',
      password: 'wrong-password',
    })

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('UNAUTHORIZED')
  })
})
