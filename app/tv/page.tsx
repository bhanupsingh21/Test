"use client"

import { useState, useEffect, useCallback } from "react"
import { ArrowLeft, Pause, Play, ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { HeroMoversSlide } from "@/components/tv/slide-hero-movers"
import { TopGainersSlide } from "@/components/tv/slide-top-gainers"
import { NewEntriesSlide } from "@/components/tv/slide-new-entries"
import { GenrePulseSlide } from "@/components/tv/slide-genre-pulse"
import { ApiClientError, apiGet, clearApiResponseCache } from "@/lib/api/client"
import {
  buildAppLogoMap,
  buildAppSourceMap,
  buildAppVisualMap,
  adaptHeroPlacements,
  adaptRailPlacements,
  adaptTvGenrePulse,
  mergeShows,
} from "@/lib/api/adapters"
import { AppFilterProvider, readStoredDashboardFilters, useAppFilter } from "@/lib/app-filter-context"
import {
  getAdminApps,
  getTvGenrePulse,
  getTvHeroMovers,
  getTvNewEntries,
  getTvTopGainers,
} from "@/lib/api/endpoints"
import { cn } from "@/lib/utils"
import type { CompareMode, HeroPlacement, RailPlacement, Show, TimeRange } from "@/lib/types"
import type { TvGenrePulseDto } from "@/lib/api/contracts"
import { getModulePrimaryPath, normalizeAllowedModules } from "@/lib/access-modules"
import { setRuntimeSourceVisuals } from "@/lib/constants"

const SLIDE_DURATION = 12000 // 12 seconds

const SLIDES = [
  { id: "hero-movers", title: "Hero Movers" },
  { id: "top-gainers", title: "Top Gainers" },
  { id: "new-entries", title: "New Entries" },
  { id: "genre-pulse", title: "Genre Pulse" },
]

function TVPageContent() {
  const router = useRouter()
  const {
    setAppSourceMap,
    setAppLogoMap,
    setAvailableSources,
    setSelectedSources,
    setIsMappingLoaded,
  } = useAppFilter()
  const initialFilters = readStoredDashboardFilters()
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [shows, setShows] = useState<Show[]>([])
  const [heroPlacements, setHeroPlacements] = useState<HeroPlacement[]>([])
  const [railPlacements, setRailPlacements] = useState<RailPlacement[]>([])
  const [newEntries, setNewEntries] = useState<HeroPlacement[]>([])
  const [genrePulseData, setGenrePulseData] = useState<TvGenrePulseDto[]>([])
  const [hasTvAccess, setHasTvAccess] = useState<boolean | null>(null)
  const [timeRange] = useState<TimeRange>(initialFilters.timeRange)
  const [compareMode] = useState<CompareMode>(initialFilters.compareMode)

  useEffect(() => {
    let mounted = true

    let cachedAllowedModules: string[] = []
    if (typeof window !== "undefined") {
      try {
        const cachedAllowedModulesRaw = window.localStorage.getItem("creative_os.cached_allowed_modules")
        const parsed = cachedAllowedModulesRaw ? JSON.parse(cachedAllowedModulesRaw) : []
        cachedAllowedModules = Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : []
      } catch {
        cachedAllowedModules = []
      }
    }

    if (normalizeAllowedModules(cachedAllowedModules).includes("raydar.tv")) {
      setHasTvAccess(true)
      return () => {
        mounted = false
      }
    }

    async function validateTvAccess() {
      try {
        const response = await apiGet<{ allowedModules?: string[] }>("/auth/me")
        if (!mounted) return

        const allowedModules = normalizeAllowedModules(response.data?.allowedModules ?? [])
        if (typeof window !== "undefined") {
          window.localStorage.setItem("creative_os.cached_allowed_modules", JSON.stringify(allowedModules))
        }
        if (allowedModules.includes("raydar.tv")) {
          setHasTvAccess(true)
          return
        }

        setHasTvAccess(false)
        router.replace(getModulePrimaryPath(allowedModules[0] ?? "raydar.home"))
      } catch {
        if (!mounted) return
        setHasTvAccess(false)
        router.replace("/raydar")
      }
    }

    void validateTvAccess()
    return () => {
      mounted = false
    }
  }, [router])

  // Auto-advance
  useEffect(() => {
    if (isPaused) return

    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setCurrentSlide((s) => (s + 1) % SLIDES.length)
          return 0
        }
        return p + 100 / (SLIDE_DURATION / 100)
      })
    }, 100)

    return () => clearInterval(interval)
  }, [isPaused])

  // Keyboard controls
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === " " || e.key === "Space") {
        e.preventDefault()
        setIsPaused((p) => !p)
      }
      if (e.key === "ArrowRight") {
        setCurrentSlide((s) => (s + 1) % SLIDES.length)
        setProgress(0)
      }
      if (e.key === "ArrowLeft") {
        setCurrentSlide((s) => (s - 1 + SLIDES.length) % SLIDES.length)
        setProgress(0)
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [])

  const goTo = useCallback((idx: number) => {
    setCurrentSlide(idx)
    setProgress(0)
  }, [])

  const loadSlides = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      clearApiResponseCache("/admin/apps")
      const [apps, heroRows, topRows, newRows, pulseRows] = await Promise.all([
        getAdminApps().catch(() => []),
        getTvHeroMovers({ page: 1, limit: 60, timeRange, compareMode }),
        getTvTopGainers({ page: 1, limit: 80, timeRange, compareMode }),
        getTvNewEntries({ page: 1, limit: 80, timeRange, compareMode }),
        getTvGenrePulse({ page: 1, limit: 100, timeRange }),
      ])

      const sourceMap = buildAppSourceMap(apps)
      setRuntimeSourceVisuals(buildAppVisualMap(apps))
      setAppSourceMap(sourceMap)
      setAppLogoMap(buildAppLogoMap(apps))
      const sources = Array.from(new Set(apps.map((item) => item.app_name))).sort()
      setAvailableSources(sources)
      setSelectedSources((current) => {
        if (current.length === 0) return sources
        return current.filter((source) => sources.includes(source))
      })
      setIsMappingLoaded(true)
      const hero = adaptHeroPlacements(heroRows, sourceMap)
      const rails = adaptRailPlacements(topRows, sourceMap)
      const entries = adaptHeroPlacements(newRows, sourceMap)

      setHeroPlacements(hero.placements)
      setRailPlacements(rails.placements)
      setNewEntries(entries.placements)
      setGenrePulseData(adaptTvGenrePulse(pulseRows))
      setShows(mergeShows([...hero.shows, ...rails.shows, ...entries.shows]))
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? `${err.message}${err.requestId ? ` (req: ${err.requestId})` : ""}`
          : "Failed to load TV slides"
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [
    compareMode,
    setAppLogoMap,
    setAppSourceMap,
    setAvailableSources,
    setIsMappingLoaded,
    setSelectedSources,
    timeRange,
  ])

  useEffect(() => {
    if (hasTvAccess !== true) return
    void loadSlides()
  }, [hasTvAccess, loadSlides, reloadKey])

  if (hasTvAccess === null) {
    return <div className="h-screen w-screen bg-slate-900" />
  }

  if (!hasTvAccess) {
    return null
  }

  return (
    <div
      className="relative flex h-screen w-screen flex-col overflow-hidden bg-slate-900 text-white"
      onClick={() => setIsPaused((p) => !p)}
    >
      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <Link href="/raydar" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="sm"
              className="text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Exit
            </Button>
          </Link>
          <span className="text-sm font-bold tracking-wider text-slate-500 uppercase">
            raydar / TV
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-slate-400 hover:bg-slate-800 hover:text-white"
            onClick={(e) => {
              e.stopPropagation()
              goTo((currentSlide - 1 + SLIDES.length) % SLIDES.length)
            }}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs font-medium tabular-nums text-slate-500">
            {currentSlide + 1} / {SLIDES.length}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="text-slate-400 hover:bg-slate-800 hover:text-white"
            onClick={(e) => {
              e.stopPropagation()
              goTo((currentSlide + 1) % SLIDES.length)
            }}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="ml-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            onClick={(e) => {
              e.stopPropagation()
              setIsPaused((p) => !p)
            }}
          >
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {error && (
        <div className="relative z-10 mx-6 mb-3 rounded-lg border border-red-400/40 bg-red-950/30 px-3 py-2 text-xs text-red-200">
          <div className="flex items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              className="h-7 border-red-300/40 bg-transparent px-2 text-red-100 hover:bg-red-900/40"
              onClick={(e) => {
                e.stopPropagation()
                setReloadKey((k) => k + 1)
              }}
            >
              Retry
            </Button>
          </div>
        </div>
      )}

      {/* Slides */}
      <div className="relative flex-1 overflow-hidden">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <div className="h-20 w-20 animate-pulse rounded-2xl bg-slate-800" />
          </div>
        ) : (
          SLIDES.map((slide, idx) => (
            <div
              key={slide.id}
              className={cn(
                "absolute inset-0 transition-opacity duration-700",
                idx === currentSlide ? "opacity-100" : "pointer-events-none opacity-0"
              )}
            >
              {slide.id === "hero-movers" && (
                <HeroMoversSlide placements={heroPlacements} shows={shows} />
              )}
              {slide.id === "top-gainers" && (
                <TopGainersSlide placements={railPlacements} shows={shows} />
              )}
              {slide.id === "new-entries" && (
                <NewEntriesSlide placements={newEntries} shows={shows} />
              )}
              {slide.id === "genre-pulse" && (
                <GenrePulseSlide
                  shows={shows}
                  railPlacements={railPlacements}
                  heroPlacements={heroPlacements}
                  genrePulseData={genrePulseData}
                />
              )}
            </div>
          ))
        )}
      </div>

      {/* Progress bar */}
      <div className="relative z-10 flex gap-1 px-6 pb-4">
        {SLIDES.map((slide, idx) => (
          <button
            key={slide.id}
            className="relative h-1 flex-1 overflow-hidden rounded-full bg-slate-700"
            onClick={(e) => {
              e.stopPropagation()
              goTo(idx)
            }}
          >
            <div
              className={cn(
                "absolute inset-y-0 left-0 rounded-full transition-all",
                idx === currentSlide ? "bg-white" : idx < currentSlide ? "bg-slate-500" : "bg-transparent"
              )}
              style={{
                width: idx === currentSlide ? `${progress}%` : idx < currentSlide ? "100%" : "0%",
              }}
            />
          </button>
        ))}
      </div>

      {/* Paused indicator */}
      {isPaused && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-2xl bg-black/60 px-6 py-3 text-sm font-medium text-white/80">
            PAUSED -- Click or press Space to resume
          </div>
        </div>
      )}
    </div>
  )
}

export default function TVPage() {
  return (
    <AppFilterProvider>
      <TVPageContent />
    </AppFilterProvider>
  )
}
