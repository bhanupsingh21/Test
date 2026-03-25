"use client"

import { useMemo, useState, useCallback, useEffect } from "react"
import { AppShell } from "@/components/app-shell"
import { useAppFilter } from "@/lib/app-filter-context"
import { ContentTicker } from "@/components/radar/content-ticker"
import { SignalSummary } from "@/components/radar/signal-summary"
import { HeroSpotlight } from "@/components/radar/hero-spotlight"
import { RailsTracker } from "@/components/radar/rails-tracker"
import { ContentFeed } from "@/components/radar/content-feed"
import { ShowDetailSheet } from "@/components/radar/show-detail-sheet"
import {
  adaptContentEvents,
  adaptFastTvRadarData,
  adaptHeroPlacements,
  adaptRailPlacements,
  adaptShowDetail,
  adaptSignalSummary,
  adaptTickerItems,
  mergeShows,
} from "@/lib/api/adapters"
import {
  getFastTvList,
  getRadarContentEvents,
  getRadarHeroPlacements,
  getRadarRailPlacements,
  getRadarShowDetail,
  getRadarSignalSummary,
  getRadarTicker,
} from "@/lib/api/endpoints"
import { ApiClientError } from "@/lib/api/client"
import { setRuntimeShows } from "@/lib/mock-data"
import { Button } from "@/components/ui/button"
import type {
  ContentEvent,
  HeroPlacement,
  RailPlacement,
  Show,
  SignalSummary as SignalSummaryType,
  TickerItem,
} from "@/lib/types"
import type { QueryParams } from "@/lib/api/query"

function isFastTvSource(source: string): boolean {
  return source.trim().toLowerCase() === "fasttv"
}

const EMPTY_SIGNAL: SignalSummaryType = {
  totalMoves: 0,
  totalMovesChange: 0,
  newEntries: 0,
  newEntriesChange: 0,
  exits: 0,
  exitsChange: 0,
  topGainer: {
    showTitle: "N/A",
    app: "N/A",
    delta: "+0",
  },
  sparklines: {
    moves: [0, 0, 0, 0, 0, 0, 0],
    entries: [0, 0, 0, 0, 0, 0, 0],
    exits: [0, 0, 0, 0, 0, 0, 0],
  },
}

