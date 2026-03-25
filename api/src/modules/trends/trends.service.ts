import { Prisma } from '@prisma/client'
import { logger } from '../../config/logger'
import { prisma } from '../../db/prisma'
import { AppError, ERROR_CODES } from '../../utils/errors'
import { GENRES, HOOKS } from '../shows/shows.schema'

const RANGE_TO_DAYS: Record<string, number> = {
  '7d': 7,
  '14d': 14,
  '30d': 30,
}

type Genre = (typeof GENRES)[number]
type Hook = (typeof HOOKS)[number]

type ShowContext = {
  id: bigint
  title: string
  source: string
  genre: Genre
  hooks: Hook[]
}

const GENRE_VALUES: readonly string[] = GENRES
const HOOK_VALUES: readonly string[] = HOOKS

const RECOVERABLE_DB_CODES = new Set(['42501', '42P01'])

const extractDbCode = (error: unknown): string | undefined => {
  if (!error || typeof error !== 'object') return undefined
  const candidate = error as { code?: unknown; meta?: { code?: unknown } }
  if (typeof candidate.meta?.code === 'string') return candidate.meta.code
  if (typeof candidate.code === 'string') return candidate.code
  return undefined
}

const isRecoverableReadError = (error: unknown): boolean => {
  const dbCode = extractDbCode(error)
  if (dbCode && RECOVERABLE_DB_CODES.has(dbCode)) {
    return true
  }

  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : ''

  return /permission denied|does not exist|relation .* does not exist/i.test(message)
}

const withReadFallback = async <T>(operation: () => Promise<T>, fallback: T, context: string): Promise<T> => {
  try {
    return await operation()
  } catch (error) {
    if (!isRecoverableReadError(error)) {
      throw error
    }

    logger.warn(
      {
        err: error,
        dbCode: extractDbCode(error),
        context,
      },
      'trends read failed; returning fallback data',
    )

    return fallback
  }
}

const parseCsv = (value?: string): string[] => {
  if (!value) {
    return []
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

const normalizeSourceName = (value: string): string =>
  value.trim().toLowerCase().replace(/[\s_-]+/g, '')

const normalizeRangeDays = (range?: string): number => {
  if (!range) {
    return RANGE_TO_DAYS['14d']
  }

  const days = RANGE_TO_DAYS[range]
  if (!days) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, `Invalid range value: ${range}`)
  }

  return days
}

const toInt = (value: bigint | number | null | undefined): number => {
  if (typeof value === 'bigint') {
    return Number(value)
  }

  return value ?? 0
}

const toNumber = (value: unknown): number => {
  if (typeof value === 'number') {
    return value
  }

  if (typeof value === 'bigint') {
    return Number(value)
  }

  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }

  return 0
}

const percentageChange = (current: number, previous: number): number => {
  if (previous <= 0) {
    return 0
  }

  return Number((((current - previous) / previous) * 100).toFixed(2))
}

const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10)

const buildDateWindow = (days: number): string[] => {
  const dates: string[] = []
  const now = new Date()

  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    date.setUTCDate(date.getUTCDate() - index)
    dates.push(toIsoDate(date))
  }

  return dates
}

const normalizeGenreCandidate = (rawValue?: string | null): Genre | undefined => {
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
  if (normalized.includes('fantasy') || normalized.includes('lycan') || normalized.includes('supernatural'))
    return 'Fantasy'
  if (normalized.includes('horror') || normalized.includes('ghost')) return 'Horror'
  if (normalized.includes('action') || normalized.includes('fight')) return 'Action'
  if (normalized.includes('mystery') || normalized.includes('detective')) return 'Mystery'
  if (normalized.includes('family')) return 'Family'
  if (normalized.includes('drama')) return 'Drama'

  return undefined
}

