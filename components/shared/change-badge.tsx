import { ArrowUp, ArrowDown, Plus, X, Minus } from "lucide-react"
import { STATUS_CONFIG } from "@/lib/constants"
import type { PlacementStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

interface ChangeBadgeProps {
  status: PlacementStatus
  delta?: number
  className?: string
  size?: "sm" | "md"
}

const ICONS = {
  up: ArrowUp,
  down: ArrowDown,
  plus: Plus,
  x: X,
  minus: Minus,
}

export function ChangeBadge({ status, delta, className, size = "md" }: ChangeBadgeProps) {
  const config = STATUS_CONFIG[status]
  const Icon = ICONS[config.icon]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border font-semibold tabular-nums",
        config.bg,
        config.color,
        config.border,
        size === "sm" ? "px-1 py-0.5 text-[10px]" : "px-1.5 py-0.5 text-xs",
        className
      )}
    >
      <Icon className={size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3"} />
      {delta !== undefined && Math.abs(delta) > 0 ? (
        <span>{Math.abs(delta)}</span>
      ) : (
        <span>{config.label}</span>
      )}
    </span>
  )
}
