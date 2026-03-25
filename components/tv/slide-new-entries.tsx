"use client"

import { LogIn } from "lucide-react"
import { AdBadge } from "@/components/shared/ad-badge"
import { AppLogo } from "@/components/shared/app-logo"
import { ShowThumbnail } from "@/components/shared/show-thumbnail"
import { useAppFilter } from "@/lib/app-filter-context"
import { getSourceVisual } from "@/lib/constants"
import type { HeroPlacement, Show } from "@/lib/types"

interface NewEntriesSlideProps {
  placements: HeroPlacement[]
  shows: Show[]
}

export function NewEntriesSlide({ placements, shows }: NewEntriesSlideProps) {
  const { appLogoMap } = useAppFilter()
  const entries = placements
    .filter((p) => p.status === "entered")
    .slice(0, 8)

  return (
    <div className="flex h-full flex-col px-12 py-8">
      <div className="mb-2 flex items-center gap-3">
        <LogIn className="h-8 w-8 text-amber-400" />
        <h2 className="text-4xl font-bold tracking-tight text-white">
          Fresh content hitting the raydar
        </h2>
      </div>
      <p className="mb-8 text-lg text-slate-400">
        Shows that just appeared on competitor home screens for the first time
      </p>

      <div className="grid flex-1 grid-cols-4 gap-4">
        {entries.map((entry) => {
          const show = shows.find((s) => s.id === entry.showId)
          if (!show) return null
          const config = getSourceVisual(entry.app, appLogoMap)

          return (
            <div
              key={`${entry.showId}-${entry.app}`}
              className="flex flex-col rounded-xl border border-amber-500/30 bg-amber-950/20 p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <ShowThumbnail
                  title={show.title}
                  color={show.thumbnailColor}
                  thumbnailUrl={show.thumbnailUrl}
                  adIntensity={show.advertisingIntensity}
                  size="md"
                />
                <AdBadge intensity={show.advertisingIntensity} size="lg" />
              </div>

              <p className="mb-2 text-base font-semibold leading-tight text-white">
                {show.title}
              </p>

              <div className="flex flex-wrap gap-1 mb-3">
                <span className="rounded bg-slate-700 px-1.5 py-0.5 text-xs text-slate-300">
                  {show.genre}
                </span>
                <span className="rounded bg-slate-700/50 px-1.5 py-0.5 text-xs text-slate-400">
                  {show.tone}
                </span>
                {show.hooks.slice(0, 1).map((h) => (
                  <span key={h} className="rounded bg-slate-700/50 px-1.5 py-0.5 text-xs text-slate-400">
                    {h.replace(/-/g, " ")}
                  </span>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <AppLogo appId={entry.app} size="sm" />
                  <span className="text-xs text-slate-400">{config.name}</span>
                </div>
                <span className="text-xs text-slate-500">{show.episodeCount} eps</span>
              </div>
            </div>
          )
        })}
      </div>

      <p className="mt-6 text-center text-base text-slate-500">
        {entries.length} new shows entered home screens -- watch for viewership data in the coming days.
      </p>
    </div>
  )
}