const normalizeHookCandidate = (rawValue?: string | null): Hook | undefined => {
  if (!rawValue) {
    return undefined
  }

  const normalized = rawValue.trim().toLowerCase().replace(/[_\s]+/g, '-')
  if (!normalized) {
    return undefined
  }

  if (HOOK_VALUES.includes(normalized)) {
    return normalized as Hook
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

const resolveRequestedGenres = (genresCsv?: string): Genre[] => {
  const parsedGenres = parseCsv(genresCsv)
  if (parsedGenres.length === 0) {
    return [...GENRES]
  }

  const resolved: Genre[] = []
  for (const candidate of parsedGenres) {
    const matched = GENRES.find((genre) => genre.toLowerCase() === candidate.toLowerCase())
    if (!matched) {
      throw new AppError(400, ERROR_CODES.INVALID_GENRE, `Invalid genre: ${candidate}`)
    }

    if (!resolved.includes(matched)) {
      resolved.push(matched)
    }
  }

  return resolved
}

const loadSourceUniverse = async (): Promise<string[]> => {
  const [sourceInfoRows, showsMasterRows] = await Promise.all([
    withReadFallback(
      () => prisma.$queryRaw<Array<{ app_name: string }>>`
        SELECT app_name
        FROM source_info
        ORDER BY app_name ASC
      `,
      [] as Array<{ app_name: string }>,
      'loadSourceUniverse.source_info',
    ),
    withReadFallback(
      () =>
        prisma.showsMaster.findMany({
          select: { source: true },
          distinct: ['source'],
          orderBy: { source: 'asc' },
        }),
      [] as Array<{ source: string }>,
      'loadSourceUniverse.shows_master',
    ),
  ])

  const uniqueSources = new Map<string, string>()
  for (const row of sourceInfoRows) {
    const source = row.app_name.trim()
    if (!source) continue
    uniqueSources.set(normalizeSourceName(source), source)
  }

  for (const row of showsMasterRows) {
    const source = row.source.trim()
    if (!source) continue
    if (!uniqueSources.has(normalizeSourceName(source))) {
      uniqueSources.set(normalizeSourceName(source), source)
    }
  }

  return Array.from(uniqueSources.values()).sort((a, b) => a.localeCompare(b))
}

const normalizeSources = async (appsCsv?: string): Promise<string[]> => {
  const availableSources = await loadSourceUniverse()
  const availableByKey = new Map<string, string>(
    availableSources.map((source) => [normalizeSourceName(source), source] as const),
  )

  const requestedSources = parseCsv(appsCsv)
  if (requestedSources.length === 0) {
    return availableSources
  }

  const resolvedSources: string[] = []
  const invalidSources: string[] = []

  for (const requested of requestedSources) {
    const resolved = availableByKey.get(normalizeSourceName(requested))
    if (!resolved) {
      invalidSources.push(requested)
      continue
    }

    if (!resolvedSources.includes(resolved)) {
      resolvedSources.push(resolved)
    }
  }

  if (invalidSources.length > 0) {
    throw new AppError(400, ERROR_CODES.INVALID_APP_ID, `Invalid app id: ${invalidSources[0]}`)
  }

  return resolvedSources
}

const loadShowContexts = async (sources: string[]): Promise<ShowContext[]> => {
  if (sources.length === 0) {
    return []
  }

  const shows = await withReadFallback(
    () =>
      prisma.showsMaster.findMany({
        where: {
          source: { in: sources },
        },
        select: {
          id: true,
          show_name: true,
          source: true,
        },
      }),
    [] as Array<{ id: bigint; show_name: string; source: string }>,
    'loadShowContexts.shows_master',
  )

  if (shows.length === 0) {
    return []
  }

  const showIds = shows.map((show) => show.id)

  const [latestTagRows, latestFasttvRows] = await Promise.all([
    withReadFallback(
      () => prisma.$queryRaw<Array<{ show_id: bigint; tags: string[] }>>`
      SELECT DISTINCT ON (sd.show_id)
        sd.show_id,
        sd.tags
      FROM shows_details sd
      JOIN shows_master s ON s.id = sd.show_id
      WHERE s.source IN (${Prisma.join(sources)})
      ORDER BY sd.show_id, sd.date DESC, sd.time DESC
    `,
      [] as Array<{ show_id: bigint; tags: string[] }>,
      'loadShowContexts.shows_details',
    ),
    withReadFallback(
      () => prisma.$queryRaw<Array<{ show_id: bigint; genre: string | null }>>`
      SELECT DISTINCT ON (f.show_id)
        f.show_id,
        f.genre
      FROM fasttv f
      JOIN shows_master s ON s.id = f.show_id
      WHERE s.source IN (${Prisma.join(sources)})
      ORDER BY f.show_id, f.created_at DESC NULLS LAST, f.id DESC
    `,
      [] as Array<{ show_id: bigint; genre: string | null }>,
      'loadShowContexts.fasttv',
    ),
  ])

  const latestTagsByShowId = new Map(latestTagRows.map((row) => [row.show_id.toString(), row.tags ?? []]))
  const latestFasttvGenreByShowId = new Map(
    latestFasttvRows.map((row) => [row.show_id.toString(), row.genre]),
  )

  return shows.map((show) => {
    const showKey = show.id.toString()
    const tags = latestTagsByShowId.get(showKey) ?? []

    const tagsGenre = tags.map((tag) => normalizeGenreCandidate(tag)).find(Boolean)
    const fasttvGenre = normalizeGenreCandidate(latestFasttvGenreByShowId.get(showKey))

    const hooks = new Set<Hook>()
    for (const tag of tags) {
      const hook = normalizeHookCandidate(tag)
      if (hook) hooks.add(hook)
    }

    return {
      id: show.id,
      title: show.show_name,
      source: show.source,
      genre: tagsGenre ?? fasttvGenre ?? 'Drama',
      hooks: Array.from(hooks),
    }
  })
}

const loadViewSnapshots = async (sources: string[], days: number) => {
  if (sources.length === 0) {
    return new Map<string, { current: number; baseline: number }>()
  }

  const rows = await withReadFallback(
    () =>
      prisma.$queryRaw<
        Array<{ show_id: bigint; current_view_count: bigint | null; baseline_view_count: bigint | null }>
      >`
    SELECT
      s.id AS show_id,
      current_snapshot.view_count AS current_view_count,
      baseline_snapshot.view_count AS baseline_view_count
    FROM shows_master s
    LEFT JOIN LATERAL (
      SELECT vc.view_count
      FROM view_count vc
      WHERE vc.show_id = s.id
      ORDER BY vc.date DESC, vc.time DESC
      LIMIT 1
    ) current_snapshot ON TRUE
    LEFT JOIN LATERAL (
      SELECT vc.view_count
      FROM view_count vc
      WHERE vc.show_id = s.id
        AND vc.date <= CURRENT_DATE - (${days - 1} * INTERVAL '1 day')
      ORDER BY vc.date DESC, vc.time DESC
      LIMIT 1
    ) baseline_snapshot ON TRUE
    WHERE s.source IN (${Prisma.join(sources)})
  `,
    [] as Array<{ show_id: bigint; current_view_count: bigint | null; baseline_view_count: bigint | null }>,
    'loadViewSnapshots.view_count',
  )

  return new Map(
    rows.map((row) => [
      row.show_id.toString(),
      {
        current: toInt(row.current_view_count),
        baseline: toInt(row.baseline_view_count),
      },
    ]),
  )
}

const loadLatestViews = async (sources: string[]) => {
  if (sources.length === 0) {
    return new Map<string, number>()
  }

  const rows = await withReadFallback(
    () => prisma.$queryRaw<Array<{ show_id: bigint; current_view_count: bigint | null }>>`
    SELECT
      s.id AS show_id,
      current_snapshot.view_count AS current_view_count
    FROM shows_master s
    LEFT JOIN LATERAL (
      SELECT vc.view_count
      FROM view_count vc
      WHERE vc.show_id = s.id
      ORDER BY vc.date DESC, vc.time DESC
      LIMIT 1
    ) current_snapshot ON TRUE
    WHERE s.source IN (${Prisma.join(sources)})
  `,
    [] as Array<{ show_id: bigint; current_view_count: bigint | null }>,
    'loadLatestViews.view_count',
  )

  return new Map(rows.map((row) => [row.show_id.toString(), toInt(row.current_view_count)]))
}

const loadDailyLatestViews = async (sources: string[], days: number) => {
  if (sources.length === 0) {
    return [] as Array<{ show_id: bigint; date: Date; view_count: bigint | null }>
  }

  return withReadFallback(
    () => prisma.$queryRaw<Array<{ show_id: bigint; date: Date; view_count: bigint | null }>>`
    SELECT
      daily.show_id,
      daily.date,
      daily.view_count
    FROM (
      SELECT
        vc.show_id,
        vc.date,
        vc.view_count,
        ROW_NUMBER() OVER (PARTITION BY vc.show_id, vc.date ORDER BY vc.time DESC) AS rn
      FROM view_count vc
      JOIN shows_master s ON s.id = vc.show_id
      WHERE s.source IN (${Prisma.join(sources)})
        AND vc.date >= CURRENT_DATE - (${days - 1} * INTERVAL '1 day')
    ) daily
    WHERE daily.rn = 1
    ORDER BY daily.date ASC
  `,
    [] as Array<{ show_id: bigint; date: Date; view_count: bigint | null }>,
    'loadDailyLatestViews.view_count',
  )
}

export const trendsService = {
  async getGenreDistribution(appsCsv?: string) {
    const sources = await normalizeSources(appsCsv)
    const shows = await loadShowContexts(sources)

    const counts = new Map<Genre, number>()
    for (const show of shows) {
      counts.set(show.genre, (counts.get(show.genre) ?? 0) + 1)
    }

    const total = Array.from(counts.values()).reduce((sum, count) => sum + count, 0)

    return Array.from(counts.entries())
      .map(([name, value]) => ({
        name,
        value,
        percentage: total > 0 ? Math.round((value / total) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value)
  },

  async getGenreMomentum(appsCsv?: string, range?: string) {
    const sources = await normalizeSources(appsCsv)
    const days = normalizeRangeDays(range)
    const shows = await loadShowContexts(sources)
    const snapshotByShowId = await loadViewSnapshots(sources, days)

    const byGenre = new Map<
      Genre,
      {
        showCount: number
        totalViewership: number
        baselineViewership: number
        topShow: { id: string; title: string; app: string; viewership: number } | null
      }
    >()

    for (const show of shows) {
      const snapshot = snapshotByShowId.get(show.id.toString())
      const currentViewership = snapshot?.current ?? 0
      const baselineViewership = snapshot?.baseline ?? 0

      if (!byGenre.has(show.genre)) {
        byGenre.set(show.genre, {
          showCount: 0,
          totalViewership: 0,
          baselineViewership: 0,
          topShow: null,
        })
      }

      const genreData = byGenre.get(show.genre)
      if (!genreData) {
        continue
      }

      genreData.showCount += 1
      genreData.totalViewership += currentViewership
      genreData.baselineViewership += baselineViewership

      if (!genreData.topShow || currentViewership > genreData.topShow.viewership) {
        genreData.topShow = {
          id: show.id.toString(),
          title: show.title,
          app: show.source,
          viewership: currentViewership,
        }
      }
    }

    return Array.from(byGenre.entries())
      .map(([genre, values]) => ({
        genre,
        showCount: values.showCount,
        totalViewership: values.totalViewership,
        avgViewership: values.showCount > 0 ? Math.round(values.totalViewership / values.showCount) : 0,
        change: percentageChange(values.totalViewership, values.baselineViewership),
        topShow: values.topShow
          ? {
              id: values.topShow.id,
              title: values.topShow.title,
              app: values.topShow.app,
            }
          : null,
      }))
      .sort((a, b) => b.change - a.change)
  },

  async getGenreTimeseries(appsCsv?: string, range?: string, genresCsv?: string) {
    const sources = await normalizeSources(appsCsv)
    const days = normalizeRangeDays(range)
    const genres = resolveRequestedGenres(genresCsv)
    const shows = await loadShowContexts(sources)
    const genreByShowId = new Map(shows.map((show) => [show.id.toString(), show.genre]))
    const rows = await loadDailyLatestViews(sources, days)

    const resultMap = new Map<string, Record<string, number>>()

    for (const date of buildDateWindow(days)) {
      const entry: Record<string, number> = {}
      for (const genre of genres) {
        entry[genre] = 0
      }
      resultMap.set(date, entry)
    }

    for (const row of rows) {
      const genre = genreByShowId.get(row.show_id.toString())
      if (!genre || !genres.includes(genre)) {
        continue
      }

      const date = toIsoDate(row.date)
      const dayEntry = resultMap.get(date)
      if (!dayEntry) {
        continue
      }

      dayEntry[genre] += toInt(row.view_count)
    }

    return Array.from(resultMap.entries()).map(([date, values]) => ({
      date,
      ...values,
    }))
  },

  async getHookAnalysis(appsCsv?: string) {
    const sources = await normalizeSources(appsCsv)
    const shows = await loadShowContexts(sources)
    const currentViews = await loadLatestViews(sources)

    const byHook = new Map<
      Hook,
      {
        showIds: Set<string>
        totalViewership: number
        topShow: { id: string; title: string; app: string; viewership: number } | null
      }
    >()

    for (const show of shows) {
      const viewership = currentViews.get(show.id.toString()) ?? 0
      const uniqueHooks = new Set(show.hooks)

      for (const hook of uniqueHooks) {
        if (!byHook.has(hook)) {
          byHook.set(hook, {
            showIds: new Set<string>(),
            totalViewership: 0,
            topShow: null,
          })
        }

        const hookData = byHook.get(hook)
        if (!hookData) {
          continue
        }

        if (!hookData.showIds.has(show.id.toString())) {
          hookData.showIds.add(show.id.toString())
          hookData.totalViewership += viewership
        }

        if (!hookData.topShow || viewership > hookData.topShow.viewership) {
          hookData.topShow = {
            id: show.id.toString(),
            title: show.title,
            app: show.source,
            viewership,
          }
        }
      }
    }

    return Array.from(byHook.entries())
      .map(([hook, values]) => {
        const count = values.showIds.size

        return {
          hook,
          count,
          avgViewership: count > 0 ? Math.round(values.totalViewership / count) : 0,
          totalViewership: values.totalViewership,
          topShow: values.topShow
            ? {
                id: values.topShow.id,
                title: values.topShow.title,
                app: values.topShow.app,
              }
            : null,
        }
      })
      .sort((a, b) => b.avgViewership - a.avgViewership)
  },

  async getAppGenreMatrix(appsCsv?: string): Promise<Array<Record<string, string | number>>> {
    const sources = await normalizeSources(appsCsv)
    const shows = await loadShowContexts(sources)

    const matrixMap = new Map<string, Record<string, number>>()
    for (const source of sources) {
      const entry: Record<string, number> = { total: 0 }
      for (const genre of GENRES) {
        entry[genre] = 0
      }
      matrixMap.set(source, entry)
    }

    for (const show of shows) {
      const sourceEntry = matrixMap.get(show.source)
      if (!sourceEntry) {
        continue
      }

      sourceEntry[show.genre] = (sourceEntry[show.genre] ?? 0) + 1
      sourceEntry.total += 1
    }

    return sources.map((source) => ({
      app: source,
      ...(matrixMap.get(source) ?? { total: 0 }),
    }))
  },

  async getAppSpecialization(appsCsv?: string) {
    const sources = await normalizeSources(appsCsv)
    const matrix = await this.getAppGenreMatrix(sources.join(','))

    const appTotals = new Map<string, number>()
    for (const row of matrix) {
      const source = typeof row.app === 'string' ? row.app : String(row.app)
      appTotals.set(source, toNumber(row.total))
    }

    return GENRES.map((genre) => {
      const specialization: Record<string, string | number> = { genre }

      for (const source of sources) {
        const sourceRow = matrix.find((row) => row.app === source)
        const total = appTotals.get(source) ?? 0
        const genreCount = sourceRow ? toNumber(sourceRow[genre]) : 0
        specialization[source] = total > 0 ? Math.round((genreCount / total) * 100) : 0
      }

      return specialization
    })
  },

  async getInsights(appsCsv?: string, range?: string) {
    const momentum = await this.getGenreMomentum(appsCsv, range)
    const hooks = await this.getHookAnalysis(appsCsv)

    const insights: Array<{ type: 'positive' | 'warning' | 'info'; title: string; description: string }> = []

    const topGainer = momentum.find((item) => item.change > 5)
    if (topGainer) {
      insights.push({
        type: 'positive',
        title: `${topGainer.genre} is surging`,
        description: `Up ${topGainer.change}% with ${topGainer.showCount} active shows`,
      })
    }

    const topLoser = [...momentum].reverse().find((item) => item.change < -5)
    if (topLoser) {
      insights.push({
        type: 'warning',
        title: `${topLoser.genre} losing momentum`,
        description: `Down ${Math.abs(topLoser.change)}% - consider content refresh`,
      })
    }

    if (hooks.length > 0) {
      const dominantHook = [...hooks].sort((a, b) => b.count - a.count)[0]
      insights.push({
        type: 'info',
        title: `${dominantHook.hook} dominates`,
        description: `Used in ${dominantHook.count} shows - strong audience appeal`,
      })
    }

    return insights
  },
}
