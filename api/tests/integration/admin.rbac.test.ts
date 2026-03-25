import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const usersRepositoryMock = {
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

const showsRepositoryMock = {
  listSourceNames: vi.fn(),
}

vi.mock('../../src/db/repositories/users.repository', () => ({
  usersRepository: usersRepositoryMock,
}))
vi.mock('../../src/db/repositories/shows.repository', () => ({
  showsRepository: showsRepositoryMock,
}))
vi.mock('../../src/common/middleware/auth', () => ({
  authMiddleware(req: any, _res: any, next: any) {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return _res.status(401).json({
        success: false,
        data: null,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing bearer token',
          requestId: 'test-request-id',
        },
        meta: {
          requestId: 'test-request-id',
          timestamp: new Date().toISOString(),
        },
      })
    }

    const decoded = jwt.decode(authHeader.slice('Bearer '.length)) as
      | { sub?: string; email?: string; role?: string }
      | null

    if (!decoded?.sub) {
      return _res.status(401).json({
        success: false,
        data: null,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid token',
          requestId: 'test-request-id',
        },
        meta: {
          requestId: 'test-request-id',
          timestamp: new Date().toISOString(),
        },
      })
    }

    const isAdmin = decoded.role === 'admin'
    req.auth = {
      id: Number(decoded.sub),
      email: decoded.email ?? 'viewer@example.com',
      role: isAdmin ? 'admin' : 'viewer',
      tokenVersion: 0,
      roles: isAdmin ? ['platform.super_admin'] : ['viewer'],
      permissions: isAdmin ? ['platform.admin', 'platform.write.user', 'platform.write.role'] : [],
    }

    next()
  },
}))
vi.mock('../../src/common/middleware/rbac', () => ({
  rbacMiddleware(allowed: string[]) {
    return (req: any, _res: any, next: any) => {
      if (!req.auth) {
        return _res.status(401).json({
          success: false,
          data: null,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
            requestId: 'test-request-id',
          },
          meta: {
            requestId: 'test-request-id',
            timestamp: new Date().toISOString(),
          },
        })
      }

      if (req.auth.permissions?.includes('platform.admin')) {
        return next()
      }

      if (!allowed.some((role) => req.auth.roles?.includes(role) || req.auth.role === role)) {
        return _res.status(403).json({
          success: false,
          data: null,
          error: {
            code: 'FORBIDDEN',
            message: 'Insufficient role',
            details: { allowed },
            requestId: 'test-request-id',
          },
          meta: {
            requestId: 'test-request-id',
            timestamp: new Date().toISOString(),
          },
        })
      }

      return next()
    }
  },
  permissionMiddleware(required: string | string[]) {
    const requiredPermissions = Array.isArray(required) ? required : [required]

    return (req: any, _res: any, next: any) => {
      if (!req.auth) {
        return _res.status(401).json({
          success: false,
          data: null,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
            requestId: 'test-request-id',
          },
          meta: {
            requestId: 'test-request-id',
            timestamp: new Date().toISOString(),
          },
        })
      }

      if (req.auth.permissions?.includes('platform.admin')) {
        return next()
      }

      if (!requiredPermissions.every((permission) => req.auth.permissions?.includes(permission))) {
        return _res.status(403).json({
          success: false,
          data: null,
          error: {
            code: 'FORBIDDEN',
            message: 'Insufficient permissions',
            details: { required: requiredPermissions },
            requestId: 'test-request-id',
          },
          meta: {
            requestId: 'test-request-id',
            timestamp: new Date().toISOString(),
          },
        })
      }

      return next()
    }
  },
}))
vi.mock('../../src/common/middleware/request-logger', () => ({
  requestLoggerMiddleware(_req: any, _res: any, next: any) {
    next()
  },
}))

let app: ReturnType<typeof import('../../src/app').createApp>
let adminToken: string
let viewerToken: string

