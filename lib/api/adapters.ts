import type {
  AppId,
  AppConfig,
  ContentEvent,
  ContentEventType,
  HeroPlacement,
  PlacementStatus,
  RailPlacement,
  Show,
  SignalSummary,
  TickerItem,
} from "@/lib/types"
import { buildSourceVisualBase, normalizeSourceKey } from "@/lib/constants"
import type {
  AdminAppDto,
  ContentLibraryItemDto,
  FastTvItemDto,
  RadarContentEventDto,
  RadarPlacementDto,
  RadarShowDetailDto,
  RadarTickerDto,
  SignalSummaryDto,
  TvGenrePulseDto,
} from "./contracts"

export type AppSourceMap = Record<string, string>
export type AppLogoMap = Record<string, string>
export type AppVisualMap = Record<string, AppConfig>

function toAppId(source: string, sourceMap: AppSourceMap): AppId {
  const direct = sourceMap[source]
  if (direct) return direct

  const normalizedSource = normalizeSourceKey(source)
  const fallbackEntry = Object.entries(sourceMap).find(
    ([sourceKey]) => normalizeSourceKey(sourceKey) === normalizedSource,
  )

  return fallbackEntry?.[1] ?? source
}

function toPlacementStatus(status: string): PlacementStatus {
  if (status === "entered" || status === "exited" || status === "moved-up" || status === "moved-down") {
    return status
  }
  return "holding"
}

function daysSince(timestamp?: string | null): number {
  if (!timestamp) return 1
  const ms = Date.now() - new Date(timestamp).getTime()
  if (!Number.isFinite(ms) || ms < 0) return 1
  return Math.max(1, Math.round(ms / 86400000))
}

function normalizeThumbnailUrl(thumbnailUrl?: string | null): string | null {
  if (!thumbnailUrl) return null
  const trimmed = thumbnailUrl.trim()
  if (!trimmed) return null

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null
    }
    return parsed.toString()
  } catch {
    return null
  }
}

function defaultShow(params: {
  id: string
  title: string
  app: AppId
  genre?: string
  language?: string
  episodeCount?: number
  views?: number | null
  previousViews?: number | null
  thumbnailUrl?: string | null
}): Show {
  const trendBase = params.views ?? 0
  return {
    id: params.id,
    title: params.title,
    app: params.app,
    genre: (params.genre as Show["genre"]) || "Drama",
    category: "Original",
    hooks: [],
    tone: "Dramatic",
    cliffhangerStyle: "Reveal",
    language: params.language ?? "Unknown",
    episodeCount: params.episodeCount ?? 0,
    thumbnailUrl: normalizeThumbnailUrl(params.thumbnailUrl),
    thumbnailColor: "#64748B",
    advertisingIntensity: "None",
    viewership:
      params.views !== null && params.views !== undefined
        ? {
            current: Math.max(0, params.views),
            previousDay:
              params.previousViews !== null && params.previousViews !== undefined
                ? Math.max(0, params.previousViews)
                : 0,
            trend: Array.from({ length: 7 }, (_, idx) => Math.max(0, Math.round(trendBase * (0.9 + idx * 0.02)))),
          }
        : undefined,
  }
}

export function mergeShows(shows: Show[]): Show[] {
  const byId = new Map<string, Show>()
  for (const show of shows) {
    byId.set(show.id, show)
  }
  return Array.from(byId.values())
}

export function buildAppSourceMap(adminApps: AdminAppDto[]): AppSourceMap {
  const map: AppSourceMap = {}

  for (const entry of adminApps) {
    const mappedSourceCandidate = entry.mapped_source_name ?? entry.mapped_app_id
    const mappedSource =
      mappedSourceCandidate && !/^\d+$/.test(mappedSourceCandidate.trim())
        ? mappedSourceCandidate.trim()
        : null

    map[entry.app_name] = mappedSource || entry.app_name
  }

  return map
}

