import { ArrowUp, ArrowDown } from "lucide-react"
import { formatNumber } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

interface ViewershipDeltaProps {
  current: number
  previousDay: number
  compact?: boolean
  className?: string
}

export function ViewershipDelta({
  current,
  previousDay,
  compact = false,
  className,
}: ViewershipDeltaProps) {
  const delta = current - previousDay
  const pct = previousDay > 0 ? ((delta / previousDay) * 100).toFixed(1) : "0"
  const isUp = delta >= 0

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 tabular-nums",
        compact ? "text-xs" : "text-sm",
        className
      )}
    >
      <span className="font-medium text-foreground">{formatNumber(current)}</span>
      <span
        className={cn(
          "inline-flex items-center gap-0.5 font-medium",
          isUp ? "text-emerald-600" : "text-red-600"
        )}
      >
        {isUp ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
        {pct}%
      </span>
    </span>
  )
}
