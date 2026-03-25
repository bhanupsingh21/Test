import jwt from 'jsonwebtoken'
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
vi.mock('../../src/common/middleware/request-logger', () => ({
  requestLoggerMiddleware(_req: any, _res: any, next: any) {
    next()
  },
}))
vi.mock('../../src/common/middleware/auth', () => ({
  authMiddleware(req: any, _res: any, next: any) {
    req.auth = {
      id: 1,
      email: 'viewer@example.com',
      role: 'viewer',
      tokenVersion: 0,
      roles: ['viewer'],
      permissions: ['raydar.read.home'],
    }
    next()
  },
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

function buildSnapshotRow(overrides: Partial<SnapshotRow> & { showId: bigint; id: number }): SnapshotRow {
  return {
    id: overrides.id,
    showId: overrides.showId,
    rank: overrides.rank ?? 1,
    sectionType: overrides.sectionType ?? 'hero_section',
    tab: overrides.tab ?? 'Popular',
    date: overrides.date ?? new Date('2026-03-24T00:00:00.000Z'),
    time: overrides.time ?? new Date('2026-03-24T10:00:00.000Z'),
    tags: overrides.tags ?? ['Drama'],
    viewCount: overrides.viewCount ?? BigInt(1200),
    position: overrides.position ?? overrides.rank ?? 1,
    popularity: overrides.popularity ?? BigInt(5400),
    showType: overrides.showType ?? 'series',
    descriptor: overrides.descriptor ?? 'High momentum',
    label: overrides.label ?? 'Top performer',
    episodeCount: overrides.episodeCount ?? 24,
    sourceShowId: overrides.sourceShowId ?? `source-${overrides.showId.toString()}`,
    show: overrides.show ?? {
      showName: `Show ${overrides.showId.toString()}`,
      source: 'KukuTV',
      thumbnail: { thumbnailUrl: `https://cdn.example.com/${overrides.showId.toString()}.jpg` },
    },
  }
}

let app: ReturnType<typeof import('../../src/app').createApp>
let token: string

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

  token = jwt.sign(
    {
      sub: '1',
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
  showsRepositoryMock.listSourceNames.mockResolvedValue([{ source: 'KukuTV' }])
  showsDetailsRepositoryMock.latestEntriesBySource.mockResolvedValue([])
  viewCountRepositoryMock.latestWithPreviousByShowIds.mockResolvedValue([])
  notificationsRepositoryMock.listRecentWithStatus.mockResolvedValue({
    items: [],
    available: true,
  })
})

describe('GET /v1/radar/hero-placements', () => {
  it('returns both hero_section and legacy hero placements with nested showsDetails payload', async () => {
    showsDetailsRepositoryMock.latestEntriesBySource.mockImplementation(({ source }: { source: string }) => {
      if (source !== 'KukuTV') return []
      return [
        buildSnapshotRow({
          id: 1,
          showId: BigInt(1),
          rank: 1,
          sectionType: 'hero_section',
          tab: 'Popular',
          tags: ['Drama'],
          sourceShowId: 'hero-1',
          show: {
            showName: 'Alpha Show',
            source: 'KukuTV',
            thumbnail: { thumbnailUrl: 'https://cdn.example.com/alpha.jpg' },
          },
        }),
        buildSnapshotRow({
          id: 2,
          showId: BigInt(3),
          rank: 2,
          sectionType: 'hero',
          tab: 'Popular',
          tags: ['Thriller'],
          show: {
            showName: 'Legacy Hero Show',
            source: 'KukuTV',
            thumbnail: null,
          },
        }),
        buildSnapshotRow({
          id: 3,
          showId: BigInt(2),
          rank: 4,
          sectionType: 'allaboutlove',
          tab: 'bucket',
          tags: ['Comedy'],
          show: {
            showName: 'Beta Show',
            source: 'KukuTV',
            thumbnail: { thumbnailUrl: 'https://cdn.example.com/beta.jpg' },
          },
        }),
      ]
    })

    const res = await request(app)
      .get('/v1/raydar/hero-placements')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.data).toHaveLength(2)
    expect(res.body.data[0]).toHaveProperty('thumbnailUrl')
    expect(res.body.data[0]).toHaveProperty('previousViews')
    expect(res.body.data[0].showsDetails).toMatchObject({
      id: expect.any(Number),
      showId: expect.any(String),
      tags: expect.any(Array),
      rank: expect.any(Number),
      sectionType: expect.any(String),
      tab: expect.any(String),
      viewCount: expect.any(Number),
      position: expect.any(Number),
      popularity: expect.any(Number),
      showType: expect.any(String),
      descriptor: expect.any(String),
      label: expect.any(String),
      episodeCount: expect.any(Number),
      sourceShowId: expect.any(String),
    })
    expect(res.body.data.some((item: any) => item.thumbnailUrl === 'https://cdn.example.com/alpha.jpg')).toBe(true)
    expect(res.body.data.some((item: any) => item.thumbnailUrl === null)).toBe(true)
    expect(res.body.data.every((item: any) => ['hero_section', 'hero'].includes(item.sectionType))).toBe(true)
    expect(res.body.meta.diagnostics.rowsScanned).toBe(3)
    expect(res.body.meta.diagnostics.sourcesConsidered).toEqual(['KukuTV'])
  })

  it('uses timeRange over dateFrom/dateTo and compares current rows against yesterday by default', async () => {
    showsDetailsRepositoryMock.latestEntriesBySource.mockResolvedValue([
      buildSnapshotRow({
        id: 10,
        showId: BigInt(99),
        rank: 2,
        date: new Date('2026-03-24T00:00:00.000Z'),
        time: new Date('2026-03-24T11:00:00.000Z'),
        sourceShowId: 'today-row',
      }),
      buildSnapshotRow({
        id: 11,
        showId: BigInt(99),
        rank: 5,
        date: new Date('2026-03-23T00:00:00.000Z'),
        time: new Date('2026-03-23T11:00:00.000Z'),
        sourceShowId: 'yesterday-row',
      }),
      buildSnapshotRow({
        id: 12,
        showId: BigInt(99),
        rank: 9,
        date: new Date('2026-03-10T00:00:00.000Z'),
        time: new Date('2026-03-10T11:00:00.000Z'),
        sourceShowId: 'older-row',
      }),
    ])

    const res = await request(app)
      .get('/v1/raydar/hero-placements?timeRange=today&dateFrom=2026-03-10&dateTo=2026-03-10')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0].rank).toBe(2)
    expect(res.body.data[0].previousRank).toBe(5)
    expect(res.body.data[0].showsDetails.sourceShowId).toBe('today-row')
  })
})

