"use client"

import { BarChart3 } from "lucide-react"
import { AppLogo } from "@/components/shared/app-logo"
import { getSourceVisual } from "@/lib/constants"
import type { Show, RailPlacement, HeroPlacement, Genre } from "@/lib/types"
import type { TvGenrePulseDto } from "@/lib/api/contracts"

interface GenrePulseSlideProps {
  shows: Show[]
  railPlacements: RailPlacement[]
  heroPlacements: HeroPlacement[]
  genrePulseData?: TvGenrePulseDto[]
}

const GENRE_COLORS_TV: Record<string, string> = {
  Romance: "#EC4899",
  Revenge: "#EF4444",
  Thriller: "#64748B",
  Comedy: "#EAB308",
  Fantasy: "#A855F7",
  Drama: "#3B82F6",
  Horror: "#1F2937",
  Action: "#F97316",
  Mystery: "#6366F1",
  Family: "#22C55E",
}

export function GenrePulseSlide({
  shows,
  railPlacements,
  heroPlacements,
  genrePulseData,
}: GenrePulseSlideProps) {
  if (genrePulseData && genrePulseData.length > 0) {
    const allGenres = Array.from(
      new Set(genrePulseData.flatMap((row) => Object.keys(row.genres)))
    ).sort()

    return (
      <div className="flex h-full flex-col px-12 py-8">
        <div className="mb-2 flex items-center gap-3">
          <BarChart3 className="h-8 w-8 text-violet-400" />
          <h2 className="text-4xl font-bold tracking-tight text-white">
            What genres are the competition betting on?
          </h2>
        </div>
        <p className="mb-8 text-lg text-slate-400">
          Genre distribution returned by backend pulse endpoint
        </p>

        <div className="flex flex-1 flex-col gap-3 overflow-x-auto">
          <div className="flex items-center gap-2">
            <div className="w-28" />
            {genrePulseData.map((row) => (
              <div key={row.source} className="flex flex-1 items-center justify-center rounded-lg bg-slate-800 py-2">
                <span className="px-2 text-sm font-medium text-slate-200">{row.source}</span>
              </div>
            ))}
          </div>

          {allGenres.map((genre) => {
            const maxVal = Math.max(...genrePulseData.map((row) => row.genres[genre] || 0), 1)
            return (
              <div key={genre} className="flex items-center gap-2">
                <div className="flex w-28 items-center gap-1.5">
                  <div
                    className="h-3 w-3 rounded-sm"
                    style={{ backgroundColor: GENRE_COLORS_TV[genre] || "#6B7280" }}
                  />
                  <span className="text-sm font-medium text-slate-300">{genre}</span>
                </div>

                {genrePulseData.map((row) => {
                  const val = row.genres[genre] || 0
                  const pct = (val / maxVal) * 100
                  return (
                    <div key={`${row.source}-${genre}`} className="flex flex-1 items-center gap-2 px-1">
                      <div className="h-6 flex-1 overflow-hidden rounded bg-slate-800">
                        <div
                          className="flex h-full items-center justify-end rounded pr-1.5 transition-all"
                          style={{
                            width: `${Math.max(pct, 6)}%`,
                            backgroundColor: `${GENRE_COLORS_TV[genre] || "#6B7280"}CC`,
                          }}
                        >
                          {val > 0 && (
                            <span className="text-[10px] font-bold tabular-nums text-white">{val}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>

        <p className="mt-6 text-center text-base text-slate-500">
          Backend pulse is active. Unavailable genres are shown as zero.
        </p>
      </div>
    )
  }

  // Count genres per app from placements
  const appIds = Array.from(
    new Set([...heroPlacements.map((item) => item.app), ...railPlacements.map((item) => item.app)])
  ).sort()
  const genreByApp: Record<string, Record<string, number>> = {}

  for (const appId of appIds) {
    genreByApp[appId] = {}

    // Count from hero placements
    for (const hp of heroPlacements.filter((h) => h.app === appId && h.status !== "exited")) {
      const show = shows.find((s) => s.id === hp.showId)
      if (show) {
        genreByApp[appId][show.genre] = (genreByApp[appId][show.genre] || 0) + 2 // hero weight 2x
      }
    }

    // Count from rail placements
    for (const rp of railPlacements.filter((r) => r.app === appId && r.status !== "exited")) {
      const show = shows.find((s) => s.id === rp.showId)
      if (show) {
        genreByApp[appId][show.genre] = (genreByApp[appId][show.genre] || 0) + 1
      }
    }
  }

  // Get all genres present
  const allGenres = Array.from(
    new Set(Object.values(genreByApp).flatMap((g) => Object.keys(g)))
  ).sort() as Genre[]

  // Find dominant genre per app
  const dominantGenre: Record<string, string> = {}
  for (const appId of appIds) {
    const genres = genreByApp[appId]
    let maxGenre = ""
    let maxCount = 0
    for (const [genre, count] of Object.entries(genres)) {
      if (count > maxCount) {
        maxCount = count
        maxGenre = genre
      }
    }
    dominantGenre[appId] = maxGenre
  }

  return (
    <div className="flex h-full flex-col px-12 py-8">
      <div className="mb-2 flex items-center gap-3">
        <BarChart3 className="h-8 w-8 text-violet-400" />
        <h2 className="text-4xl font-bold tracking-tight text-white">
          What genres are the competition betting on?
        </h2>
      </div>
      <p className="mb-8 text-lg text-slate-400">
        Genre distribution across all competitor home screens (hero = 2x weight)
      </p>

      {/* Genre matrix */}
      <div className="flex flex-1 flex-col gap-3">
        {/* Header row */}
        <div className="flex items-center gap-2">
          <div className="w-24" />
          {appIds.map((appId) => {
            const sourceVisual = getSourceVisual(appId)
            return (
            <div
              key={appId}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2"
              style={{ backgroundColor: sourceVisual.bgColor }}
            >
              <AppLogo appId={appId} size="sm" />
              <span className="text-sm font-medium" style={{ color: sourceVisual.color }}>
                {sourceVisual.name}
              </span>
            </div>
          )})}
        </div>

        {/* Genre rows */}
        {allGenres.map((genre) => {
          const maxVal = Math.max(
            ...appIds.map((appId) => genreByApp[appId][genre] || 0),
            1
          )

          return (
            <div key={genre} className="flex items-center gap-2">
              <div className="flex w-24 items-center gap-1.5">
                <div
                  className="h-3 w-3 rounded-sm"
                  style={{ backgroundColor: GENRE_COLORS_TV[genre] || "#6B7280" }}
                />
                <span className="text-sm font-medium text-slate-300">{genre}</span>
              </div>
              {appIds.map((appId) => {
                const val = genreByApp[appId][genre] || 0
                const pct = (val / maxVal) * 100
                const isDominant = dominantGenre[appId] === genre

                return (
                  <div key={appId} className="flex flex-1 items-center gap-2 px-1">
                    <div className="h-6 flex-1 overflow-hidden rounded bg-slate-800">
                      <div
                        className="flex h-full items-center justify-end rounded pr-1.5 transition-all"
                        style={{
                          width: `${Math.max(pct, 8)}%`,
                          backgroundColor: isDominant
                            ? GENRE_COLORS_TV[genre] || "#6B7280"
                            : `${GENRE_COLORS_TV[genre] || "#6B7280"}60`,
                        }}
                      >
                        {val > 0 && (
                          <span className="text-[10px] font-bold tabular-nums text-white">
                            {val}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      <p className="mt-6 text-center text-base text-slate-500">
        {(() => {
          const genreCounts: Record<string, number> = {}
          for (const appId of appIds) {
            const dom = dominantGenre[appId]
            if (dom) genreCounts[dom] = (genreCounts[dom] || 0) + 1
          }
          const topGenre = Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0]
          return topGenre
            ? `${topGenre[0]} dominates across ${topGenre[1]} of ${appIds.length} apps -- the market is placing its bets.`
            : "Genre distribution is evenly split across competitors."
        })()}
      </p>
    </div>
  )
}
