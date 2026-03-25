"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { AppShell } from "@/components/app-shell"
import { AppLogo } from "@/components/shared/app-logo"
import { ShowThumbnail } from "@/components/shared/show-thumbnail"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { adaptContentLibrary } from "@/lib/api/adapters"
import { ApiClientError } from "@/lib/api/client"
import type { ContentLibraryItemDto } from "@/lib/api/contracts"
import { getContentLibrary } from "@/lib/api/endpoints"
import { useAppFilter } from "@/lib/app-filter-context"
import { getSourceVisual } from "@/lib/constants"
import {
  Eye,
  LayoutGrid,
  Layers,
  List,
  RefreshCw,
  Search,
  Shapes,
} from "lucide-react"

type SortOption = "viewership-desc" | "viewership-asc" | "title-asc" | "title-desc"
type ViewMode = "grid" | "compact"

interface ContentShowItem {
  id: string
  title: string
  source: string
  sourceId: string
  thumbnailUrl: string | null
  latestViews: number
}

function formatViewership(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return String(num)
}

async function fetchLibraryRows(selectedSources: string[]): Promise<ContentLibraryItemDto[]> {
  const query = {
    page: 1,
    limit: 500,
    sortBy: "latest_views",
    sortOrder: "desc",
  } as const

  if (selectedSources.length === 0) {
    return getContentLibrary(query)
  }

  if (selectedSources.length === 1) {
    return getContentLibrary({ ...query, source: selectedSources[0] })
  }

  const batches = await Promise.all(
    selectedSources.map((source) => getContentLibrary({ ...query, source })),
  )

  return batches.flat()
}

