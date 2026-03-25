import jwt from 'jsonwebtoken'
import request from 'supertest'
import { AppError, ERROR_CODES } from '../src/utils/errors'

jest.mock('../src/modules/shows/shows.service', () => ({
  showsService: {
    listShows: jest.fn(),
    getStats: jest.fn(),
    getFeaturedShows: jest.fn(),
    getShowById: jest.fn(),
    createShow: jest.fn(),
    updateShow: jest.fn(),
    deleteShow: jest.fn(),
  },
}))

const getViewerToken = () =>
  jwt.sign({ sub: '2', email: 'viewer@example.com', role: 'viewer', type: 'access' }, process.env.JWT_SECRET!, {
    expiresIn: '7d',
  })

const getAdminToken = () =>
  jwt.sign({ sub: '1', email: 'admin@example.com', role: 'admin', type: 'access' }, process.env.JWT_SECRET!, {
    expiresIn: '7d',
  })

describe('shows module', () => {
  let app: ReturnType<typeof import('../src/server')['createApp']>
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const showsService = require('../src/modules/shows/shows.service').showsService as {
    listShows: jest.Mock
    getStats: jest.Mock
    getFeaturedShows: jest.Mock
    getShowById: jest.Mock
    createShow: jest.Mock
    updateShow: jest.Mock
    deleteShow: jest.Mock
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

  it('GET /v1/shows returns paginated list', async () => {
    showsService.listShows.mockResolvedValue({
      items: [{ id: '1', title: 'Love Saga' }],
      total: 1,
    })

    const res = await request(app)
      .get('/v1/shows?page=1&limit=20')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.meta.pagination.total).toBe(1)
  })

  it('GET /v1/shows?genre=Romance filters correctly', async () => {
    showsService.listShows.mockResolvedValue({ items: [], total: 0 })

    const res = await request(app)
      .get('/v1/shows?genre=Romance')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(showsService.listShows).toHaveBeenCalled()
    const queryArg = showsService.listShows.mock.calls[0][0] as { genre?: string }
    expect(queryArg.genre).toBe('Romance')
  })

  it('GET /v1/shows?hooks=love-triangle,betrayal filters by hooks', async () => {
    showsService.listShows.mockResolvedValue({ items: [], total: 0 })

    const res = await request(app)
      .get('/v1/shows?hooks=love-triangle,betrayal')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    const queryArg = showsService.listShows.mock.calls[0][0] as { hooks?: string }
    expect(queryArg.hooks).toBe('love-triangle,betrayal')
  })

  it('GET /v1/shows?search=test searches by title', async () => {
    showsService.listShows.mockResolvedValue({ items: [], total: 0 })

    const res = await request(app)
      .get('/v1/shows?search=test')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    const queryArg = showsService.listShows.mock.calls[0][0] as { search?: string }
    expect(queryArg.search).toBe('test')
  })

  it('GET /v1/shows/:id returns full show with viewership', async () => {
    showsService.getShowById.mockResolvedValue({
      id: '1',
      title: 'Love Saga',
      viewership: {
        current: 2400000,
        previousDay: 2200000,
        change: 9.09,
        history: [1800000, 1900000, 2100000, 2200000, 2400000],
      },
    })

    const res = await request(app)
      .get('/v1/shows/1')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(res.body.data.viewership.current).toBe(2400000)
    expect(res.body.data.viewership.history).toHaveLength(5)
  })

  it('GET /v1/shows/stats returns correct totals', async () => {
    showsService.getStats.mockResolvedValue({
      totalShows: 87,
      totalViewership: 142000000,
      avgEpisodes: 42,
      topGenre: 'Romance',
      appsCount: 6,
    })

    const res = await request(app)
      .get('/v1/shows/stats')
      .set('Authorization', `Bearer ${getViewerToken()}`)

    expect(res.status).toBe(200)
    expect(res.body.data.totalShows).toBe(87)
    expect(res.body.data.topGenre).toBe('Romance')
  })

  it('POST /v1/shows without admin token returns 403', async () => {
    const res = await request(app)
      .post('/v1/shows')
      .set('Authorization', `Bearer ${getViewerToken()}`)
      .send({
        title: 'New Show',
        app: 'reelshort',
        genre: 'Romance',
        hooks: ['love-triangle'],
      })

    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe(ERROR_CODES.FORBIDDEN)
  })

  it('POST /v1/shows with duplicate name returns DUPLICATE_SHOW_NAME', async () => {
    showsService.createShow.mockRejectedValue(
      new AppError(409, ERROR_CODES.DUPLICATE_SHOW_NAME, 'Show name already exists'),
    )

    const res = await request(app)
      .post('/v1/shows')
      .set('Authorization', `Bearer ${getAdminToken()}`)
      .send({
        title: 'Love Saga',
        app: 'reelshort',
        genre: 'Romance',
        hooks: ['love-triangle'],
      })

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe(ERROR_CODES.DUPLICATE_SHOW_NAME)
  })
})
