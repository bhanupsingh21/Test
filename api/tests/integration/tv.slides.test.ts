import request from 'supertest'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const showsDetailsRepositoryMock = {
  latestEntries: vi.fn(),
  latestEntriesBySource: vi.fn(),
  listByShowId: vi.fn(),
  listBySectionType: vi.fn(),
  countBySectionType: vi.fn(),
}

const notificationsRepositoryMock = {
  listRecent: vi.fn(),
  listRecentWithStatus: vi.fn(),
  listByShowId: vi.fn(),
}

const viewCountRepositoryMock = {
  latestByShowIds: vi.fn(),
  latestWithPreviousByShowIds: vi.fn(),
  listByShowId: vi.fn(),
}

const showsRepositoryMock = {
  findById: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
  listSourceNames: vi.fn(),
}

vi.mock('../../src/common/middleware/auth', () => ({
  authMiddleware(req: any, _res: any, next: any) {
    req.auth = {
      id: 1,
      email: 'viewer@example.com',
      role: 'viewer',
      tokenVersion: 0,
      roles: ['viewer'],
      permissions: ['raydar.read.tv'],
    }
    next()
  },
}))
vi.mock('../../src/common/middleware/request-logger', () => ({
  requestLoggerMiddleware(_req: any, _res: any, next: any) {
    next()
  },
}))

vi.mock('../../src/common/middleware/page-access', () => ({
  moduleAccessMiddleware() {
    return async (_req: any, _res: any, next: any) => next()
  },
  pageAccessMiddleware() {
    return async (_req: any, _res: any, next: any) => next()
  },
}))

vi.mock('../../src/db/repositories/shows-details.repository', () => ({
  showsDetailsRepository: showsDetailsRepositoryMock,
}))
vi.mock('../../src/db/repositories/notifications.repository', () => ({
  notificationsRepository: notificationsRepositoryMock,
}))
vi.mock('../../src/db/repositories/view-count.repository', () => ({
  viewCountRepository: viewCountRepositoryMock,
}))
vi.mock('../../src/db/repositories/shows.repository', () => ({
  showsRepository: showsRepositoryMock,
}))

type SnapshotRow = {
  id: number
  showId: bigint
  rank: number | null
  sectionType: string | null
  tab: string | null
  date: Date
  time: Date
  tags: string[]
  viewCount: bigint | null
  position: number | null
  popularity: bigint | null
  showType: string | null
  descriptor: string | null
  label: string | null
  episodeCount: number | null
  sourceShowId: string | null
  show: {
    showName: string
    source: string
    thumbnail: { thumbnailUrl: string | null } | null
  }
}

function buildSnapshotRow(overrides: Partial<SnapshotRow> & { id: number; showId: bigint }): SnapshotRow {
  return {
    id: overrides.id,
    showId: overrides.showId,
    rank: overrides.rank ?? 1,
    sectionType: overrides.sectionType ?? 'hero_section',
    tab: overrides.tab ?? 'Popular',
    date: overrides.date ?? new Date('2026-03-24T00:00:00.000Z'),
    time: overrides.time ?? new Date('2026-03-24T11:00:00.000Z'),
    tags: overrides.tags ?? ['Drama'],
    viewCount: overrides.viewCount ?? BigInt(1000),
    position: overrides.position ?? overrides.rank ?? 1,
    popularity: overrides.popularity ?? BigInt(4000),
    showType: overrides.showType ?? 'series',
    descriptor: overrides.descriptor ?? 'Momentum',
    label: overrides.label ?? 'Trending',
    episodeCount: overrides.episodeCount ?? 12,
    sourceShowId: overrides.sourceShowId ?? `source-${overrides.showId.toString()}`,
    show: overrides.show ?? {
      showName: `Show ${overrides.showId.toString()}`,
      source: 'KukuTV',
      thumbnail: { thumbnailUrl: `https://cdn.example.com/${overrides.showId.toString()}.jpg` },
    },
  }
}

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

beforeEach(() => {
  vi.clearAllMocks()
  showsRepositoryMock.listSourceNames.mockResolvedValue([{ source: 'KukuTV' }])
  showsDetailsRepositoryMock.latestEntriesBySource.mockResolvedValue([])
  showsDetailsRepositoryMock.latestEntries.mockResolvedValue([])
  viewCountRepositoryMock.latestWithPreviousByShowIds.mockResolvedValue([])
  notificationsRepositoryMock.listRecentWithStatus.mockResolvedValue({
    items: [],
    available: true,
  })
})

