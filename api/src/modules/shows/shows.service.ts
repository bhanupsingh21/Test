import { Prisma } from '@prisma/client'
import { prisma } from '../../db/prisma'
import { AppError, ERROR_CODES } from '../../utils/errors'
import { parsePagination } from '../../utils/pagination'
import { APP_IDS, GENRES, HOOKS } from './shows.schema'

type ShowQuery = Record<string, string | string[] | undefined>

type PaginationInput = ReturnType<typeof parsePagination>

type Viewership = {
  current: number
  previousDay: number
  change: number
  history: number[]
}

type ShowListItem = {
  id: string
  title: string
  app: string
  genre: string
  hooks: string[]
  tone: string | null
  cliffhangerStyle: string | null
  advertisingIntensity: string | null
  language: string | null
  episodeCount: number
  thumbnailColor: string | null
  source: string
  viewership: Viewership
}

type ShowRecord = {
  id: bigint
  show_name: string
  source: string
  viewCounts: Array<{ view_count: bigint | null; date: Date; time: Date }>
  showsDetails: Array<{
    tags: string[]
    section_type: string | null
    tab: string | null
    rank: number | null
    date: Date
    time: Date
    episode_count: number | null
  }>
  fasttv: Array<{
    id: number
    episode_id: string
    title: string | null
    episode_no: number | null
    season: number | null
    genre: string | null
    release_date: Date | null
  }>
}

const showsPrisma = prisma as any

const APP_SOURCE_MAP: Record<string, string> = {
  reelshort: 'ReelShort',
  dramabox: 'DramaBox',
  pocketfm: 'PocketFM',
  shortmax: 'ShortMax',
  flextv: 'FlexTV',
  mxshorts: 'MXShorts',
}

const SOURCE_APP_MAP = new Map(
  Object.entries(APP_SOURCE_MAP).map(([appId, source]) => [normalizeSourceName(source), appId] as const),
)

function normalizeSourceName(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, '')
}

const toInteger = (value: bigint | number | null | undefined): number => {
  if (typeof value === 'bigint') {
    return Number(value)
  }

  return value ?? 0
}

const percentageChange = (current: number, previous: number): number => {
  if (previous <= 0) {
    return 0
  }

  return Number((((current - previous) / previous) * 100).toFixed(2))
}

