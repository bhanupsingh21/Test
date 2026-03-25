"use client"

import { useMemo, useState } from "react"
import { BarChart3, ArrowUp, ArrowDown } from "lucide-react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AppLogo } from "@/components/shared/app-logo"
import { ChangeBadge } from "@/components/shared/change-badge"
import { MLTags } from "@/components/shared/ml-tags"
import { Sparkline } from "@/components/shared/sparkline"
import { ViewershipDelta } from "@/components/shared/viewership-delta"
import { ShowThumbnail } from "@/components/shared/show-thumbnail"
import { getShowById } from "@/lib/mock-data"
import { getSourceVisual } from "@/lib/constants"
import type { RailPlacement, AppId } from "@/lib/types"
import { cn } from "@/lib/utils"

interface RailsTrackerProps {
  placements: RailPlacement[]
  onShowClick?: (showId: string) => void
}

type SortField = "position" | "move" | "views" | "since"
type SortDir = "asc" | "desc"

const statusScoreMap: Record<string, number> = {
  entered: 4,
  "moved-up": 3,
  "moved-down": 2,
  exited: 1,
  holding: 0,
}

export function RailsTracker({ placements, onShowClick }: RailsTrackerProps) {
  const [appFilter, setAppFilter] = useState<"all" | AppId>("all")
  const [sortField, setSortField] = useState<SortField>("move")
  const [sortDir, setSortDir] = useState<SortDir>("desc")
  const dedupeEnabled = true
  const appsWithData = Array.from(new Set(placements.map((placement) => placement.app))).sort()

  const filtered =
    appFilter === "all"
      ? placements
      : placements.filter((p) => p.app === appFilter)

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1
    switch (sortField) {
      case "position":
        return (a.position - b.position) * dir
      case "move": {
        return ((statusScoreMap[a.status] || 0) - (statusScoreMap[b.status] || 0)) * dir
      }
      case "views": {
        const showA = getShowById(a.showId)
        const showB = getShowById(b.showId)
        return (
          ((showA?.viewership?.current || 0) -
            (showB?.viewership?.current || 0)) *
          dir
        )
      }
      case "since":
        return (a.daysAtPosition - b.daysAtPosition) * dir
      default:
        return 0
    }
  })
  const legacyRows = sorted.slice(0, 40)

  const dedupedData = useMemo(() => {
    const grouped = new Map<
      string,
      {
        showId: string
        rows: RailPlacement[]
        positionMetric: number
        moveMetric: number
        viewsMetric: number
        sinceMetric: number
      }
    >()

    for (const placement of filtered) {
      const key = placement.showId
      const existing = grouped.get(key)
      if (!existing) {
        const show = getShowById(placement.showId)
        grouped.set(key, {
          showId: placement.showId,
          rows: [placement],
          positionMetric: placement.position,
          moveMetric: statusScoreMap[placement.status] || 0,
          viewsMetric: show?.viewership?.current || 0,
          sinceMetric: placement.daysAtPosition,
        })
        continue
      }

      existing.rows.push(placement)
      existing.positionMetric = Math.min(existing.positionMetric, placement.position)
      existing.moveMetric = Math.max(existing.moveMetric, statusScoreMap[placement.status] || 0)
      existing.sinceMetric = Math.max(existing.sinceMetric, placement.daysAtPosition)
    }

    const dir = sortDir === "asc" ? 1 : -1
    const groups = Array.from(grouped.values())
      .map((group) => ({
        ...group,
        rows: [...group.rows].sort(
          (a, b) => a.position - b.position || a.railName.localeCompare(b.railName),
        ),
      }))
      .sort((a, b) => {
        switch (sortField) {
          case "position":
            return (a.positionMetric - b.positionMetric) * dir
          case "move":
            return (a.moveMetric - b.moveMetric) * dir
          case "views":
            return (a.viewsMetric - b.viewsMetric) * dir
          case "since":
            return (a.sinceMetric - b.sinceMetric) * dir
          default:
            return 0
        }
      })

    const flattened = groups.flatMap((group) =>
      group.rows.map((placement) => ({
        groupKey: group.showId,
        placement,
      })),
    )

    const visible = flattened.slice(0, 40)
    const groupCounts = new Map<string, number>()
    for (const row of visible) {
      groupCounts.set(row.groupKey, (groupCounts.get(row.groupKey) || 0) + 1)
    }

    const renderedGroups = new Set<string>()
    const rows = visible.map((row) => {
      const isFirstInGroup = !renderedGroups.has(row.groupKey)
      if (isFirstInGroup) renderedGroups.add(row.groupKey)
      return {
        placement: row.placement,
        isFirstInGroup,
        groupSize: isFirstInGroup ? groupCounts.get(row.groupKey) || 1 : 0,
      }
    })

    return {
      rows,
      groupCount: groups.length,
    }
  }, [filtered, sortDir, sortField])

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDir("desc")
    }
  }

  function SortIndicator({ field }: { field: SortField }) {
    if (sortField !== field) return null
    return sortDir === "asc" ? (
      <ArrowUp className="inline h-3 w-3" />
    ) : (
      <ArrowDown className="inline h-3 w-3" />
    )
  }

  function renderPlacementRow(
    rp: RailPlacement,
    options: {
      renderShowCell: boolean
      rowSpan?: number
      index?: number
    },
  ) {
    const show = getShowById(rp.showId)
    if (!show) return null

    const isEven = (options.index ?? 0) % 2 === 0
    const isNegative = rp.status === "moved-down" || rp.status === "exited"

    return (
      <TableRow
        key={`${rp.showId}-${rp.railName}-${rp.app}`}
        className={cn(
          "cursor-pointer transition-colors hover:bg-accent",
          isNegative
            ? "bg-red-50/60"
            : isEven ? "bg-card" : "bg-muted/40"
        )}
        onClick={() => onShowClick?.(rp.showId)}
      >
        {options.renderShowCell && (
          <TableCell rowSpan={options.rowSpan}>
            <div className="flex items-center gap-2">
              <ShowThumbnail
                title={show.title}
                color={show.thumbnailColor}
                thumbnailUrl={show.thumbnailUrl}
                adIntensity={show.advertisingIntensity}
                size="xs"
              />
              <div className="flex flex-col">
                <span
                  className={cn(
                    "max-w-[160px] truncate text-xs font-medium text-foreground",
                    rp.status === "exited" && "line-through"
                  )}
                >
                  {show.title}
                </span>
                <AppLogo appId={rp.app} size="sm" />
              </div>
            </div>
          </TableCell>
        )}
        <TableCell>
          <span className="text-xs text-muted-foreground">{rp.railName}</span>
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-1 text-xs tabular-nums">
            <span className="font-semibold">#{rp.position}</span>
            {rp.previousPosition && rp.previousPosition !== rp.position && (
              <span className="text-muted-foreground">
                from #{rp.previousPosition}
              </span>
            )}
          </div>
        </TableCell>
        <TableCell>
          <ChangeBadge
            status={rp.status}
            delta={
              rp.previousPosition
                ? rp.previousPosition - rp.position
                : undefined
            }
            size="sm"
          />
        </TableCell>
        <TableCell>
          <MLTags
            genre={show.genre}
            hooks={show.hooks}
            compact
            maxHooks={1}
          />
        </TableCell>
        <TableCell>
          {show.viewership ? (
            <div className="flex items-center gap-1">
              <ViewershipDelta
                current={show.viewership.current}
                previousDay={show.viewership.previousDay}
                compact
              />
              <Sparkline
                data={show.viewership.trend}
                width={40}
                height={14}
              />
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">--</span>
          )}
        </TableCell>
        <TableCell>
          <span className="text-xs tabular-nums text-muted-foreground">
            {rp.daysAtPosition}d
          </span>
        </TableCell>
      </TableRow>
    )
  }

  return (
    <div className="px-4 py-4">
      <div className="mb-3 flex items-center gap-2">
        <BarChart3 className="h-4 w-4 text-blue-500" />
        <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
          Rail Movements -- The Trading Floor
        </h2>
      </div>

      {/* App filter tabs */}
      <Tabs
        value={appFilter}
        onValueChange={(v) => setAppFilter(v as "all" | AppId)}
        className="mb-3"
      >
        <TabsList className="h-8 gap-0 bg-muted p-0.5">
          <TabsTrigger value="all" className="h-7 text-xs">
            All Apps
          </TabsTrigger>
          {appsWithData.map((id) => (
            <TabsTrigger key={id} value={id} className="h-7 gap-1.5 text-xs" title={id}>
              <AppLogo appId={id} size="sm" className="pointer-events-none" />
              <span>{getSourceVisual(id).name}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Table */}
      <div className="overflow-x-auto rounded-[20px] border border-border bg-card shadow-[0_2px_14px_-3px_rgba(0,0,0,0.04)]">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="text-xs font-semibold">Show</TableHead>
              <TableHead className="text-xs font-semibold">Rail</TableHead>
              <TableHead
                className="cursor-pointer text-xs font-semibold"
                onClick={() => toggleSort("position")}
              >
                Pos <SortIndicator field="position" />
              </TableHead>
              <TableHead
                className="cursor-pointer text-xs font-semibold"
                onClick={() => toggleSort("move")}
              >
                Move <SortIndicator field="move" />
              </TableHead>
              <TableHead className="text-xs font-semibold">Tags</TableHead>
              <TableHead
                className="cursor-pointer text-xs font-semibold"
                onClick={() => toggleSort("views")}
              >
                Views <SortIndicator field="views" />
              </TableHead>
              <TableHead
                className="cursor-pointer text-xs font-semibold"
                onClick={() => toggleSort("since")}
              >
                Since <SortIndicator field="since" />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-sm font-medium text-muted-foreground bg-muted/30">
                  No data available for the selected app.
                </TableCell>
              </TableRow>
            ) : !dedupeEnabled ? (
              legacyRows.map((rp, i) =>
                renderPlacementRow(rp, {
                  renderShowCell: true,
                  index: i,
                }),
              )
            ) : (
              dedupedData.rows.map((row, i) =>
                renderPlacementRow(row.placement, {
                  renderShowCell: row.isFirstInGroup,
                  rowSpan: row.groupSize,
                  index: i,
                }),
              )
            )}
          </TableBody>
        </Table>
      </div>
      {!dedupeEnabled ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Showing {legacyRows.length} of {sorted.length} rail placements
        </p>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">
          Showing {dedupedData.rows.length} of {filtered.length} rail placements across {dedupedData.groupCount} shows
        </p>
      )}
    </div>
  )
}
