"use client"

import type { ComponentType } from "react"
import { ArrowDown, ArrowUp, Info, LogIn, LogOut, TrendingUp, ArrowUpDown } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { AppLogo } from "@/components/shared/app-logo"
import { Sparkline } from "@/components/shared/sparkline"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { SignalSummary as SignalSummaryType } from "@/lib/types"
import { cn } from "@/lib/utils"

interface SignalSummaryProps {
  data: SignalSummaryType
}

function formatDelta(n: number): string {
  const abs = Math.abs(n)
  const sign = n >= 0 ? "+" : "-"
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}K`
  return `${sign}${abs}`
}

export function SignalSummary({ data }: SignalSummaryProps) {
  return (
    <div className="grid grid-cols-2 gap-3 px-4 py-4 lg:grid-cols-4">
      <StatCard
        label="Total Moves"
        description="Shows how many titles changed position across the tracked charts in the current update."
        value={data.totalMoves}
        change={data.totalMovesChange}
        icon={ArrowUpDown}
        trend="positive-up"
        sparklineData={data.sparklines.moves}
      />
      <StatCard
        label="New Entries"
        description="Counts titles that entered the tracked charts today after not being present in the previous snapshot."
        value={data.newEntries}
        change={data.newEntriesChange}
        icon={LogIn}
        trend="positive-up"
        sparklineData={data.sparklines.entries}
      />
      <StatCard
        label="Exits Today"
        description="Counts titles that dropped out of the tracked charts in the latest update."
        value={data.exits}
        change={data.exitsChange}
        icon={LogOut}
        trend="negative-up"
        sparklineData={data.sparklines.exits}
      />
      <TopGainerCard
        showTitle={data.topGainer.showTitle}
        app={data.topGainer.app}
        delta={data.topGainer.delta}
        description="Highlights the title with the biggest positive chart movement in the current update."
      />
    </div>
  )
}

function StatCard({
  label,
  description,
  value,
  change,
  icon: Icon,
  trend,
  sparklineData,
}: {
  label: string
  description: string
  value: number
  change: number
  icon: ComponentType<{ className?: string }>
  trend?: "positive-up" | "negative-up"
  sparklineData?: number[]
}) {
  const direction = change === 0 ? "flat" : change > 0 ? "up" : "down"
  const tone =
    direction === "flat"
      ? "neutral"
      : trend === "negative-up"
        ? direction === "up"
          ? "negative"
          : "positive"
        : direction === "up"
          ? "positive"
          : "negative"

  const toneClass =
    tone === "positive"
      ? "text-emerald-600"
      : tone === "negative"
        ? "text-red-600"
        : "text-muted-foreground"

  const sparkColor =
    tone === "positive" ? "green" : tone === "negative" ? "red" : "blue"

  return (
    <Card className="gap-0 border border-border bg-card py-0 shadow-[0_2px_14px_-3px_rgba(0,0,0,0.04)]">
      <CardContent className="flex items-center gap-3 p-5">
        {/* Left: text content */}
        <div className="flex flex-1 flex-col gap-3 min-w-0">
          {/* Icon + Label */}
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground">
              <Icon className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium text-muted-foreground truncate">{label}</span>
            <InfoTooltip description={description} />
          </div>

          {/* Value */}
          <span className="text-3xl font-bold tabular-nums text-foreground">
            {value.toLocaleString()}
          </span>

          {/* Trend row */}
          <div className="flex items-center gap-1.5 text-xs">
            {direction === "up" ? (
              <ArrowUp className={cn("h-3 w-3", toneClass)} />
            ) : direction === "down" ? (
              <ArrowDown className={cn("h-3 w-3", toneClass)} />
            ) : null}
            <span className={cn("font-medium tabular-nums", toneClass)}>
              {Math.abs(change)}%
            </span>
            <span className={cn("font-medium tabular-nums", toneClass)}>
              {formatDelta(change)}
            </span>
            <span className="text-muted-foreground">this week</span>
          </div>
        </div>

        {/* Right: sparkline */}
        {value > 0 && sparklineData && sparklineData.length >= 2 && (
          <Sparkline
            data={sparklineData}
            width={80}
            height={56}
            color={sparkColor}
            filled
            showDots
          />
        )}
      </CardContent>
    </Card>
  )
}

function TopGainerCard({
  showTitle,
  app,
  delta,
  description,
}: {
  showTitle: string
  app: string
  delta: string
  description: string
}) {
  return (
    <Card className="gap-0 border border-emerald-200 bg-emerald-50/50 py-0 shadow-[0_2px_14px_-3px_rgba(0,0,0,0.04)]">
      <CardContent className="flex flex-col gap-3 p-5">
        {/* Icon + Label */}
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-200 text-emerald-600">
            <TrendingUp className="h-4 w-4" />
          </div>
          <span className="text-sm font-medium text-muted-foreground">Top Gainer</span>
          <InfoTooltip description={description} />
        </div>

        {/* Show title */}
        <p className="truncate text-xl font-bold text-foreground">{showTitle}</p>

        {/* App + delta */}
        <div className="flex items-center gap-2">
          <AppLogo appId={app} size="sm" showName />
          <span className="ml-auto text-lg font-bold tabular-nums text-emerald-600">{delta}</span>
        </div>
      </CardContent>
    </Card>
  )
}

function InfoTooltip({ description }: { description: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={description}
          className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={8} className="max-w-56">
        {description}
      </TooltipContent>
    </Tooltip>
  )
}