const parseCsv = (value: string | string[] | undefined): string[] => {
  if (!value) {
    return []
  }

  if (Array.isArray(value)) {
    return value.flatMap((entry) => entry.split(',').map((item) => item.trim()).filter(Boolean))
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

const toIsoDate = (value: Date): string => value.toISOString().slice(0, 10)

const getPreviousDayDate = (latestDate: Date): Date => {
  const previousDay = new Date(latestDate)
  previousDay.setUTCDate(previousDay.getUTCDate() - 1)
  return previousDay
}

const ensureValidAppIds = (apps: string[]) => {
  const appValues: readonly string[] = APP_IDS
  const invalidValue = apps.find((app) => !appValues.includes(app))
  if (invalidValue) {
    throw new AppError(400, ERROR_CODES.INVALID_APP_ID, `Invalid app id: ${invalidValue}`)
  }
}

const ensureValidGenre = (genre?: string) => {
  const genres: readonly string[] = GENRES
  if (genre && !genres.includes(genre)) {
    throw new AppError(400, ERROR_CODES.INVALID_GENRE, `Invalid genre: ${genre}`)
  }
}

const normalizeGenreCandidate = (rawValue?: string | null): string | undefined => {
  if (!rawValue) {
    return undefined
  }

  const trimmed = rawValue.trim()
  if (!trimmed) {
    return undefined
  }

  const exactGenre = GENRES.find((genre) => genre.toLowerCase() === trimmed.toLowerCase())
  if (exactGenre) {
    return exactGenre
  }

  const normalized = trimmed.toLowerCase()

  if (normalized.includes('romance') || normalized.includes('love')) return 'Romance'
  if (normalized.includes('revenge')) return 'Revenge'
  if (normalized.includes('thrill') || normalized.includes('suspense')) return 'Thriller'
  if (normalized.includes('comedy') || normalized.includes('funny')) return 'Comedy'
  if (normalized.includes('fantasy') || normalized.includes('lycan') || normalized.includes('supernatural')) return 'Fantasy'
  if (normalized.includes('horror') || normalized.includes('ghost')) return 'Horror'
  if (normalized.includes('action') || normalized.includes('fight')) return 'Action'
  if (normalized.includes('mystery') || normalized.includes('detective')) return 'Mystery'
  if (normalized.includes('family')) return 'Family'
  if (normalized.includes('drama')) return 'Drama'

  return undefined
}

const normalizeHookCandidate = (rawValue?: string | null): string | undefined => {
  if (!rawValue) {
    return undefined
  }

  const normalized = rawValue.trim().toLowerCase().replace(/[_\s]+/g, '-')
  if (!normalized) {
    return undefined
  }

  if ((HOOKS as readonly string[]).includes(normalized)) {
    return normalized
  }

  if (normalized.includes('love-triangle')) return 'love-triangle'
  if (normalized.includes('secret-identity') || normalized.includes('hidden-identity')) return 'secret-identity'
  if (normalized.includes('power-struggle')) return 'power-struggle'
  if (normalized.includes('betrayal')) return 'betrayal'
  if (normalized.includes('rags-to-riches') || normalized.includes('riches-to-rags')) return 'rags-to-riches'
  if (normalized.includes('forbidden-love')) return 'forbidden-love'
  if (normalized.includes('amnesia')) return 'amnesia'
  if (normalized.includes('fake-relationship')) return 'fake-relationship'
  if (normalized.includes('second-chance')) return 'second-chance'
  if (normalized.includes('revenge')) return 'revenge-plot'
  if (normalized.includes('contract-marriage')) return 'contract-marriage'
  if (normalized.includes('hidden-heir')) return 'hidden-heir'
  if (normalized.includes('time-loop')) return 'time-loop'
  if (normalized.includes('forced-proximity')) return 'forced-proximity'
  if (normalized.includes('enemies-to-lovers')) return 'enemies-to-lovers'

  return undefined
}

const mapSourceToAppId = (source: string): string => {
  return SOURCE_APP_MAP.get(normalizeSourceName(source)) ?? normalizeSourceName(source)
}

const mapAppsToSources = (apps: string[]): string[] => {
  if (apps.length === 0) {
    return []
  }

  return apps.map((app) => APP_SOURCE_MAP[app]).filter(Boolean)
}

const deriveShowTags = (show: ShowRecord): string[] => {
  const tags = new Set<string>()

  for (const detail of show.showsDetails) {
    for (const tag of detail.tags ?? []) {
      const trimmed = tag.trim()
      if (trimmed) {
        tags.add(trimmed)
      }
    }
  }

  return Array.from(tags)
}

const deriveGenre = (show: ShowRecord, tags: string[]): string => {
  const fromTags = tags.map((tag) => normalizeGenreCandidate(tag)).find(Boolean)
  if (fromTags) {
    return fromTags
  }

  for (const episode of show.fasttv) {
    const fromFastTv = normalizeGenreCandidate(episode.genre)
    if (fromFastTv) {
      return fromFastTv
    }
  }

  return normalizeGenreCandidate(show.show_name) ?? 'Drama'
}

const deriveHooks = (tags: string[]): string[] => {
  const hooks = new Set<string>()

  for (const tag of tags) {
    const hook = normalizeHookCandidate(tag)
    if (hook) {
      hooks.add(hook)
    }
  }

  return Array.from(hooks)
}

const deriveEpisodeCount = (show: ShowRecord): number => {
  const maxFastTvEpisodeNo = show.fasttv.reduce((max, episode) => Math.max(max, episode.episode_no ?? 0), 0)
  const latestEpisodeCount = show.showsDetails.reduce(
    (max, detail) => Math.max(max, detail.episode_count ?? 0),
    0,
  )

  return Math.max(show.fasttv.length, maxFastTvEpisodeNo, latestEpisodeCount, 0)
}

const buildShowListItem = async (show: ShowRecord): Promise<ShowListItem> => {
  const tags = deriveShowTags(show)
  const viewership = await computeViewership(show.id, show.viewCounts)

  return {
    id: String(show.id),
    title: show.show_name,
    app: mapSourceToAppId(show.source),
    genre: deriveGenre(show, tags),
    hooks: deriveHooks(tags),
    tone: null,
    cliffhangerStyle: null,
    advertisingIntensity: null,
    language: null,
    episodeCount: deriveEpisodeCount(show),
    thumbnailColor: null,
    source: show.source,
    viewership,
  }
}

const applyDerivedFilters = (
  items: ShowListItem[],
  filters: {
    apps: string[]
    genre?: string
    hooks: string[]
    tone?: string
    cliffhanger?: string
    adLevel?: string
    language?: string
  },
) => {
  const appFilter = new Set(filters.apps)
  const requestedHooks = new Set(filters.hooks)

  return items.filter((item) => {
    if (appFilter.size > 0 && !appFilter.has(item.app)) {
      return false
    }

    if (filters.genre && item.genre !== filters.genre) {
      return false
    }

    if (requestedHooks.size > 0 && !item.hooks.some((hook) => requestedHooks.has(hook))) {
      return false
    }

    if (filters.tone && item.tone !== filters.tone) {
      return false
    }

    if (filters.cliffhanger && item.cliffhangerStyle !== filters.cliffhanger) {
      return false
    }

    if (filters.adLevel && item.advertisingIntensity !== filters.adLevel) {
      return false
    }

    if (filters.language && item.language !== filters.language) {
      return false
    }

    return true
  })
}

const computeViewership = async (
  showId: bigint,
  snapshots: Array<{ view_count: bigint | null; date: Date; time: Date }>,
): Promise<Viewership> => {
  const current = snapshots[0] ? toInteger(snapshots[0].view_count) : 0

  let previousDay = 0

  if (snapshots[0]) {
    const previousDayRecord = await showsPrisma.viewCount.findFirst({
      where: {
        show_id: showId,
        date: getPreviousDayDate(snapshots[0].date),
      },
      orderBy: {
        time: 'desc',
      },
    })

    previousDay = toInteger(previousDayRecord?.view_count)
  }

  const history = snapshots
    .slice(0, 5)
    .map((snapshot) => toInteger(snapshot.view_count))
    .reverse()

  return {
    current,
    previousDay,
    change: percentageChange(current, previousDay),
    history,
  }
}

const buildSortComparator = (sort: string) => {
  switch (sort) {
    case 'viewership-asc':
      return (a: ShowListItem, b: ShowListItem) => a.viewership.current - b.viewership.current
    case 'episodes-desc':
      return (a: ShowListItem, b: ShowListItem) => b.episodeCount - a.episodeCount
    case 'episodes-asc':
      return (a: ShowListItem, b: ShowListItem) => a.episodeCount - b.episodeCount
    case 'title-asc':
      return (a: ShowListItem, b: ShowListItem) => a.title.localeCompare(b.title)
    case 'title-desc':
      return (a: ShowListItem, b: ShowListItem) => b.title.localeCompare(a.title)
    case 'trending':
      return (a: ShowListItem, b: ShowListItem) => b.viewership.change - a.viewership.change
    case 'viewership-desc':
    default:
      return (a: ShowListItem, b: ShowListItem) => b.viewership.current - a.viewership.current
  }
}

const loadShows = async (params: { search?: string; sources?: string[]; takeDetails?: number; takeEpisodes?: number }) => {
  const { search, sources = [], takeDetails = 20, takeEpisodes = 20 } = params

  return showsPrisma.showsMaster.findMany({
    where: {
      ...(sources.length > 0 ? { source: { in: sources } } : {}),
      ...(search
        ? {
            show_name: {
              contains: search,
              mode: 'insensitive',
            },
          }
        : {}),
    },
    include: {
      viewCounts: {
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        take: 5,
      },
      showsDetails: {
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        take: takeDetails,
      },
      fasttv: {
        where: {
          content_type: 'episode',
        },
        orderBy: [{ release_date: 'desc' }, { created_at: 'desc' }],
        take: takeEpisodes,
      },
    },
  }) as Promise<ShowRecord[]>
}

export const showsService = {
  async listShows(query: ShowQuery, pagination: PaginationInput) {
    const apps = parseCsv(query.apps)
    const hooks = parseCsv(query.hooks)
    const genre = typeof query.genre === 'string' ? query.genre : undefined
    const tone = typeof query.tone === 'string' ? query.tone : undefined
    const cliffhanger = typeof query.cliffhanger === 'string' ? query.cliffhanger : undefined
    const adLevel = typeof query.adLevel === 'string' ? query.adLevel : undefined
    const language = typeof query.language === 'string' ? query.language : undefined
    const search = typeof query.search === 'string' ? query.search : undefined
    const sort = typeof query.sort === 'string' ? query.sort : 'viewership-desc'

    ensureValidAppIds(apps)
    ensureValidGenre(genre)

    const shows = await loadShows({
      search,
      sources: mapAppsToSources(apps),
      takeDetails: 10,
      takeEpisodes: 10,
    })

    const enrichedShows = await Promise.all(shows.map((show) => buildShowListItem(show)))
    const filteredShows = applyDerivedFilters(enrichedShows, {
      apps,
      genre,
      hooks,
      tone,
      cliffhanger,
      adLevel,
      language,
    })

    const sorted = filteredShows.sort(buildSortComparator(sort))
    const paginated = sorted.slice(pagination.skip, pagination.skip + pagination.limit)

    return {
      items: paginated,
      total: sorted.length,
    }
  },

  async getShowById(showId: number) {
    const id = BigInt(showId)
    const show = await showsPrisma.showsMaster.findUnique({
      where: {
        id,
      },
      include: {
        viewCounts: {
          orderBy: [{ date: 'desc' }, { time: 'desc' }],
          take: 5,
        },
        showsDetails: {
          orderBy: [{ date: 'desc' }, { time: 'desc' }],
          take: 20,
        },
        fasttv: {
          where: {
            content_type: 'episode',
          },
          orderBy: [{ release_date: 'desc' }, { created_at: 'desc' }],
          take: 5,
        },
      },
    }) as ShowRecord | null

    if (!show) {
      throw new AppError(404, ERROR_CODES.SHOW_NOT_FOUND, `Show with id ${showId} not found`)
    }

    const item = await buildShowListItem(show)

    return {
      ...item,
      sections: show.showsDetails.map((entry) => ({
        sectionType: entry.section_type,
        tab: entry.tab,
        rank: entry.rank,
        date: toIsoDate(entry.date),
      })),
      latestEpisodes: show.fasttv.map((entry) => ({
        episodeId: entry.episode_id,
        title: entry.title,
        episodeNo: entry.episode_no,
        season: entry.season,
        releaseDate: entry.release_date ? toIsoDate(entry.release_date) : null,
      })),
    }
  },

  async getStats() {
    const shows = await loadShows({ takeDetails: 5, takeEpisodes: 5 })
    const enrichedShows = await Promise.all(shows.map((show) => buildShowListItem(show)))

    const totalShows = enrichedShows.length
    const appSet = new Set(enrichedShows.map((show) => show.app))

    const genreCount = new Map<string, number>()
    for (const show of enrichedShows) {
      genreCount.set(show.genre, (genreCount.get(show.genre) ?? 0) + 1)
    }

    let topGenre = ''
    let topGenreCount = 0

    for (const [genre, count] of genreCount.entries()) {
      if (count > topGenreCount) {
        topGenre = genre
        topGenreCount = count
      }
    }

    const episodeCounts = await showsPrisma.fasttv.groupBy({
      by: ['show_id'],
      where: {
        content_type: 'episode',
      },
      _count: {
        _all: true,
      },
    })

    const avgEpisodes =
      episodeCounts.length > 0
        ? Math.round(episodeCounts.reduce((sum: number, item: any) => sum + item._count._all, 0) / episodeCounts.length)
        : 0

    const latestViewRows = await prisma.$queryRaw<Array<{ view_count: bigint | null }>>`
      SELECT DISTINCT ON (show_id) view_count
      FROM view_count
      ORDER BY show_id, date DESC, time DESC
    `

    const totalViewership = latestViewRows.reduce((sum, row) => sum + toInteger(row.view_count), 0)

    return {
      totalShows,
      totalViewership,
      avgEpisodes,
      topGenre,
      appsCount: appSet.size,
    }
  },

  async getFeaturedShows() {
    const result = await this.listShows({ sort: 'viewership-desc' }, { page: 1, limit: 5, skip: 0 })
    return result.items.slice(0, 5)
  },

  async createShow(payload: {
    title: string
    source?: string
    app: string
    genre: string
    hooks: string[]
    tone?: string
    cliffhangerStyle?: string
    advertisingIntensity?: string
    language?: string
    thumbnailColor?: string
  }) {
    ensureValidAppIds([payload.app])
    ensureValidGenre(payload.genre)

    const source = payload.source ?? APP_SOURCE_MAP[payload.app] ?? 'KukuTV'
    const existingShow = await showsPrisma.showsMaster.findFirst({
      where: {
        show_name: payload.title,
        source,
      },
      select: {
        id: true,
      },
    })

    if (existingShow) {
      throw new AppError(409, ERROR_CODES.DUPLICATE_SHOW_NAME, `Show name '${payload.title}' already exists`)
    }

    const createdShow = await showsPrisma.showsMaster.create({
      data: {
        show_name: payload.title,
        source,
      },
      select: {
        id: true,
      },
    })

    return this.getShowById(Number(createdShow.id))
  },

  async updateShow(
    showId: number,
    payload: {
      title?: string
      source?: string
      app?: string
      genre?: string
      hooks?: string[]
      tone?: string
      cliffhangerStyle?: string
      advertisingIntensity?: string
      language?: string
      thumbnailColor?: string
    },
  ) {
    if (payload.app) {
      ensureValidAppIds([payload.app])
    }

    ensureValidGenre(payload.genre)

    const id = BigInt(showId)
    const show = await showsPrisma.showsMaster.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        show_name: true,
        source: true,
      },
    })

    if (!show) {
      throw new AppError(404, ERROR_CODES.SHOW_NOT_FOUND, `Show with id ${showId} not found`)
    }

    const nextSource = payload.source ?? (payload.app ? APP_SOURCE_MAP[payload.app] ?? show.source : show.source)
    const nextTitle = payload.title ?? show.show_name

    if (nextTitle !== show.show_name || nextSource !== show.source) {
      const duplicate = await showsPrisma.showsMaster.findFirst({
        where: {
          show_name: nextTitle,
          source: nextSource,
          NOT: {
            id,
          },
        },
        select: {
          id: true,
        },
      })

      if (duplicate) {
        throw new AppError(409, ERROR_CODES.DUPLICATE_SHOW_NAME, `Show name '${nextTitle}' already exists`)
      }
    }

    await showsPrisma.showsMaster.update({
      where: {
        id,
      },
      data: {
        ...(payload.title ? { show_name: payload.title } : {}),
        ...(nextSource !== show.source ? { source: nextSource } : {}),
      },
    })

    return this.getShowById(showId)
  },

  async deleteShow(showId: number) {
    const id = BigInt(showId)
    const show = await showsPrisma.showsMaster.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    })

    if (!show) {
      throw new AppError(404, ERROR_CODES.SHOW_NOT_FOUND, `Show with id ${showId} not found`)
    }

    await showsPrisma.$transaction(async (transaction: any) => {
      await transaction.fasttv.deleteMany({
        where: {
          show_id: id,
        },
      })

      await transaction.viewCount.deleteMany({
        where: {
          show_id: id,
        },
      })

      await transaction.showsDetails.deleteMany({
        where: {
          show_id: id,
        },
      })

      await transaction.showThumbnail.deleteMany({
        where: {
          show_id: id,
        },
      })

      await transaction.showsMaster.delete({
        where: {
          id,
        },
      })
    })

    return {
      id: String(showId),
      deleted: true,
    }
  },
}
