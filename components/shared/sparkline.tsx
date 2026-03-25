"use client"

import { useId } from "react"
import { cn } from "@/lib/utils"

interface SparklineProps {
  data: number[]
  width?: number
  height?: number
  className?: string
  color?: "auto" | "green" | "red" | "blue" | "indigo"
  filled?: boolean
  showDots?: boolean
}

export function Sparkline({
  data,
  width = 64,
  height = 20,
  className,
  color = "auto",
  filled = false,
}: SparklineProps) {
  const uid = useId()
  if (!data || data.length < 2) return null

  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const padding = 5

  const coords = data.map((val, i) => ({
    x: padding + (i / (data.length - 1)) * (width - padding * 2),
    y: height - padding - ((val - min) / range) * (height - padding * 2),
  }))

  const points = coords.map((c) => `${c.x},${c.y}`).join(" ")
  const last = coords[coords.length - 1]

  const trend = data[data.length - 1] - data[0]
  const strokeColor =
    color === "auto"
      ? trend >= 0
        ? "#16A34A"
        : "#DC2626"
      : color === "green"
        ? "#16A34A"
        : color === "red"
          ? "#DC2626"
          : color === "indigo"
            ? "#6366F1"
            : "#3B82F6"

  const fillId = `spark-fill-${uid.replace(/:/g, "")}`

  const areaPoints = [
    `${coords[0].x},${height - padding + 2}`,
    ...coords.map((c) => `${c.x},${c.y}`),
    `${last.x},${height - padding + 2}`,
  ].join(" ")

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>

      {filled && (
        <polygon points={areaPoints} fill={`url(#${fillId})`} />
      )}

      <polyline
        points={points}
        fill="none"
        stroke={strokeColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Endpoint dot only */}
      <circle cx={last.x} cy={last.y} r={3.5} fill={strokeColor} />
      <circle cx={last.x} cy={last.y} r={2} fill="white" />
    </svg>
  )
}
