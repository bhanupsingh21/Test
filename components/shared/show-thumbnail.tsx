"use client"

import { useEffect, useMemo, useState } from "react"

import type { AdvertisingIntensity } from "@/lib/types"

interface ShowThumbnailProps {
  title: string
  color: string
  thumbnailUrl?: string | null
  adIntensity: AdvertisingIntensity
  size?: "xs" | "sm" | "md" | "lg"
  className?: string
}

const sizeConfig = {
  xs: { className: "w-12 aspect-[2/3]" },
  sm: { className: "w-16 aspect-[2/3]" },
  md: { className: "w-20 aspect-[2/3]" },
  lg: { className: "w-28 aspect-[2/3]" },
} as const

export function ShowThumbnail({
  title,
  color,
  thumbnailUrl,
  adIntensity,
  size = "md",
  className = "",
}: ShowThumbnailProps) {
  const [hasImageError, setHasImageError] = useState(false)

  const normalizedThumbnailUrl = useMemo(() => {
    if (!thumbnailUrl) return null
    const trimmed = thumbnailUrl.trim()
    if (!trimmed) return null
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null
      return parsed.toString()
    } catch {
      return null
    }
  }, [thumbnailUrl])

  useEffect(() => {
    setHasImageError(false)
  }, [normalizedThumbnailUrl])

  return (
    <div
      className={`relative rounded-[8px] shadow-sm border border-gray-200 flex-shrink-0 overflow-hidden ${sizeConfig[size].className} ${className}`}
      style={{ backgroundColor: color }}
      title={title}
    >
      {normalizedThumbnailUrl && !hasImageError ? (
        <img
          src={normalizedThumbnailUrl}
          alt={title}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setHasImageError(true)}
        />
      ) : null}

      {/* Ad intensity dot - top-right corner */}
      {adIntensity !== "None" && (
        <div className="absolute top-1 right-1 z-10">
          <div
            className={`${
              size === "xs" ? "w-1.5 h-1.5" : "w-2 h-2"
            } rounded-full ${
              {
                Aggressive: "bg-red-500",
                Mid: "bg-amber-500",
                Low: "bg-blue-500",
                None: "bg-gray-400",
              }[adIntensity]
            }`}
          />
        </div>
      )}
    </div>
  )
}
