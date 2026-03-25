"use client"

import { Crown, Timer } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { AppLogo } from "@/components/shared/app-logo"
import { AdBadge } from "@/components/shared/ad-badge"
import { ChangeBadge } from "@/components/shared/change-badge"
import { MLTags } from "@/components/shared/ml-tags"
import { Sparkline } from "@/components/shared/sparkline"
import { ViewershipDelta } from "@/components/shared/viewership-delta"
import { ShowThumbnail } from "@/components/shared/show-thumbnail"
import { getSourceVisual } from "@/lib/constants"
import { getShowById } from "@/lib/mock-data"
import type { HeroPlacement } from "@/lib/types"
import { cn } from "@/lib/utils"

interface HeroSpotlightProps {
  placements: HeroPlacement[]
  onShowClick?: (showId: string) => void
}

export function HeroSpotlight({ placements, onShowClick }: HeroSpotlightProps) {
  // Get unique app IDs from filtered placements
  const appsWithData = Array.from(new Set(placements.map((p) => p.app)))

  // If no placements, show empty state
  if (appsWithData.length === 0) {
    return (
      <div className="px-4 py-4">
        <div className="mb-3 flex items-center gap-2">
          <Crown className="h-4 w-4 text-amber-500" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
            Hero Units -- What{"'"}s on the Billboard
          </h2>
        </div>
        <div className="rounded-lg border border-dashed border-muted bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground">
          No hero units found for selected apps
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 py-4">
      <div className="mb-3 flex items-center gap-2">
        <Crown className="h-4 w-4 text-amber-500" />
        <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
          Hero Units -- What{"'"}s on the Billboard
        </h2>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {appsWithData.map((appId) => {
          const sourceVisual = getSourceVisual(appId)
          const appPlacements = placements
            .filter((p) => p.app === appId && p.status !== "exited")
            .sort((a, b) => a.position - b.position)

          const exitedPlacements = placements.filter(
            (p) => p.app === appId && p.status === "exited"
          )

          return (
            <div key={appId} className="flex min-w-[260px] shrink-0 flex-col gap-2 lg:min-w-[280px]">
              {/* App Header */}
              <div
                className="flex items-center gap-2 rounded-lg px-3 py-2 bg-[#f5f5f5]"
              >
                <AppLogo appId={appId} size="md" />
                <span className="text-xs font-semibold text-foreground">
                  {sourceVisual.name}
                </span>
              </div>

              {/* Hero cards */}
              {appPlacements.map((placement) => {
                const show = getShowById(placement.showId)
                if (!show) return null

                return (
                  <button
                    type="button"
                    key={placement.showId}
                    onClick={() => onShowClick?.(placement.showId)}
                    className="w-full text-left"
                  >
                    <Card
                      className={cn(
                        "gap-0 border py-0 shadow-none transition-shadow hover:shadow-md",
                        placement.status === "entered"
                          ? "border-amber-300 bg-amber-50/30"
                          : placement.status === "moved-up"
                            ? "border-emerald-300 bg-emerald-50/30"
                            : "border-border bg-card"
                      )}
                    >
                      <CardContent className="flex gap-3 p-3">
                        {/* Left: Thumbnail */}
                        <div className="shrink-0">
                          <ShowThumbnail
                            title={show.title}
                            color={show.thumbnailColor}
                            thumbnailUrl={show.thumbnailUrl}
                            adIntensity={show.advertisingIntensity}
                            size="md"
                          />
                        </div>

                        {/* Right: Content */}
                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                          {/* Position and status badges */}
                          <div className="flex items-center justify-between gap-1">
                            <span className="rounded-full bg-gray-900 px-2 py-1 text-[10px] font-bold text-white">
                              #{placement.position}
                            </span>
                            <ChangeBadge
                              status={placement.status}
                              delta={
                                placement.previousPosition
                                  ? placement.previousPosition - placement.position
                                  : undefined
                              }
                              size="sm"
                            />
                          </div>

                          {/* Title */}
                          <p className="text-sm font-semibold leading-tight text-foreground line-clamp-2">
                            {show.title}
                          </p>

                          {/* ML Tags */}
                          <MLTags
                            genre={show.genre}
                            hooks={show.hooks}
                            tone={show.tone}
                            category={show.category}
                            language={show.language}
                            compact
                            maxHooks={1}
                          />

                          {/* Stickiness + viewership */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                              <Timer className="h-3 w-3" />
                              {placement.daysInHero}d in hero
                            </div>
                            {/* Stickiness bar */}
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-amber-400"
                                style={{
                                  width: `${Math.min(100, (placement.daysInHero / 7) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>

                          {show.viewership && (
                            <div className="flex items-center justify-between">
                              <ViewershipDelta
                                current={show.viewership.current}
                                previousDay={show.viewership.previousDay}
                                compact
                              />
                              <Sparkline
                                data={show.viewership.trend}
                                width={48}
                                height={16}
                              />
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </button>
                )
              })}

              {/* Exited heroes (compact) */}
              {exitedPlacements.map((placement) => {
                const show = getShowById(placement.showId)
                if (!show) return null

                return (
                  <button
                    type="button"
                    key={placement.showId}
                    onClick={() => onShowClick?.(placement.showId)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center gap-2 rounded-lg border border-dashed border-muted bg-muted/30 px-3 py-2 opacity-60">
                      <ChangeBadge status="exited" size="sm" />
                      <span className="truncate text-xs text-muted-foreground line-through">
                        {show.title}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
