"use client"

import { Fragment, useRef, useState } from "react"
import {
  Activity,
  Crown,
  LayoutList,
  Eye,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AppLogo } from "@/components/shared/app-logo"
import { AdBadge } from "@/components/shared/ad-badge"
import { ChangeBadge } from "@/components/shared/change-badge"
import type { ContentEvent, ContentEventType } from "@/lib/types"
import { cn } from "@/lib/utils"

interface ContentFeedProps {
  events: ContentEvent[]
  onShowClick?: (showId: string) => void
}

type FeedFilter = "all" | "hero" | "rail" | "viewership"

function getFilterForEvent(eventType: ContentEventType): FeedFilter {
  if (eventType.startsWith("hero-")) return "hero"
  if (eventType.startsWith("rail-")) return "rail"
  return "viewership"
}

function getEventIcon(eventType: ContentEventType) {
  if (eventType.startsWith("hero-")) return Crown
  if (eventType.startsWith("rail-")) return LayoutList
  return Eye
}

function formatTimestamp(ts: string): string {
  const date = new Date(ts)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffHrs = Math.floor(diffMs / 3600000)

  if (diffHrs < 1) return `${Math.floor(diffMs / 60000)}m ago`
  if (diffHrs < 24) return `${diffHrs}h ago`
  return `${Math.floor(diffHrs / 24)}d ago`
}

function getStatusFromEventType(eventType: ContentEventType) {
  if (eventType.includes("entered") || eventType.includes("added")) return "entered" as const
  if (eventType.includes("exited") || eventType.includes("removed")) return "exited" as const
  if (eventType.includes("moved-up")) return "moved-up" as const
  if (eventType.includes("moved-down") || eventType.includes("reordered")) return "moved-down" as const
  if (eventType.includes("spike")) return "moved-up" as const
  if (eventType.includes("drop")) return "moved-down" as const
  return "holding" as const
}

export function ContentFeed({ events, onShowClick }: ContentFeedProps) {
  const [filter, setFilter] = useState<FeedFilter>("all")
  const [showCount, setShowCount] = useState(30)
  const [batchStart, setBatchStart] = useState<number | null>(null)
  const batchDividerRef = useRef<HTMLDivElement>(null)

  const filtered =
    filter === "all"
      ? events
      : events.filter((e) => getFilterForEvent(e.eventType) === filter)

  const displayed = filtered.slice(0, showCount)

  const handleLoadMore = () => {
    const prev = showCount
    setBatchStart(prev)
    setShowCount((c) => c + 30)
    // Scroll to the divider after render
    requestAnimationFrame(() => {
      batchDividerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    })
  }

  return (
    <div className="px-4 py-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-violet-500" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
            Content Feed -- Live Signals
          </h2>
        </div>
        <Tabs value={filter} onValueChange={(v) => setFilter(v as FeedFilter)}>
          <TabsList className="h-8 gap-0 bg-muted p-0.5">
            {(["all", "hero", "rail", "viewership"] as FeedFilter[]).map((f) => (
              <TabsTrigger key={f} value={f} className="h-7 text-xs capitalize">
                {f}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="space-y-0 rounded-[20px] border border-border bg-card shadow-[0_2px_14px_-3px_rgba(0,0,0,0.04)] overflow-hidden">
        {displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 text-center">
            <div className="mb-1 text-muted-foreground">
              <Activity className="h-8 w-8 opacity-20" />
            </div>
            <p className="text-sm font-medium text-foreground">No events found</p>
            <p className="text-xs text-muted-foreground">Try selecting a different filter.</p>
          </div>
        ) : displayed.map((event, index) => {
          const Icon = getEventIcon(event.eventType)
          const status = getStatusFromEventType(event.eventType)
          const eventKey = `${event.id}-${event.showId}-${event.timestamp}-${event.eventType}-${index}`
          const isFirstNewBatch = batchStart !== null && index === batchStart

          return (
            <Fragment key={eventKey}>
              {isFirstNewBatch && (
                <div
                  key={`divider-${batchStart}`}
                  ref={batchDividerRef}
                  className="flex items-center gap-2 border-b border-border bg-muted/40 px-5 py-1.5"
                >
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    ↓ {Math.min(30, filtered.length - batchStart)} more loaded
                  </span>
                </div>
              )}
              <button
                type="button"
                key={eventKey}
                onClick={() => onShowClick?.(event.showId)}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-4 border-b border-border px-5 py-3.5 text-left transition-colors last:border-b-0 hover:bg-accent"
                )}
              >
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground font-mono w-14">
                  {formatTimestamp(event.timestamp)}
                </span>
                <AppLogo appId={event.app} size="md" />
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <ChangeBadge status={status} size="sm" />
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                  {event.detail}
                </span>
              </button>
            </Fragment>
          )
        })}
      </div>

      {filtered.length > showCount && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full text-xs text-muted-foreground"
          onClick={handleLoadMore}
        >
          Load more ({filtered.length - showCount} remaining)
        </Button>
      )}
    </div>
  )
}
