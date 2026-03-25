"use client"

import { AppLogo } from "@/components/shared/app-logo"
import { ChangeBadge } from "@/components/shared/change-badge"
import type { TickerItem } from "@/lib/types"
import { cn } from "@/lib/utils"

interface ContentTickerProps {
  items: TickerItem[]
}

export function ContentTicker({ items }: ContentTickerProps) {
  // Double the items for seamless infinite scroll
  const doubled = [...items, ...items]

  return (
    <div className="animate-ticker-bar relative w-full overflow-hidden border-b border-border">
      <div className="animate-ticker flex w-max items-center gap-6 px-4 py-2">
        {doubled.map((item, i) => (
          <TickerEntry key={`${item.showId}-${i}`} item={item} />
        ))}
      </div>
      {/* Fade edges */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-card to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-card to-transparent" />
    </div>
  )
}

function TickerEntry({ item }: { item: TickerItem }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <AppLogo appId={item.app} size="sm" />
      <span className="max-w-[160px] truncate text-xs font-medium text-foreground">
        {item.showTitle}
      </span>
      <ChangeBadge status={item.status} delta={item.positionDelta} size="sm" />
      {item.viewershipDelta !== undefined && (
        <span
          className={cn(
            "text-[11px] font-medium tabular-nums",
            item.viewershipDelta >= 0 ? "text-emerald-600" : "text-red-600"
          )}
        >
          {item.viewershipDelta >= 0 ? "+" : ""}
          {item.viewershipDelta}%
        </span>
      )}
      <span className="text-[10px] text-muted-foreground">{item.genre}</span>
      <span className="text-muted-foreground/30">|</span>
    </div>
  )
}