function ContentLibraryContent() {
  const { selectedSources, appSourceMap, isMappingLoaded } = useAppFilter()
  const [searchQuery, setSearchQuery] = useState("")
  const [sortBy, setSortBy] = useState<SortOption>("viewership-desc")
  const [viewMode, setViewMode] = useState<ViewMode>("grid")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [libraryRows, setLibraryRows] = useState<ContentLibraryItemDto[]>([])

  const selectedSourceSignature = useMemo(
    () => selectedSources.slice().sort().join("|"),
    [selectedSources],
  )

  const appSourceSignature = useMemo(
    () =>
      Object.entries(appSourceMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([source, mapped]) => `${source}:${mapped ?? ""}`)
        .join("|"),
    [appSourceMap],
  )

  useEffect(() => {
    if (!isMappingLoaded) return

    let mounted = true

    async function loadLibrary() {
      setLoading(true)
      setError(null)

      try {
        const rows = await fetchLibraryRows(selectedSources)
        if (!mounted) return

        const deduped = new Map<string, ContentLibraryItemDto>()
        for (const row of rows) {
          deduped.set(row.id, row)
        }

        setLibraryRows(Array.from(deduped.values()))
      } catch (err) {
        if (!mounted) return
        const message =
          err instanceof ApiClientError
            ? `${err.message}${err.requestId ? ` (req: ${err.requestId})` : ""}`
            : "Failed to load content library"
        setError(message)
        setLibraryRows([])
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadLibrary()

    return () => {
      mounted = false
    }
  }, [isMappingLoaded, selectedSourceSignature, appSourceSignature, reloadKey])

  const contentShows = useMemo<ContentShowItem[]>(() => {
    return adaptContentLibrary(libraryRows, appSourceMap).map((row) => ({
      id: row.id,
      title: row.show_name,
      source: row.source,
      sourceId: row.sourceId,
      thumbnailUrl: row.thumbnail_url ?? null,
      latestViews: row.latest_views ?? 0,
    }))
  }, [libraryRows, appSourceMap])

  const filteredShows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    let rows = [...contentShows]

    if (query) {
      rows = rows.filter((item) => {
        return item.title.toLowerCase().includes(query) || item.source.toLowerCase().includes(query)
      })
    }

    switch (sortBy) {
      case "viewership-desc":
        rows.sort((a, b) => b.latestViews - a.latestViews)
        break
      case "viewership-asc":
        rows.sort((a, b) => a.latestViews - b.latestViews)
        break
      case "title-asc":
        rows.sort((a, b) => a.title.localeCompare(b.title))
        break
      case "title-desc":
        rows.sort((a, b) => b.title.localeCompare(a.title))
        break
    }

    return rows
  }, [contentShows, searchQuery, sortBy])

  const totalViews = useMemo(
    () => filteredShows.reduce((sum, item) => sum + item.latestViews, 0),
    [filteredShows],
  )

  const sourceCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of filteredShows) {
      counts.set(item.sourceId, (counts.get(item.sourceId) ?? 0) + 1)
    }
    return counts
  }, [filteredShows])

  const topSourceId = useMemo(() => {
    let topEntry: [string, number] | null = null
    for (const entry of sourceCounts.entries()) {
      if (!topEntry || entry[1] > topEntry[1]) {
        topEntry = entry
      }
    }
    return topEntry?.[0] ?? "-"
  }, [sourceCounts])

  const retry = useCallback(() => {
    setReloadKey((value) => value + 1)
  }, [])

  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-border bg-background/95 backdrop-blur px-4 py-3 sticky top-0 z-10">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold">Content Library</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Live records from database (frontend mock feed disabled)
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">{filteredShows.length} shows</p>
              <p className="text-xs text-muted-foreground">Found across {sourceCounts.size} sources</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by show title or source..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
              <SelectTrigger className="w-52 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="viewership-desc">Viewership (High to Low)</SelectItem>
                <SelectItem value="viewership-asc">Viewership (Low to High)</SelectItem>
                <SelectItem value="title-asc">Title (A-Z)</SelectItem>
                <SelectItem value="title-desc">Title (Z-A)</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center gap-1 border border-border rounded-lg bg-card">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="h-8 px-2"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "compact" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("compact")}
                className="h-8 px-2"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>

            <Button variant="outline" size="sm" onClick={retry}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Reload
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-card border border-border rounded-lg p-3">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Layers className="h-3.5 w-3.5" />
              <span className="text-xs font-medium">Total Shows</span>
            </div>
            <p className="text-2xl font-bold tabular-nums">{filteredShows.length}</p>
          </div>

          <div className="bg-card border border-border rounded-lg p-3">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Eye className="h-3.5 w-3.5" />
              <span className="text-xs font-medium">Total Views</span>
            </div>
            <p className="text-2xl font-bold tabular-nums">{formatViewership(totalViews)}</p>
          </div>

          <div className="bg-card border border-border rounded-lg p-3">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Shapes className="h-3.5 w-3.5" />
              <span className="text-xs font-medium">Sources</span>
            </div>
            <p className="text-2xl font-bold tabular-nums">{sourceCounts.size}</p>
          </div>

          <div className="bg-card border border-border rounded-lg p-3">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <AppLogo appId={topSourceId} size="sm" />
              <span className="text-xs font-medium">Top Source</span>
            </div>
            <p className="text-lg font-bold">{getSourceVisual(topSourceId).name}</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, index) => (
              <div key={`loader-${index}`} className="h-64 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        ) : filteredShows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Search className="h-12 w-12 text-muted-foreground/50 mb-3" />
            <h3 className="text-lg font-medium">No records found</h3>
            <p className="text-sm text-muted-foreground mt-1">Try changing app selection or search query</p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {filteredShows.map((show) => (
              <div
                key={show.id}
                className="group rounded-lg overflow-hidden border border-border hover:border-foreground/40 transition-all"
              >
                <div className="aspect-[9/14] relative mb-2">
                  <ShowThumbnail
                    title={show.title}
                    thumbnailUrl={show.thumbnailUrl}
                    color={getSourceVisual(show.sourceId).color}
                    adIntensity="None"
                    size="md"
                    className="w-full h-full rounded-none"
                  />
                </div>
                <div className="px-2 pb-2">
                  <h3 className="text-xs font-medium truncate">{show.title}</h3>
                  <div className="flex items-center gap-1 mt-1">
                    <AppLogo appId={show.sourceId} size="sm" />
                    <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                      {show.source}
                    </Badge>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">{formatViewership(show.latestViews)} views</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredShows.map((show) => (
              <div
                key={show.id}
                className="w-full flex items-center gap-3 p-2 rounded-lg border border-border bg-card"
              >
                <ShowThumbnail
                  title={show.title}
                  thumbnailUrl={show.thumbnailUrl}
                  color={getSourceVisual(show.sourceId).color}
                  adIntensity="None"
                  size="sm"
                  className="w-12 h-16 rounded"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium truncate">{show.title}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <AppLogo appId={show.sourceId} size="sm" />
                    <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                      {show.source}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm font-semibold tabular-nums">{formatViewership(show.latestViews)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function ContentLibraryPage() {
  return (
    <AppShell>
      <ContentLibraryContent />
    </AppShell>
  )
}