beforeAll(async () => {
  ; (process.env as Record<string, string | undefined>).NODE_ENV = 'test'
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=rule%20book'
  process.env.JWT_ACCESS_SECRET = 'test-access-secret-1234'
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-1234'
  process.env.BCRYPT_ROUNDS = '10'
  process.env.ALLOWED_ORIGINS = 'http://localhost:3000'
  process.env.RATE_LIMIT_WINDOW_MS = '60000'
  process.env.RATE_LIMIT_MAX = '1000'
  process.env.RATE_LIMIT_AUTH_MAX = '1000'

  adminToken = jwt.sign(
    {
      sub: '1',
      email: 'admin@example.com',
      role: 'admin',
      tokenVersion: 0,
      type: 'access',
    },
    process.env.JWT_ACCESS_SECRET!,
    { expiresIn: '15m' },
  )

  viewerToken = jwt.sign(
    {
      sub: '2',
      email: 'viewer@example.com',
      role: 'viewer',
      tokenVersion: 0,
      type: 'access',
    },
    process.env.JWT_ACCESS_SECRET!,
    { expiresIn: '15m' },
  )

  const mod = await import('../../src/app')
  app = mod.createApp()
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('admin and app mapping', () => {
  it('forbids viewer from admin write endpoint', async () => {
    const res = await request(app)
      .post('/v1/admin/source-map')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ sourceName: 'KukuTV', mappedAppId: 'kukutv' })

    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('FORBIDDEN')
  })

  it('allows admin for source map upsert', async () => {
    usersRepositoryMock.upsertSourceMap.mockResolvedValueOnce({
      source_name: 'KukuTV',
      mapped_app_id: 'kukutv',
    })

    const res = await request(app)
      .post('/v1/admin/source-map')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ sourceName: 'KukuTV', mappedAppId: 'kukutv' })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.mapped_app_id).toBe('kukutv')
  })

  it('returns merged sources with dedupe and mapping', async () => {
    usersRepositoryMock.listSourceInfoNames.mockResolvedValueOnce([
      { id: 1, app_name: 'FastTV', logo: 'https://cdn.example.com/fasttv.png' },
      { id: 2, app_name: 'KukuTV', logo: 'https://cdn.example.com/kukutv.png' },
      { id: 3, app_name: 'StoryTV', logo: null },
    ])
    showsRepositoryMock.listSourceNames.mockResolvedValueOnce([
      { source: 'KukuTV' },
      { source: 'StoryTV' },
      { source: 'NewSource' },
    ])
    usersRepositoryMock.listSourceMapRows.mockResolvedValueOnce([
      { source_name: 'KukuTV', mapped_app_id: '2' },
    ])

    const res = await request(app)
      .get('/v1/admin/apps')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toEqual([
      {
        app_name: 'FastTV',
        mapped_app_id: null,
        mapped_source_name: null,
        mapped_app_id_raw: null,
        source_info_id: 1,
        visual_name: 'FastTV',
        logo_url: 'https://cdn.example.com/fasttv.png',
      },
      {
        app_name: 'KukuTV',
        mapped_app_id: 'KukuTV',
        mapped_source_name: 'KukuTV',
        mapped_app_id_raw: '2',
        source_info_id: 2,
        visual_name: 'KukuTV',
        logo_url: 'https://cdn.example.com/kukutv.png',
      },
      {
        app_name: 'NewSource',
        mapped_app_id: null,
        mapped_source_name: null,
        mapped_app_id_raw: null,
        source_info_id: null,
        visual_name: 'NewSource',
        logo_url: null,
      },
      {
        app_name: 'StoryTV',
        mapped_app_id: null,
        mapped_source_name: null,
        mapped_app_id_raw: null,
        source_info_id: 3,
        visual_name: 'StoryTV',
        logo_url: null,
      },
    ])
  })

  it('falls back to shows_master sources when source_info is not readable', async () => {
    usersRepositoryMock.listSourceInfoNames.mockRejectedValueOnce(new Error('permission denied'))
    showsRepositoryMock.listSourceNames.mockResolvedValueOnce([
      { source: 'FastTV' },
      { source: 'KukuTV' },
      { source: 'StoryTV' },
      { source: 'NewSource' },
    ])
    usersRepositoryMock.listSourceMapRows.mockResolvedValueOnce([])

    const res = await request(app)
      .get('/v1/admin/apps')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toEqual([
      {
        app_name: 'FastTV',
        mapped_app_id: null,
        mapped_source_name: null,
        mapped_app_id_raw: null,
        source_info_id: null,
        visual_name: 'FastTV',
        logo_url: null,
      },
      {
        app_name: 'KukuTV',
        mapped_app_id: null,
        mapped_source_name: null,
        mapped_app_id_raw: null,
        source_info_id: null,
        visual_name: 'KukuTV',
        logo_url: null,
      },
      {
        app_name: 'NewSource',
        mapped_app_id: null,
        mapped_source_name: null,
        mapped_app_id_raw: null,
        source_info_id: null,
        visual_name: 'NewSource',
        logo_url: null,
      },
      {
        app_name: 'StoryTV',
        mapped_app_id: null,
        mapped_source_name: null,
        mapped_app_id_raw: null,
        source_info_id: null,
        visual_name: 'StoryTV',
        logo_url: null,
      },
    ])
  })

  it('preserves mapped_app_id for source that exists only in shows_master', async () => {
    usersRepositoryMock.listSourceInfoNames.mockResolvedValueOnce([
      { id: 1, app_name: 'FastTV', logo: null },
    ])
    showsRepositoryMock.listSourceNames.mockResolvedValueOnce([
      { source: 'OnlyInShows' },
    ])
    usersRepositoryMock.listSourceMapRows.mockResolvedValueOnce([
      { source_name: 'OnlyInShows', mapped_app_id: 'onlyinshows' },
    ])

    const res = await request(app)
      .get('/v1/admin/apps')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toEqual([
      {
        app_name: 'FastTV',
        mapped_app_id: null,
        mapped_source_name: null,
        mapped_app_id_raw: null,
        source_info_id: 1,
        visual_name: 'FastTV',
        logo_url: null,
      },
      {
        app_name: 'OnlyInShows',
        mapped_app_id: 'OnlyInShows',
        mapped_source_name: 'OnlyInShows',
        mapped_app_id_raw: 'onlyinshows',
        source_info_id: null,
        visual_name: 'OnlyInShows',
        logo_url: null,
      },
    ])
  })

  it('resolves text mapped_app_id to canonical source_info name and logo', async () => {
    usersRepositoryMock.listSourceInfoNames.mockResolvedValueOnce([
      { id: 7, app_name: 'Hungama Ray', logo: 'https://cdn.example.com/hungama.png' },
      { id: 8, app_name: 'VerticalTV', logo: 'https://cdn.example.com/vertical.png' },
    ])
    showsRepositoryMock.listSourceNames.mockResolvedValueOnce([
      { source: 'HRMS HRMS' },
      { source: 'VerticalTV' },
    ])
    usersRepositoryMock.listSourceMapRows.mockResolvedValueOnce([
      { source_name: 'HRMS HRMS', mapped_app_id: 'Hungama Ray' },
    ])

    const res = await request(app)
      .get('/v1/admin/apps')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toEqual([
      {
        app_name: 'HRMS HRMS',
        mapped_app_id: 'Hungama Ray',
        mapped_source_name: 'Hungama Ray',
        mapped_app_id_raw: 'Hungama Ray',
        source_info_id: 7,
        visual_name: 'Hungama Ray',
        logo_url: 'https://cdn.example.com/hungama.png',
      },
      {
        app_name: 'Hungama Ray',
        mapped_app_id: null,
        mapped_source_name: null,
        mapped_app_id_raw: null,
        source_info_id: 7,
        visual_name: 'Hungama Ray',
        logo_url: 'https://cdn.example.com/hungama.png',
      },
      {
        app_name: 'VerticalTV',
        mapped_app_id: null,
        mapped_source_name: null,
        mapped_app_id_raw: null,
        source_info_id: 8,
        visual_name: 'VerticalTV',
        logo_url: 'https://cdn.example.com/vertical.png',
      },
    ])
  })
})
