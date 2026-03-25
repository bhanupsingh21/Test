"use client"

import { useEffect, useState } from "react"
import { getSourceVisual } from "@/lib/constants"
import { useAppFilter } from "@/lib/app-filter-context"
import type { AppId } from "@/lib/types"
import { cn } from "@/lib/utils"

interface AppLogoProps {
  appId: AppId
  size?: "sm" | "md" | "lg"
  showName?: boolean
  className?: string
}

const sizeClasses = {
  sm: "h-5 w-5 text-[10px]",
  md: "h-6 w-6 text-xs",
  lg: "h-8 w-8 text-sm",
}

const imgSizeClasses = {
  sm: "h-5 w-5",
  md: "h-6 w-6",
  lg: "h-8 w-8",
}

export function AppLogo({ appId, size = "md", showName = false, className }: AppLogoProps) {
  const { appLogoMap } = useAppFilter()
  const config = getSourceVisual(appId, appLogoMap)
  const [hasImageError, setHasImageError] = useState(false)

  useEffect(() => {
    setHasImageError(false)
  }, [appId, appLogoMap, config.logoUrl])

  const shouldRenderImage = !!config.logoUrl && !hasImageError

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {shouldRenderImage ? (
        <img
          src={config.logoUrl ?? undefined}
          alt={config.name}
          className={cn("shrink-0 rounded-md object-cover", imgSizeClasses[size])}
          onError={() => setHasImageError(true)}
        />
      ) : (
        <div
          className={cn(
            "flex shrink-0 items-center justify-center rounded-md font-bold text-white",
            sizeClasses[size]
          )}
          style={{ backgroundColor: config.color }}
        >
          {config.shortName}
        </div>
      )}
      {showName && (
        <span className="text-xs font-medium text-foreground">{config.name}</span>
      )}
    </div>
  )
}
