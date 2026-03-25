"use client"

import { Crown } from "lucide-react"
import { AdBadge } from "@/components/shared/ad-badge"
import { AppLogo } from "@/components/shared/app-logo"
import { ShowThumbnail } from "@/components/shared/show-thumbnail"
import { useAppFilter } from "@/lib/app-filter-context"
import { getSourceVisual } from "@/lib/constants"
import { formatNumber } from "@/lib/mock-data"
import type { HeroPlacement, Show } from "@/lib/types"

interface HeroMoversSlideProps {
  placements: HeroPlacement[]
  shows: Show[]
}

export function HeroMoversSlide({ placements, shows }: HeroMoversSlideProps) {
  const { appLogoMap } = useAppFilter()
  const movers = placements
    .filter((p) => p.status !== "holding")
    .slice(0, 8)

  return (
    <div className="flex h-full flex-col px-12 py-8">
      {/* Headline */}
      <div className="mb-2 flex items-center gap-3">
        <Crown className="h-8 w-8 text-amber-400" />
        <h2 className="text-4xl font-bold tracking-tight text-white">
          Which shows just hit the billboard?
        </h2>
      </div>
      <p className="mb-8 text-lg text-slate-400">
        Hero slot changes across all competitor apps in the last 24 hours
      </p>

      {/* Grid */}
      <div className="grid flex-1 grid-cols-4 gap-4">
        {movers.map((placement) => {
          const show = shows.find((s) => s.id === placement.showId)
          if (!show) return null
          const config = getSourceVisual(placement.app, appLogoMap)

          return (
            <div
              key={`${placement.showId}-${placement.app}`}
              className="flex flex-col rounded-xl border border-slate-700 bg-slate-800/80 p-4"
            >
              {/* Thumbnail + ad badge */}
              <div className="mb-3 flex items-start justify-between">
                <ShowThumbnail
                  title={show.title}
                  color={show.thumbnailColor}
                  thumbnailUrl={show.thumbnailUrl}
                  adIntensity={show.advertisingIntensity}
                  size="md"
                />
                <AdBadge intensity={show.advertisingIntensity} size="lg" />
              </div>

              <p className="mb-1 text-base font-semibold leading-tight text-white">
                {show.title}
              </p>

              <div className="mt-auto flex flex-col gap-2">
                {/* Status */}
                <div className="flex items-center gap-2">
                  <AppLogo appId={placement.app} size="sm" />
                  <span className="text-sm text-slate-300">{config.name}</span>
                  <span
                    className={`ml-auto text-sm font-bold ${
                      placement.status === "entered"
                        ? "text-amber-400"
                        : placement.status === "moved-up"
                          ? "text-emerald-400"
                          : placement.status === "moved-down"
                            ? "text-red-400"
                            : "text-slate-400"
                    }`}
                  >
                    {placement.status === "entered"
                      ? "NEW"
                      : placement.status === "exited"
                        ? "EXIT"
                        : placement.previousPosition
                          ? `${placement.previousPosition > placement.position ? "+" : ""}${placement.previousPosition - placement.position}`
                          : "HOLD"}
                  </span>
                </div>

                {/* Genre + Views */}
                <div className="flex items-center justify-between">
                  <span className="rounded bg-slate-700 px-1.5 py-0.5 text-xs text-slate-300">
                    {show.genre}
                  </span>
                  {show.viewership && (
                    <span className="text-xs tabular-nums text-slate-400">
                      {formatNumber(show.viewership.current)} views
                    </span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* So What */}
      <p className="mt-6 text-center text-base text-slate-500">
        Competition is aggressively cycling hero slots -- {movers.filter((m) => m.status === "entered").length} new entries
        and {movers.filter((m) => m.status === "moved-up").length} upward moves signal fresh content pushes.
      </p>
    </div>
  )
}