describe('GET /v1/radar/rail-placements', () => {
  it('returns dynamic section rails and aggregates latest rows per source', async () => {
    showsRepositoryMock.listSourceNames.mockResolvedValue([{ source: 'Bullet' }, { source: 'StoryTV' }])
    showsDetailsRepositoryMock.latestEntriesBySource.mockImplementation(({ source }: { source: string }) => {
      if (source === 'Bullet') {
        return [
          buildSnapshotRow({
            id: 21,
            showId: BigInt(10),
            rank: 1,
            sectionType: 'allaboutlove',
            tab: 'bucket',
            show: {
              showName: 'Bullet Show',
              source: 'Bullet',
              thumbnail: { thumbnailUrl: 'https://cdn.example.com/bullet.jpg' },
            },
          }),
        ]
      }

      if (source === 'StoryTV') {
        return [
          buildSnapshotRow({
            id: 22,
            showId: BigInt(20),
            rank: 3,
            sectionType: 'featured_now',
            tab: 'home',
            tags: ['Romance'],
            show: {
              showName: 'Story Show',
              source: 'StoryTV',
              thumbnail: null,
            },
          }),
        ]
      }

      return []
    })

    const res = await request(app)
      .get('/v1/raydar/rail-placements')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.data).toHaveLength(2)
    expect(new Set(res.body.data.map((item: any) => item.source))).toEqual(new Set(['Bullet', 'StoryTV']))
    expect(res.body.data.some((item: any) => item.thumbnailUrl === 'https://cdn.example.com/bullet.jpg')).toBe(true)
    expect(res.body.data.some((item: any) => item.thumbnailUrl === null)).toBe(true)
    expect(res.body.data.some((item: any) => item.tab === 'allaboutlove')).toBe(true)
    expect(res.body.data.some((item: any) => item.tab === 'featured_now')).toBe(true)
    expect(res.body.data[0].showsDetails).toBeDefined()
    expect(showsDetailsRepositoryMock.latestEntriesBySource).toHaveBeenCalledTimes(2)
  })
})

