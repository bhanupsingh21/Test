import { cn } from "@/lib/utils"
import type { AdvertisingIntensity } from "@/lib/types"

interface AdBadgeProps {
  intensity: AdvertisingIntensity
  size?: "sm" | "md" | "lg"
  showLabel?: boolean
}

const intensityConfig: Record<
  AdvertisingIntensity,
  { color: string; label: string }
> = {
  Aggressive: { color: "bg-red-500", label: "Aggressive" },
  Mid: { color: "bg-amber-500", label: "Mid" },
  Low: { color: "bg-blue-500", label: "Low" },
  None: { color: "bg-gray-400", label: "None" },
}

export function AdBadge({
  intensity,
  size = "md",
  showLabel = false,
}: AdBadgeProps) {
  const config = intensityConfig[intensity]

  const sizeClass = {
    sm: "w-2 h-2",
    md: "w-3 h-3",
    lg: "w-4 h-4",
  }[size]

  return (
    <div className="flex items-center gap-1.5" title={`Advertising: ${intensity}`}>
      <div
        className={cn("rounded-full transition-all", sizeClass, config.color)}
      />
      {showLabel && (
        <span className="text-xs font-medium text-gray-600">{intensity}</span>
      )}
    </div>
  )
}