export function buildAppVisualMap(adminApps: AdminAppDto[]): AppVisualMap {
  const map: AppVisualMap = {}

  for (const entry of adminApps) {
    const displayName = entry.visual_name?.trim() || entry.app_name
    const baseVisual = buildSourceVisualBase(displayName)
    const visual: AppConfig = {
      ...baseVisual,
      name: displayName,
      shortName: baseVisual.shortName,
      logoUrl: entry.logo_url,
      sourceInfoId: entry.source_info_id,
    }

    const candidateKeys = [
      entry.app_name,
      entry.visual_name,
      entry.mapped_source_name,
      entry.mapped_app_id,
    ]

    for (const candidate of candidateKeys) {
      if (!candidate || /^\d+$/.test(candidate.trim())) continue
      map[normalizeSourceKey(candidate)] = visual
    }
  }

  return map
}

export function buildAppLogoMap(adminApps: AdminAppDto[]): AppLogoMap {
  const map: AppLogoMap = {}

  for (const entry of adminApps) {
    if (entry.logo_url) {
      map[entry.app_name] = entry.logo_url
    }
  }

  return map
}

export function adaptTickerItems(
  rows: RadarTickerDto[],
  sourceMap: AppSourceMap,
): { items: TickerItem[]; shows: Show[] } {
  const shows: Show[] = []

  const items = rows
    .map((row) => {
      const appId = toAppId(row.app, sourceMap)

      shows.push(
        defaultShow({
          id: row.showId,
          title: row.showTitle,
          app: appId,
          genre: row.showsDetails?.tags?.[0] ?? row.genre,
          episodeCount: row.showsDetails?.episodeCount ?? undefined,
          views: row.currentViews ?? null,
          previousViews: row.previousViews ?? null,
          thumbnailUrl: row.thumbnailUrl,
        }),
      )

      return {
        showId: row.showId,
        showTitle: row.showTitle,
        app: appId,
        status: toPlacementStatus(row.status),
        positionDelta: row.positionDelta ?? undefined,
        viewershipDelta: row.viewershipDelta,
        genre: ((row.genre as TickerItem["genre"]) ?? "Drama"),
      } satisfies TickerItem
    })
    .filter((row) => !!row) as TickerItem[]

  return { items, shows: mergeShows(shows) }
}

export function adaptHeroPlacements(
  rows: RadarPlacementDto[],
  sourceMap: AppSourceMap,
): { placements: HeroPlacement[]; shows: Show[] } {
  const shows: Show[] = []

  const placements = rows
    .map((row) => {
      const appId = toAppId(row.source, sourceMap)

      shows.push(
        defaultShow({
          id: row.showId,
          title: row.showName,
          app: appId,
          genre: row.showsDetails?.tags?.[0] ?? row.tags?.[0],
          episodeCount: row.showsDetails?.episodeCount ?? undefined,
          views: row.currentViews ?? null,
          previousViews: row.previousViews ?? null,
          thumbnailUrl: row.thumbnailUrl,
        }),
      )

      return {
        showId: row.showId,
        app: appId,
        position: row.rank ?? 0,
        enteredAt: row.timestamp ?? new Date().toISOString(),
        daysInHero: daysSince(row.timestamp),
        previousPosition: row.previousRank ?? undefined,
        status: toPlacementStatus(row.status),
      } satisfies HeroPlacement
    })
    .filter((row) => !!row) as HeroPlacement[]

  return { placements, shows: mergeShows(shows) }
}

export function adaptRailPlacements(
  rows: RadarPlacementDto[],
  sourceMap: AppSourceMap,
): { placements: RailPlacement[]; shows: Show[] } {
  const shows: Show[] = []

  const placements = rows
    .map((row) => {
      const appId = toAppId(row.source, sourceMap)

      shows.push(
        defaultShow({
          id: row.showId,
          title: row.showName,
          app: appId,
          genre: row.showsDetails?.tags?.[0] ?? row.tags?.[0],
          episodeCount: row.showsDetails?.episodeCount ?? undefined,
          views: row.currentViews ?? null,
          previousViews: row.previousViews ?? null,
          thumbnailUrl: row.thumbnailUrl,
        }),
      )

      return {
        showId: row.showId,
        app: appId,
        railName: row.sectionType ?? row.tab ?? "Bucket",
        position: row.rank ?? 0,
        previousPosition: row.previousRank ?? undefined,
        status: toPlacementStatus(row.status),
        daysAtPosition: daysSince(row.timestamp),
      } satisfies RailPlacement
    })
    .filter((row) => !!row) as RailPlacement[]

  return { placements, shows: mergeShows(shows) }
}

