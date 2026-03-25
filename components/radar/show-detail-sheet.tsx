"use client"

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { AppLogo } from "@/components/shared/app-logo"
import { AdBadge } from "@/components/shared/ad-badge"
import { MLTags } from "@/components/shared/ml-tags"
import { ChangeBadge } from "@/components/shared/change-badge"
import { Sparkline } from "@/components/shared/sparkline"
import { ViewershipDelta } from "@/components/shared/viewership-delta"
import { ShowThumbnail } from "@/components/shared/show-thumbnail"
import { getShowById, formatNumber } from "@/lib/mock-data"
import type { HeroPlacement, RailPlacement, ContentEvent } from "@/lib/types"
import {
  Crown,
  LayoutList,
  Film,
  Globe,
  Hash,
  Clock,
  TrendingUp,
} from "lucide-react"

interface ShowDetailSheetProps {
  showId: string | null
  heroPlacements: HeroPlacement[]
  railPlacements: RailPlacement[]
  events: ContentEvent[]
  onClose: () => void
}

export function ShowDetailSheet({
  showId,
  heroPlacements,
  railPlacements,
  events,
  onClose,
}: ShowDetailSheetProps) {
  const show = showId ? getShowById(showId) : null

  const heroP = showId
    ? heroPlacements.filter((h) => h.showId === showId)
    : []
  const railP = showId
    ? railPlacements.filter((r) => r.showId === showId)
    : []
  const showEvents = showId
    ? events.filter((e) => e.showId === showId).slice(0, 15)
    : []

  return (
    <Sheet open={!!show} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        {show && (
          <>
            <SheetHeader className="pb-0">
              {/* Top row: Thumbnail + metadata */}
              <div className="flex gap-3 mb-3">
                {/* Thumbnail on left */}
                <ShowThumbnail
                  title={show.title}
                  color={show.thumbnailColor}
                  thumbnailUrl={show.thumbnailUrl}
                  adIntensity={show.advertisingIntensity}
                  size="lg"
                />

                {/* Metadata on right */}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <AppLogo appId={show.app} size="md" />
                    <Badge variant="outline" className="border-gray-300 text-xs">
                      {show.category}
                    </Badge>
                  </div>

                  {/* Ad badge inline */}
                  <div className="mb-2 flex items-center gap-1.5">
                    <span className="text-xs text-gray-600 font-medium">
                      Advertising:
                    </span>
                    <AdBadge intensity={show.advertisingIntensity} />
                  </div>

                  {/* Episode count */}
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Hash className="h-3 w-3" />
                    <span>{show.episodeCount} episodes</span>
                  </div>
                </div>
              </div>

              <SheetTitle className="text-lg text-left">
                {show.title}
              </SheetTitle>
              <SheetDescription className="sr-only">
                Detailed view of {show.title}
              </SheetDescription>
            </SheetHeader>

            {/* ML Tags (full) */}
            <div className="px-4">
              <MLTags
                genre={show.genre}
                hooks={show.hooks}
                tone={show.tone}
                cliffhangerStyle={show.cliffhangerStyle}
                category={show.category}
                language={show.language}
                maxHooks={10}
              />
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-3 gap-3 px-4">
              <div className="flex flex-col items-center rounded-lg border border-border p-2">
                <Film className="mb-1 h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-sm font-bold tabular-nums">{show.episodeCount}</span>
                <span className="text-[10px] text-muted-foreground">Episodes</span>
              </div>
              <div className="flex flex-col items-center rounded-lg border border-border p-2">
                <Globe className="mb-1 h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-sm font-bold">{show.language}</span>
                <span className="text-[10px] text-muted-foreground">Language</span>
              </div>
              <div className="flex flex-col items-center rounded-lg border border-border p-2">
                <Hash className="mb-1 h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-sm font-bold">{show.hooks.length}</span>
                <span className="text-[10px] text-muted-foreground">Hooks</span>
              </div>
            </div>

            {/* Viewership */}
            {show.viewership && (
              <div className="px-4">
                <div className="flex items-center gap-2 rounded-lg border border-border p-3">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <div className="flex flex-1 flex-col gap-1">
                    <span className="text-xs text-muted-foreground">Viewership</span>
                    <ViewershipDelta
                      current={show.viewership.current}
                      previousDay={show.viewership.previousDay}
                    />
                  </div>
                  <Sparkline data={show.viewership.trend} width={80} height={28} />
                </div>
              </div>
            )}

            <Separator />

            {/* Hero Placements */}
            {heroP.length > 0 && (
              <div className="px-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Crown className="h-3.5 w-3.5 text-amber-500" />
                  Hero Placements
                </div>
                <div className="space-y-2">
                  {heroP.map((hp) => (
                    <div
                      key={`${hp.app}-${hp.position}`}
                      className="flex items-center gap-2 rounded-lg border border-border p-2"
                    >
                      <AppLogo appId={hp.app} size="sm" showName />
                      <span className="ml-auto text-xs font-semibold tabular-nums">
                        #{hp.position}
                      </span>
                      <ChangeBadge
                        status={hp.status}
                        delta={
                          hp.previousPosition
                            ? hp.previousPosition - hp.position
                            : undefined
                        }
                        size="sm"
                      />
                      <span className="flex items-center gap-0.5 text-[11px] text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {hp.daysInHero}d
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rail Placements */}
            {railP.length > 0 && (
              <div className="px-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <LayoutList className="h-3.5 w-3.5 text-blue-500" />
                  Rail Placements ({railP.length})
                </div>
                <div className="max-h-48 space-y-1.5 overflow-y-auto">
                  {railP.map((rp) => (
                    <div
                      key={`${rp.app}-${rp.railName}`}
                      className="flex items-center gap-2 rounded border border-border px-2 py-1.5"
                    >
                      <AppLogo appId={rp.app} size="sm" />
                      <span className="flex-1 truncate text-xs">{rp.railName}</span>
                      <span className="text-xs font-semibold tabular-nums">
                        #{rp.position}
                      </span>
                      <ChangeBadge status={rp.status} size="sm" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Separator />

            {/* Event History */}
            <div className="px-4 pb-6">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Recent Events
              </div>
              <div className="space-y-1">
                {showEvents.map((evt, index) => (
                  <div
                    key={`${evt.id}-${evt.timestamp}-${index}`}
                    className="rounded border border-border px-2 py-1.5"
                  >
                    <p className="text-xs text-foreground">{evt.detail}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                      {new Date(evt.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))}
                {showEvents.length === 0 && (
                  <p className="text-xs text-muted-foreground">No recent events.</p>
                )}
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
