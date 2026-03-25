"use client"

import { TrendingUp } from "lucide-react"
import { AdBadge } from "@/components/shared/ad-badge"
import { AppLogo } from "@/components/shared/app-logo"
import { ShowThumbnail } from "@/components/shared/show-thumbnail"
import { getSourceVisual } from "@/lib/constants"
import { formatNumber } from "@/lib/mock-data"
import type { RailPlacement, Show } from "@/lib/types"

interface TopGainersSlideProps {
  placements: RailPlacement[]
  shows: Show[]
}

export function TopGainersSlide({ placements, shows }: TopGainersSlideProps) {
  const gainers = placements
    .filter((p) => p.status === "moved-up" && p.previousPosition)
    .map((p) => ({
      ...p,
      delta: (p.previousPosition || 0) - p.position,
    }))
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 10)

  return (
    <div className="flex h-full flex-col px-12 py-8">
      <div className="mb-2 flex items-center gap-3">
        <TrendingUp className="h-8 w-8 text-emerald-400" />
        <h2 className="text-4xl font-bold tracking-tight text-white">
          {"What's climbing the fastest?"}
        </h2>
      </div>
      <p className="mb-8 text-lg text-slate-400">
        Shows with the biggest upward position moves in rails
      </p>

      {/* Leaderboard */}
      <div className="flex flex-1 flex-col gap-2">
        {gainers.map((gainer, idx) => {
          const show = shows.find((s) => s.id === gainer.showId)
          if (!show) return null
          const config = getSourceVisual(gainer.app)

          return (
            <div
              key={`${gainer.showId}-${gainer.railName}`}
              className="flex items-center gap-4 rounded-xl border border-slate-700/50 bg-slate-800/60 px-5 py-3"
            >
              {/* Rank */}
              <span className="w-8 text-2xl font-bold tabular-nums text-slate-600">
                {idx + 1}
              </span>

              {/* Thumbnail + ad badge */}
              <div className="relative">
                <ShowThumbnail
                  title={show.title}
                  color={show.thumbnailColor}
                  thumbnailUrl={show.thumbnailUrl}
                  adIntensity={show.advertisingIntensity}
                  size="sm"
                />
                <div className="absolute -bottom-1 -right-1">
                  <AdBadge intensity={show.advertisingIntensity} size="sm" />
                </div>
              </div>

              {/* Info */}
              <div className="flex flex-1 flex-col">
                <span className="text-base font-semibold text-white">{show.title}</span>
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <AppLogo appId={gainer.app} size="sm" />
                  <span style={{ color: config.color }}>{config.name}</span>
                  <span>{">"}</span>
                  <span>{gainer.railName}</span>
                </div>
              </div>

              {/* Tags */}
              <span className="rounded bg-slate-700 px-2 py-0.5 text-xs text-slate-300">
                {show.genre}
              </span>
              {show.hooks.slice(0, 1).map((h) => (
                <span key={h} className="rounded bg-slate-700/50 px-2 py-0.5 text-xs text-slate-400">
                  {h.replace(/-/g, " ")}
                </span>
              ))}

              {/* Delta */}
              <span className="text-2xl font-bold tabular-nums text-emerald-400">
                +{gainer.delta}
              </span>

              {/* Views */}
              {show.viewership && (
                <span className="w-20 text-right text-sm tabular-nums text-slate-500">
                  {formatNumber(show.viewership.current)}
                </span>
              )}
            </div>
          )
        })}
      </div>

      <p className="mt-6 text-center text-base text-slate-500">
        {gainers[0] && shows.find(s => s.id === gainers[0].showId)
          ? `"${shows.find(s => s.id === gainers[0].showId)?.title}" leads with a +${gainers[0].delta} position jump -- ${shows.find(s => s.id === gainers[0].showId)?.genre} content is getting pushed hard.`
          : "Rail positions are shifting across the board."}
      </p>
    </div>
  )
}