function normalizeEventType(eventType: string): ContentEventType {
  const candidate = eventType
    .replace("hero_section-", "hero-")
    .replace("bucket-", "rail-")
  const valid: ContentEventType[] = [
    "hero-entered",
    "hero-exited",
    "hero-moved-up",
    "hero-moved-down",
    "rail-entered",
    "rail-exited",
    "rail-moved-up",
    "rail-moved-down",
    "rail-added",
    "rail-removed",
    "rail-reordered",
    "viewership-spike",
    "viewership-drop",
  ]

  if (valid.includes(candidate as ContentEventType)) return candidate as ContentEventType
  if (candidate.startsWith("hero-")) return "hero-entered"
  if (candidate.startsWith("rail-")) return "rail-added"
  return "viewership-spike"
}

export function adaptContentEvents(rows: RadarContentEventDto[], sourceMap: AppSourceMap): ContentEvent[] {
  return rows
    .map((row) => {
      const appId = toAppId(row.app, sourceMap)

      return {
        id: row.id,
        showId: row.showId,
        app: appId,
        timestamp: row.timestamp ?? new Date().toISOString(),
        eventType: normalizeEventType(row.eventType),
        detail: row.detail,
      } satisfies ContentEvent
    })
    .filter((row): row is ContentEvent => !!row)
}

export function adaptSignalSummary(dto: SignalSummaryDto, sourceMap: AppSourceMap): SignalSummary {
  const mappedTopGainerApp = toAppId(dto.topGainer.app, sourceMap)

  return {
    totalMoves: dto.totalMoves,
    totalMovesChange: dto.totalMovesChange,
    newEntries: dto.newEntries,
    newEntriesChange: dto.newEntriesChange,
    exits: dto.exits,
    exitsChange: dto.exitsChange,
    topGainer: {
      showTitle: dto.topGainer.showTitle,
      app: mappedTopGainerApp,
      delta: dto.topGainer.delta,
    },
    sparklines: dto.sparklines,
  }
}

export function adaptShowDetail(
  dto: RadarShowDetailDto,
  sourceMap: AppSourceMap,
): { show: Show | null; heroPlacements: HeroPlacement[]; railPlacements: RailPlacement[]; events: ContentEvent[] } {
  const appId = toAppId(dto.show.source, sourceMap)
  const currentViews = dto.viewCounts?.[0]?.value ?? null
  const previousViews = dto.viewCounts?.[1]?.value ?? null
  const snapshot = dto.heroPlacements[0]?.showsDetails ?? dto.railPlacements[0]?.showsDetails

  const show = defaultShow({
    id: dto.show.id,
    title: dto.show.show_name,
    app: appId,
    genre: snapshot?.tags?.[0],
    episodeCount: snapshot?.episodeCount ?? undefined,
    views: currentViews,
    previousViews,
    thumbnailUrl: dto.show.thumbnail_url,
  })

  const heroPlacements: HeroPlacement[] = dto.heroPlacements.map((row) => ({
    showId: dto.show.id,
    app: appId,
    position: row.rank ?? 0,
    enteredAt: row.timestamp ?? new Date().toISOString(),
    daysInHero: daysSince(row.timestamp),
    status: "holding",
  }))

  const railPlacements: RailPlacement[] = dto.railPlacements.map((row) => ({
    showId: dto.show.id,
    app: appId,
    railName: row.tab ?? "Bucket",
    position: row.rank ?? 0,
    status: "holding",
    daysAtPosition: daysSince(row.timestamp),
  }))

  const events: ContentEvent[] = dto.recentEvents.map((row) => ({
    id: `detail-${row.id}`,
    showId: dto.show.id,
    app: appId,
    timestamp: row.timestamp ?? new Date().toISOString(),
    eventType: normalizeEventType(row.type),
    detail: row.detail ?? row.type,
  }))

  return {
    show,
    heroPlacements,
    railPlacements,
    events,
  }
}

export function adaptTvGenrePulse(rows: TvGenrePulseDto[]): TvGenrePulseDto[] {
  return rows
}