function RadarContent() {
  const { selectedSources, appSourceMap, isMappingLoaded, timeRange, compareMode } = useAppFilter()
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [runtimeCatalog, setRuntimeCatalog] = useState<Show[]>([])
  const [tickerItemsRaw, setTickerItemsRaw] = useState<TickerItem[]>([])
  const [signalSummaryRaw, setSignalSummaryRaw] = useState<SignalSummaryType>(EMPTY_SIGNAL)
  const [heroPlacementsRaw, setHeroPlacementsRaw] = useState<HeroPlacement[]>([])
  const [railPlacementsRaw, setRailPlacementsRaw] = useState<RailPlacement[]>([])
  const [contentEventsRaw, setContentEventsRaw] = useState<ContentEvent[]>([])
  const [coreRadarEmpty, setCoreRadarEmpty] = useState(false)

  const [selectedShowId, setSelectedShowId] = useState<string | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [detailData, setDetailData] = useState<{
    heroPlacements: HeroPlacement[]
    railPlacements: RailPlacement[]
    events: ContentEvent[]
  } | null>(null)

  const handleShowClick = useCallback((showId: string) => {
    setSelectedShowId(showId)
  }, [])

  const appSourceSignature = useMemo(
    () =>
      Object.entries(appSourceMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([appId, source]) => `${appId}:${source ?? ""}`)
        .join("|"),
    [appSourceMap]
  )

  const selectedSourceSignature = useMemo(
    () => selectedSources.slice().sort().join("|"),
    [selectedSources]
  )

  useEffect(() => {
    if (!isMappingLoaded) return

    let mounted = true

    async function loadRadarData() {
      setLoading(true)
      setError(null)

      try {
        if (selectedSources.length === 0) {
          setRuntimeCatalog([])
          setRuntimeShows([])
          setTickerItemsRaw([])
          setSignalSummaryRaw(EMPTY_SIGNAL)
          setHeroPlacementsRaw([])
          setRailPlacementsRaw([])
          setContentEventsRaw([])
          setCoreRadarEmpty(false)
          return
        }

        const fetchBySources = async <T,>(
          sources: string[],
          loader: (query?: QueryParams) => Promise<T[]>,
          query: QueryParams
        ): Promise<T[]> => {
          if (sources.length === 0) return []
          if (sources.length === 1) {
            return loader({ ...query, source: sources[0] })
          }

          const chunks = await Promise.all(
            sources.map((source) => loader({ ...query, source }))
          )
          return chunks.flat()
        }

        const coreSources = selectedSources.filter((source) => !isFastTvSource(source))
        const includeFastTv = selectedSources.some((source) => isFastTvSource(source))
        const emptySummaryDto = {
          totalMoves: 0,
          totalMovesChange: 0,
          newEntries: 0,
          newEntriesChange: 0,
          exits: 0,
          exitsChange: 0,
          topGainer: { showTitle: "N/A", app: "N/A", delta: "+0" },
          sparklines: { moves: [0, 0, 0, 0, 0, 0, 0], entries: [0, 0, 0, 0, 0, 0, 0], exits: [0, 0, 0, 0, 0, 0, 0] },
        }

        const [tickerDto, summaryDto, heroDto, railDto, eventsDto, fastTvRows] = await Promise.all([
          fetchBySources(coreSources, getRadarTicker, { page: 1, limit: 100, timeRange, compareMode }),
          coreSources.length === 0
            ? Promise.resolve(emptySummaryDto)
            : coreSources.length === 1
              ? getRadarSignalSummary({ source: coreSources[0], timeRange, compareMode })
              : getRadarSignalSummary({ timeRange, compareMode }),
          fetchBySources(coreSources, getRadarHeroPlacements, { page: 1, limit: 100, timeRange, compareMode }),
          fetchBySources(coreSources, getRadarRailPlacements, { page: 1, limit: 100, timeRange, compareMode }),
          fetchBySources(coreSources, getRadarContentEvents, { page: 1, limit: 100, timeRange, compareMode }),
          includeFastTv ? getFastTvList({ page: 1, limit: 100, sortOrder: "desc" }) : Promise.resolve([]),
        ])

        if (!mounted) return

        const hasCoreRadarData =
          tickerDto.length > 0 || heroDto.length > 0 || railDto.length > 0 || eventsDto.length > 0
        setCoreRadarEmpty(coreSources.length > 0 && !hasCoreRadarData)

        const ticker = adaptTickerItems(tickerDto, appSourceMap)
        const hero = adaptHeroPlacements(heroDto, appSourceMap)
        const rail = adaptRailPlacements(railDto, appSourceMap)
        const events = adaptContentEvents(eventsDto, appSourceMap)
        const fastTvAdapted = adaptFastTvRadarData(fastTvRows, appSourceMap)
        const summary = adaptSignalSummary(summaryDto, appSourceMap)

        const mergedShows = mergeShows([
          ...ticker.shows,
          ...hero.shows,
          ...rail.shows,
          ...fastTvAdapted.shows,
        ])

        setRuntimeCatalog(mergedShows)
        setRuntimeShows(mergedShows)
        const combinedTickerItems = [...ticker.items, ...fastTvAdapted.tickerItems]
        const seenTitles = new Set<string>()
        const uniqueTickerItems = combinedTickerItems.filter((item) => {
          const normalizedTitle = item.showTitle.trim().toLowerCase()
          if (seenTitles.has(normalizedTitle)) return false
          seenTitles.add(normalizedTitle)
          return true
        })
        setTickerItemsRaw(uniqueTickerItems)
        setSignalSummaryRaw(summary)
        setHeroPlacementsRaw([...hero.placements, ...fastTvAdapted.heroPlacements])
        setRailPlacementsRaw([...rail.placements, ...fastTvAdapted.railPlacements])
        setContentEventsRaw([...events, ...fastTvAdapted.events])
      } catch (err) {
        if (!mounted) return
        const message =
          err instanceof ApiClientError
            ? `${err.message}${err.requestId ? ` (req: ${err.requestId})` : ""}`
            : "Failed to load raydar data"
        setError(message)
        setCoreRadarEmpty(false)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadRadarData()

    return () => {
      mounted = false
    }
  }, [isMappingLoaded, appSourceSignature, selectedSourceSignature, timeRange, compareMode, reloadKey])

  useEffect(() => {
    if (!selectedShowId) {
      setDetailData(null)
      setDetailError(null)
      return
    }

    const showId = selectedShowId
    let mounted = true

    async function loadShowDetail() {
      setDetailLoading(true)
      setDetailError(null)

      try {
        const dto = await getRadarShowDetail(showId)
        if (!mounted) return

        const adapted = adaptShowDetail(dto, appSourceMap)
        if (adapted.show) {
          const merged = mergeShows([...runtimeCatalog, adapted.show])
          setRuntimeCatalog(merged)
          setRuntimeShows(merged)
        }

        setDetailData({
          heroPlacements: adapted.heroPlacements,
          railPlacements: adapted.railPlacements,
          events: adapted.events,
        })
      } catch (err) {
        if (!mounted) return
        const message =
          err instanceof ApiClientError
            ? `${err.message}${err.requestId ? ` (req: ${err.requestId})` : ""}`
            : "Failed to load show detail"
        setDetailError(message)
        setDetailData(null)
      } finally {
        if (mounted) setDetailLoading(false)
      }
    }

    void loadShowDetail()

    return () => {
      mounted = false
    }
  }, [selectedShowId, appSourceSignature])

  const filteredTickerItems = useMemo(
    () => tickerItemsRaw.filter((item) => selectedSources.includes(item.app)),
    [tickerItemsRaw, selectedSources]
  )

  const filteredHeroPlacements = useMemo(
    () => heroPlacementsRaw.filter((p) => selectedSources.includes(p.app)),
    [heroPlacementsRaw, selectedSources]
  )

  const filteredRailPlacements = useMemo(
    () => railPlacementsRaw.filter((p) => selectedSources.includes(p.app)),
    [railPlacementsRaw, selectedSources]
  )

  const filteredContentEvents = useMemo(
    () => contentEventsRaw.filter((e) => selectedSources.includes(e.app)),
    [contentEventsRaw, selectedSources]
  )

  const filteredSignalSummary = useMemo(() => {
    if (selectedSources.length === 0) return EMPTY_SIGNAL

    const totalMoves =
      filteredHeroPlacements.filter((p) => p.status === "moved-up" || p.status === "moved-down").length +
      filteredRailPlacements.filter((p) => p.status === "moved-up" || p.status === "moved-down").length

    const newEntries =
      filteredHeroPlacements.filter((p) => p.status === "entered").length +
      filteredRailPlacements.filter((p) => p.status === "entered").length

    const exits = filteredContentEvents.filter((e) => e.eventType.includes("exited")).length

    const topGainer = [...filteredHeroPlacements, ...filteredRailPlacements]
      .filter((p) => p.previousPosition && p.previousPosition > p.position)
      .sort((a, b) => (b.previousPosition! - b.position) - (a.previousPosition! - a.position))[0]
    const topGainerShowTitle = topGainer
      ? runtimeCatalog.find((show) => show.id === topGainer.showId)?.title ?? signalSummaryRaw.topGainer.showTitle
      : signalSummaryRaw.topGainer.showTitle

    return {
      ...signalSummaryRaw,
      totalMoves,
      newEntries,
      exits,
      topGainer: topGainer
        ? {
            showTitle: topGainerShowTitle,
            app: topGainer.app,
            delta: topGainer.previousPosition ? `+${topGainer.previousPosition - topGainer.position}` : "+0",
          }
        : signalSummaryRaw.topGainer,
    }
  }, [
    selectedSources.length,
    filteredHeroPlacements,
    filteredRailPlacements,
    filteredContentEvents,
    heroPlacementsRaw.length,
    railPlacementsRaw.length,
    signalSummaryRaw,
    runtimeCatalog,
  ])

  const retry = useCallback(() => {
    setReloadKey((k) => k + 1)
  }, [])

  return (
    <>
      {error && (
        <div className="mx-4 mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{error}</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={retry}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 p-4">
          <div className="h-8 animate-pulse rounded-md bg-muted" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="h-24 animate-pulse rounded-lg bg-muted" />
            <div className="h-24 animate-pulse rounded-lg bg-muted" />
            <div className="h-24 animate-pulse rounded-lg bg-muted" />
            <div className="h-24 animate-pulse rounded-lg bg-muted" />
          </div>
          <div className="h-48 animate-pulse rounded-lg bg-muted" />
          <div className="h-56 animate-pulse rounded-lg bg-muted" />
        </div>
      ) : (
        <>
          {filteredTickerItems.length > 0 ? (
            <ContentTicker items={filteredTickerItems} />
          ) : (
            <div className="border-b border-border bg-card px-4 py-2 text-center text-xs text-muted-foreground">
              No ticker data for selected apps
            </div>
          )}

          <SignalSummary data={filteredSignalSummary} />

          {coreRadarEmpty && (
            <div className="mx-4 mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              No raydar-placement-compatible records found for selected apps. Showing FastTV feed where available.
            </div>
          )}

          {filteredHeroPlacements.length > 0 && (
            <div className="mx-4 mb-2 rounded-[20px] border border-slate-200/80 bg-white py-1 shadow-[0_2px_14px_-3px_rgba(0,0,0,0.04)]">
              <HeroSpotlight placements={filteredHeroPlacements} onShowClick={handleShowClick} />
            </div>
          )}

          {filteredRailPlacements.length > 0 && (
            <RailsTracker placements={filteredRailPlacements} onShowClick={handleShowClick} />
          )}

          {filteredContentEvents.length > 0 && (
            <ContentFeed events={filteredContentEvents} onShowClick={handleShowClick} />
          )}
        </>
      )}

      {detailError && (
        <div className="mx-4 mb-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-700">
          {detailError}
        </div>
      )}
      {detailLoading && selectedShowId && (
        <div className="mx-4 mb-2 rounded-lg border border-border bg-card p-2 text-xs text-muted-foreground">
          Loading show details...
        </div>
      )}

      <ShowDetailSheet
        showId={selectedShowId}
        heroPlacements={detailData?.heroPlacements ?? filteredHeroPlacements}
        railPlacements={detailData?.railPlacements ?? filteredRailPlacements}
        events={detailData?.events ?? filteredContentEvents}
        onClose={() => {
          setSelectedShowId(null)
          setDetailData(null)
          setDetailError(null)
        }}
      />
    </>
  )
}

export default function RadarPage() {
  return (
    <AppShell title="Content Raydar">
      <RadarContent />
    </AppShell>
  )
}