describe('GET /v1/tv/slides/hero-movers', () => {
  it('returns nested showsDetails for hero movers and compares against yesterday', async () => {
    showsDetailsRepositoryMock.latestEntriesBySource.mockResolvedValue([
      buildSnapshotRow({
        id: 1,
        showId: BigInt(1),
        rank: 2,
        date: new Date('2026-03-24T00:00:00.000Z'),
        sourceShowId: 'today-hero',
      }),
      buildSnapshotRow({
        id: 2,
        showId: BigInt(1),
        rank: 6,
        date: new Date('2026-03-23T00:00:00.000Z'),
        sourceShowId: 'yesterday-hero',
      }),
    ])

    const res = await request(app).get('/v1/tv/slides/hero-movers?timeRange=today').expect(200)

    expect(res.body.success).toBe(true)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0].status).toBe('moved-up')
    expect(res.body.data[0].previousRank).toBe(6)
    expect(res.body.data[0].showsDetails.sourceShowId).toBe('today-hero')
  })
})

describe('GET /v1/tv/slides/top-gainers', () => {
  it('returns rail movers with full showsDetails payload', async () => {
    showsDetailsRepositoryMock.latestEntriesBySource.mockResolvedValue([
      buildSnapshotRow({
        id: 11,
        showId: BigInt(5),
        rank: 1,
        sectionType: 'allaboutlove',
        tab: 'bucket',
        sourceShowId: 'today-rail',
      }),
      buildSnapshotRow({
        id: 12,
        showId: BigInt(5),
        rank: 5,
        sectionType: 'allaboutlove',
        tab: 'bucket',
        date: new Date('2026-03-23T00:00:00.000Z'),
        sourceShowId: 'yesterday-rail',
      }),
    ])

    const res = await request(app).get('/v1/tv/slides/top-gainers?timeRange=today').expect(200)

    expect(res.body.success).toBe(true)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0].positionDelta).toBe(4)
    expect(res.body.data[0].showsDetails).toMatchObject({
      showId: '5',
      position: 1,
      sourceShowId: 'today-rail',
    })
  })
})

describe('GET /v1/tv/slides/new-entries', () => {
  it('returns entered rows scoped to the selected timeRange', async () => {
    showsDetailsRepositoryMock.latestEntriesBySource.mockResolvedValue([
      buildSnapshotRow({
        id: 21,
        showId: BigInt(7),
        rank: 1,
        date: new Date('2026-03-24T00:00:00.000Z'),
        sourceShowId: 'today-entry',
      }),
      buildSnapshotRow({
        id: 22,
        showId: BigInt(8),
        rank: 3,
        date: new Date('2026-03-23T00:00:00.000Z'),
        sourceShowId: 'yesterday-entry',
      }),
    ])

    const res = await request(app).get('/v1/tv/slides/new-entries?timeRange=today').expect(200)

    expect(res.body.success).toBe(true)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0].showId).toBe('7')
    expect(res.body.data[0].status).toBe('entered')
    expect(res.body.data[0].showsDetails.sourceShowId).toBe('today-entry')
  })
})

describe('GET /v1/tv/slides/genre-pulse', () => {
  it('applies the selected timeRange to aggregate rows without adding row-level payload', async () => {
    showsDetailsRepositoryMock.latestEntries.mockResolvedValue([
      buildSnapshotRow({
        id: 31,
        showId: BigInt(9),
        sectionType: 'hero_section',
        date: new Date('2026-03-24T00:00:00.000Z'),
        tags: ['Romance'],
      }),
      buildSnapshotRow({
        id: 32,
        showId: BigInt(10),
        sectionType: 'hero_section',
        date: new Date('2026-03-23T00:00:00.000Z'),
        tags: ['Thriller'],
      }),
    ])

    const res = await request(app).get('/v1/tv/slides/genre-pulse?timeRange=today').expect(200)

    expect(res.body.success).toBe(true)
    expect(res.body.data).toEqual([
      {
        source: 'KukuTV',
        genres: {
          Romance: 2,
        },
      },
    ])
  })
})