export function adaptContentLibrary(
  rows: ContentLibraryItemDto[],
  sourceMap: AppSourceMap,
): Array<ContentLibraryItemDto & { sourceId: string }> {
  return rows.map((row) => ({
    ...row,
    sourceId: toAppId(row.source, sourceMap),
  }))
}

function fastTvTimestamp(row: FastTvItemDto): string {
  return row.created_at ?? row.release_date ?? new Date().toISOString()
}

export function adaptFastTvRadarData(
  rows: FastTvItemDto[],
  sourceMap: AppSourceMap,
): {
  shows: Show[]
  tickerItems: TickerItem[]
  heroPlacements: HeroPlacement[]
  railPlacements: RailPlacement[]
  events: ContentEvent[]
} {
  if (rows.length === 0) {
    return {
      shows: [],
      tickerItems: [],
      heroPlacements: [],
      railPlacements: [],
      events: [],
    }
  }

  const sortedRows = [...rows].sort((a, b) => {
    return new Date(fastTvTimestamp(b)).getTime() - new Date(fastTvTimestamp(a)).getTime()
  })

  const byShow = new Map<
    string,
    {
      showId: string
      showName: string
      source: string
      genre: string | undefined
      timestamp: string
      episodeCount: number
      maxEpisodeNo: number
      thumbnailUrl: string | null
    }
  >()

  for (const row of sortedRows) {
    const key = row.show_id
    const existing = byShow.get(key)
    if (!existing) {
      byShow.set(key, {
        showId: row.show_id,
        showName: row.show_name,
        source: row.source,
        genre: row.genre ?? undefined,
        timestamp: fastTvTimestamp(row),
        episodeCount: 1,
        maxEpisodeNo: row.episode_no ?? 0,
        thumbnailUrl: normalizeThumbnailUrl(row.show_thumbnail_url),
      })
      continue
    }

    existing.episodeCount += 1
    existing.maxEpisodeNo = Math.max(existing.maxEpisodeNo, row.episode_no ?? 0)
    if (!existing.thumbnailUrl) {
      existing.thumbnailUrl = normalizeThumbnailUrl(row.show_thumbnail_url)
    }
  }

  const rankedShows = Array.from(byShow.values()).sort((a, b) => {
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  })

  const shows = rankedShows.map((item) =>
    defaultShow({
      id: item.showId,
      title: item.showName,
      app: toAppId(item.source, sourceMap),
      genre: item.genre,
      episodeCount: Math.max(item.episodeCount, item.maxEpisodeNo),
      thumbnailUrl: item.thumbnailUrl,
    }),
  )

  const heroPlacements: HeroPlacement[] = rankedShows.slice(0, 3).map((item, idx) => ({
    showId: item.showId,
    app: toAppId(item.source, sourceMap),
    position: idx + 1,
    enteredAt: item.timestamp,
    daysInHero: daysSince(item.timestamp),
    status: "entered",
  }))

  const railPlacements: RailPlacement[] = rankedShows.slice(0, 30).map((item, idx) => ({
    showId: item.showId,
    app: toAppId(item.source, sourceMap),
    railName: "FastTV Feed",
    position: idx + 1,
    status: "entered",
    daysAtPosition: daysSince(item.timestamp),
  }))

  const tickerItems: TickerItem[] = rankedShows.slice(0, 30).map((item) => ({
    showId: item.showId,
    showTitle: item.showName,
    app: toAppId(item.source, sourceMap),
    status: "entered",
    genre: (item.genre as TickerItem["genre"]) ?? "Drama",
  }))

  const events: ContentEvent[] = sortedRows.slice(0, 50).map((row) => {
    const episodeLabel = row.episode_no ? `Episode ${row.episode_no}` : "New episode"
    const title = row.title ?? row.show_name
    return {
      id: `fasttv-${row.id}`,
      showId: row.show_id,
      app: toAppId(row.source, sourceMap),
      timestamp: fastTvTimestamp(row),
      eventType: "rail-entered",
      detail: `${episodeLabel}: ${title}`,
    }
  })

  return {
    shows: mergeShows(shows),
    tickerItems,
    heroPlacements,
    railPlacements,
    events,
  }
}
