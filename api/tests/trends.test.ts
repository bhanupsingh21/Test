import jwt from 'jsonwebtoken'
import request from 'supertest'

jest.mock('../src/modules/trends/trends.service', () => ({
  trendsService: {
    getGenreDistribution: jest.fn(),
    getGenreMomentum: jest.fn(),
    getGenreTimeseries: jest.fn(),
    getHookAnalysis: jest.fn(),
    getAppGenreMatrix: jest.fn(),
    getAppSpecialization: jest.fn(),
    getInsights: jest.fn(),
  },
}))

jest.mock('../src/middleware/auth', () => ({
  requireAuth: (req: any, _res: any, next: any) => {
    req.user = {
      id: 2,
      email: 'viewer@example.com',
      role: 'viewer',
      roles: ['viewer'],
      permissions: [],
    }
    next()
  },
  requireRole: () => (_req: any, _res: any, next: any) => next(),
}))

const getViewerToken = () =>
  jwt.sign({ sub: '2', email: 'viewer@example.com', role: 'viewer', type: 'access' }, process.env.JWT_SECRET!, {
    expiresIn: '7d',
  })

describe('trends module', () => {
  let app: ReturnType<typeof import('../src/server')['createApp']>
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const trendsService = require('../src/modules/trends/trends.service').trendsService as {
    getGenreDistribution: jest.Mock
    getGenreMomentum: jest.Mock
    getGenreTimeseries: jest.Mock
    getHookAnalysis: jest.Mock
    getAppGenreMatrix: jest.Mock
    getAppSpecialization: jest.Mock
    getInsights: jest.Mock
  }

  beforeAll(async () => {
    process.env.NODE_ENV = 'test'
    process.env.PORT = '3001'
    process.env.DATABASE_URL =
      'postgresql://postgres:password@localhost:5432/creative_os?options=--search_path%3D"rule book"'
    process.env.JWT_SECRET = 'test-secret-key-with-at-least-thirty-two-characters'
    process.env.JWT_EXPIRES_IN = '7d'
    process.env.CORS_ORIGIN = 'http://localhost:3000'
    process.env.RATE_LIMIT_WINDOW_MS = '900000'
    process.env.RATE_LIMIT_MAX = '1000'

    const serverModule = await import('../src/server')
    app = serverModule.createApp()
  })

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('GET /v1/trends/genre-distribution returns array with name/value/percentage', async () => {
    trendsService.getGenreDistribution.mockResolvedValue([
      { name: 'Romance', value: 24, percentage: 28 },
      { name: 'Thriller', value: 18, percentage: 21 },
    ])

    const res = await request(app)
      .get('/v1/trends/genre-distribution')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(res.body.data.data[0]).toHaveProperty('name')
    expect(res.body.data.data[0]).toHaveProperty('value')
    expect(res.body.data.data[0]).toHaveProperty('percentage')
  })

  it('GET /v1/trends/genre-momentum returns sorted array with change field', async () => {
    trendsService.getGenreMomentum.mockResolvedValue([
      { genre: 'Romance', change: 12.5 },
      { genre: 'Thriller', change: 5.1 },
    ])

    const res = await request(app)
      .get('/v1/trends/genre-momentum')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(res.body.data.data[0].change).toBeGreaterThanOrEqual(res.body.data.data[1].change)
  })

  it('GET /v1/trends/genre-timeseries?range=7d&genres=Romance,Thriller returns 7 data points', async () => {
    const points = Array.from({ length: 7 }, (_, index) => ({
      date: `2026-03-0${index + 1}`,
      Romance: 1000 + index,
      Thriller: 900 + index,
    }))

    trendsService.getGenreTimeseries.mockResolvedValue(points)

    const res = await request(app)
      .get('/v1/trends/genre-timeseries?range=7d&genres=Romance,Thriller')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(res.body.data.data).toHaveLength(7)
  })

  it('GET /v1/trends/hook-analysis returns hooks sorted by avgViewership desc', async () => {
    trendsService.getHookAnalysis.mockResolvedValue([
      { hook: 'love-triangle', avgViewership: 2400000 },
      { hook: 'betrayal', avgViewership: 1800000 },
    ])

    const res = await request(app)
      .get('/v1/trends/hook-analysis')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(res.body.data.data[0].avgViewership).toBeGreaterThanOrEqual(res.body.data.data[1].avgViewership)
  })

  it('GET /v1/trends/app-genre-matrix returns one row per app with genre counts', async () => {
    trendsService.getAppGenreMatrix.mockResolvedValue([
      { app: 'reelshort', Romance: 8, total: 26 },
      { app: 'dramabox', Romance: 6, total: 19 },
    ])

    const res = await request(app)
      .get('/v1/trends/app-genre-matrix')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(res.body.data.data).toHaveLength(2)
    expect(res.body.data.data[0]).toHaveProperty('app')
  })

  it('GET /v1/trends/app-specialization returns rows keyed by genre', async () => {
    trendsService.getAppSpecialization.mockResolvedValue([
      { genre: 'Romance', reelshort: 75, dramabox: 42 },
      { genre: 'Thriller', reelshort: 25, dramabox: 58 },
    ])

    const res = await request(app)
      .get('/v1/trends/app-specialization')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(res.body.data.data).toHaveLength(2)
    expect(res.body.data.data[0]).toHaveProperty('genre')
  })

  it('GET /v1/trends/insights returns structured insight cards', async () => {
    trendsService.getInsights.mockResolvedValue([
      { type: 'positive', title: 'Romance is surging', description: 'Up 12% with 8 active shows' },
      { type: 'info', title: 'love-triangle dominates', description: 'Used in 6 shows' },
    ])

    const res = await request(app)
      .get('/v1/trends/insights')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(res.body.data.data).toHaveLength(2)
    expect(res.body.data.data[0]).toHaveProperty('type')
    expect(res.body.data.data[0]).toHaveProperty('title')
  })

  it('GET /v1/trends/genre-shifts is no longer exposed', async () => {
    const res = await request(app)
      .get('/v1/trends/genre-shifts')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(404)
  })
})