describe('GET /v1/radar/content-events', () => {
  it('canonicalizes placement event types into hero-* and rail-* and exposes diagnostics', async () => {
    showsDetailsRepositoryMock.latestEntriesBySource.mockImplementation(({ source }: { source: string }) => {
      if (source !== 'KukuTV') return []
      return [
        buildSnapshotRow({
          id: 31,
          showId: BigInt(1),
          sectionType: 'hero_section',
          show: {
            showName: 'Alpha Show',
            source: 'KukuTV',
            thumbnail: { thumbnailUrl: 'https://cdn.example.com/alpha.jpg' },
          },
        }),
        buildSnapshotRow({
          id: 32,
          showId: BigInt(2),
          rank: 4,
          sectionType: 'allaboutlove',
          tab: 'bucket',
          tags: ['Comedy'],
          show: {
            showName: 'Beta Show',
            source: 'KukuTV',
            thumbnail: null,
          },
        }),
      ]
    })
    notificationsRepositoryMock.listRecentWithStatus.mockResolvedValue({
      items: [],
      available: false,
    })

    const res = await request(app)
      .get('/v1/raydar/content-events')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(Array.isArray(res.body.data)).toBe(true)

    const heroEvent = res.body.data.find((item: any) => item.showId === '1')
    expect(heroEvent).toBeDefined()
    expect(heroEvent.eventType).toBe('hero-entered')
    expect(heroEvent.detail).toContain('in hero')
    expect(heroEvent.showsDetails).toBeTruthy()

    const railEvent = res.body.data.find((item: any) => item.showId === '2')
    expect(railEvent).toBeDefined()
    expect(railEvent.eventType).toBe('rail-entered')
    expect(railEvent.detail).toContain('allaboutlove')
    expect(railEvent.showsDetails).toBeTruthy()
    expect(res.body.meta.diagnostics.notificationsAvailable).toBe(false)
  })

  it('skips notification events that cannot be mapped back to a show id', async () => {
    showsDetailsRepositoryMock.latestEntriesBySource.mockResolvedValue([])
    notificationsRepositoryMock.listRecentWithStatus.mockResolvedValue({
      items: [
        {
          id: 91,
          showId: null,
          notificationType: 'show',
          content: 'Unmapped notification',
          source: 'KukuTV',
          date: new Date('2026-03-02'),
          time: new Date('2026-03-02T10:00:00Z'),
        },
      ],
      available: true,
    })

    const res = await request(app)
      .get('/v1/raydar/content-events')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toHaveLength(0)
  })
})

describe('GET /v1/radar/ticker', () => {
  it('returns thumbnailUrl and nested showsDetails in ticker rows when available', async () => {
    showsDetailsRepositoryMock.latestEntriesBySource.mockImplementation(({ source }: { source: string }) => {
      if (source !== 'KukuTV') return []
      return [
        buildSnapshotRow({
          id: 41,
          showId: BigInt(1),
          show: {
            showName: 'Alpha Show',
            source: 'KukuTV',
            thumbnail: { thumbnailUrl: 'https://cdn.example.com/alpha.jpg' },
          },
        }),
      ]
    })

    const res = await request(app).get('/v1/raydar/ticker').set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.data[0]?.thumbnailUrl).toBe('https://cdn.example.com/alpha.jpg')
    expect(res.body.data[0]).toHaveProperty('previousViews')
    expect(res.body.data[0].showsDetails).toBeDefined()
  })

  it('enriches ticker rows with current and previous views', async () => {
    showsDetailsRepositoryMock.latestEntriesBySource.mockImplementation(({ source }: { source: string }) => {
      if (source !== 'KukuTV') return []
      return [
        buildSnapshotRow({
          id: 42,
          showId: BigInt(1),
          date: new Date('2026-03-02'),
          time: new Date('2026-03-02T14:00:00Z'),
          show: {
            showName: 'Alpha Show',
            source: 'KukuTV',
            thumbnail: { thumbnailUrl: 'https://cdn.example.com/alpha.jpg' },
          },
        }),
      ]
    })
    viewCountRepositoryMock.latestWithPreviousByShowIds.mockResolvedValue([
      {
        show_id: BigInt(1),
        current_view_count: BigInt(1200),
        previous_view_count: BigInt(1000),
      },
    ])

    const res = await request(app).get('/v1/raydar/ticker').set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(Array.isArray(res.body.data)).toBe(true)
    expect(res.body.data[0]?.currentViews).toBe(1200)
    expect(res.body.data[0]?.previousViews).toBe(1000)
  })
})

describe('GET /v1/radar/shows/:showId/detail', () => {
  it('returns thumbnail_url and showsDetails history rows in show detail payload', async () => {
    showsRepositoryMock.findById.mockResolvedValueOnce({
      id: BigInt(42),
      showName: 'Alpha Show',
      source: 'KukuTV',
      thumbnail: { thumbnailUrl: 'https://cdn.example.com/alpha.jpg' },
    })
    showsDetailsRepositoryMock.listByShowId.mockResolvedValueOnce([
      buildSnapshotRow({
        id: 51,
        showId: BigInt(42),
        sectionType: 'hero_section',
      }),
      buildSnapshotRow({
        id: 52,
        showId: BigInt(42),
        sectionType: 'allaboutlove',
        tab: 'bucket',
      }),
    ])
    viewCountRepositoryMock.listByShowId.mockResolvedValueOnce([])
    notificationsRepositoryMock.listByShowId.mockResolvedValueOnce([])

    const res = await request(app)
      .get('/v1/raydar/shows/42/detail')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.show.thumbnail_url).toBe('https://cdn.example.com/alpha.jpg')
    expect(res.body.data.heroPlacements[0].showsDetails).toBeDefined()
    expect(res.body.data.railPlacements[0].showsDetails).toBeDefined()
    expect(res.body.data.notifications).toEqual([])
    expect(res.body.data.recentEvents).toEqual([])
  })
})
