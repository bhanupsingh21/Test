"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { AppShell } from "@/components/app-shell"
import { AppLogo } from "@/components/shared/app-logo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ApiClientError } from "@/lib/api/client"
import type {
  TrendAppGenreMatrixRow,
  TrendAppSpecializationRow,
  TrendGenreDistributionItem,
  TrendGenreMomentumItem,
  TrendGenreTimeseriesPoint,
  TrendHookAnalysisItem,
  TrendInsightItem,
} from "@/lib/api/contracts"
import {
  getTrendsAppGenreMatrix,
  getTrendsAppSpecialization,
  getTrendsGenreDistribution,
  getTrendsGenreMomentum,
  getTrendsGenreTimeseries,
  getTrendsHookAnalysis,
  getTrendsInsights,
} from "@/lib/api/endpoints"
import { useAppFilter } from "@/lib/app-filter-context"
import { getSourceVisual } from "@/lib/constants"
import type { Genre } from "@/lib/types"
import { cn } from "@/lib/utils"
import {
  Activity,
  AlertCircle,
  BarChart3,
  Flame,
  Layers,
  Lightbulb,
  LineChart,
  Minus,
  PieChart,
  RefreshCw,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart as RechartsPieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

const GENRES: Genre[] = [
  "Romance",
  "Revenge",
  "Thriller",
  "Comedy",
  "Fantasy",
  "Drama",
  "Horror",
  "Action",
  "Mystery",
  "Family",
]

const CHART_COLORS: Record<Genre, string> = {
  Romance: "#ec4899",
  Revenge: "#ef4444",
  Thriller: "#64748b",
  Comedy: "#eab308",
  Fantasy: "#a855f7",
  Drama: "#3b82f6",
  Horror: "#374151",
  Action: "#f97316",
  Mystery: "#6366f1",
  Family: "#22c55e",
}

type TrendsRange = "7d" | "14d" | "30d"

function toNumber(value: number | string | undefined): number {
  if (typeof value === "number") return value
  if (typeof value === "string") {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function formatViewership(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(0)}K`
  return String(Math.round(num))
}

function GenrePerformanceCard({
  data,
  type,
}: {
  data: TrendGenreMomentumItem | null
  type: "hot" | "cooling" | "stable"
}) {
  const iconColors = {
    hot: "text-amber-500",
    cooling: "text-blue-500",
    stable: "text-emerald-500",
  }

  const bgColors = {
    hot: "bg-amber-50 border-amber-200",
    cooling: "bg-blue-50 border-blue-200",
    stable: "bg-emerald-50 border-emerald-200",
  }

  const labels = {
    hot: "Trending Up",
    cooling: "Cooling Down",
    stable: "Holding Steady",
  }

  if (!data) {
    return (
      <Card className={cn("border", bgColors[type])}>
        <CardContent className="p-5 text-sm text-muted-foreground">No data</CardContent>
      </Card>
    )
  }

  return (
    <Card className={cn("border", bgColors[type])}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {type === "hot" && <Flame className={cn("h-4 w-4", iconColors[type])} />}
            {type === "cooling" && <TrendingDown className={cn("h-4 w-4", iconColors[type])} />}
            {type === "stable" && <Minus className={cn("h-4 w-4", iconColors[type])} />}
            <CardTitle className="text-sm font-medium text-muted-foreground">{labels[type]}</CardTitle>
          </div>
          <Badge variant="outline" className="text-xs font-bold">
            {data.genre}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-3xl font-bold tabular-nums">{data.change > 0 ? "+" : ""}{data.change.toFixed(1)}%</p>
            <p className="text-xs text-muted-foreground mt-1">
              {data.showCount} shows | {formatViewership(data.avgViewership)} avg views
            </p>
          </div>
          {data.topShow && (
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Top Show</p>
              <p className="text-xs font-medium truncate max-w-28">{data.topShow.title}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function MultiGenreTrendChart({
  data,
  selectedGenres,
}: {
  data: TrendGenreTimeseriesPoint[]
  selectedGenres: Genre[]
}) {
  if (data.length === 0) {
    return <div className="h-full flex items-center justify-center text-sm text-muted-foreground">No timeseries data</div>
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
        <YAxis
          tick={{ fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value: number) => formatViewership(value)}
        />
        <Tooltip formatter={(value: number | string) => formatViewership(toNumber(value))} />
        {selectedGenres.map((genre) => (
          <Area
            key={genre}
            type="monotone"
            dataKey={genre}
            stroke={CHART_COLORS[genre]}
            fill={CHART_COLORS[genre]}
            fillOpacity={0.12}
            strokeWidth={2}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}

function HookAnalysis({ rows }: { rows: TrendHookAnalysisItem[] }) {
  const topRows = rows.slice(0, 5)
  const maxAvg = topRows[0]?.avgViewership ?? 1

  if (topRows.length === 0) {
    return <p className="text-sm text-muted-foreground">No hook data</p>
  }

  return (
    <div className="space-y-3">
      {topRows.map((item, index) => (
        <div key={item.hook} className="flex items-center gap-3">
          <span
            className={cn(
              "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
              index === 0 && "bg-amber-100 text-amber-700",
              index === 1 && "bg-slate-100 text-slate-700",
              index === 2 && "bg-orange-100 text-orange-700",
              index > 2 && "bg-muted text-muted-foreground",
            )}
          >
            {index + 1}
          </span>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium capitalize">{item.hook.replace(/-/g, " ")}</span>
              <span className="text-sm font-bold tabular-nums">{formatViewership(item.avgViewership)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-sky-600 rounded-full transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, (item.avgViewership / maxAvg) * 100))}%` }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground shrink-0">{item.count} shows</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function AppSpecializationRadar({
  rows,
  selectedApps,
}: {
  rows: TrendAppSpecializationRow[]
  selectedApps: string[]
}) {
  const radarApps = useMemo(() => {
    if (selectedApps.length > 0) {
      return selectedApps.slice(0, 4)
    }

    const discovered = new Set<string>()
    for (const row of rows) {
      for (const key of Object.keys(row)) {
        if (key === "genre") continue
        discovered.add(key)
      }
    }

    return Array.from(discovered).slice(0, 4)
  }, [rows, selectedApps])

  const radarData = useMemo(() => {
    return rows
      .filter((row) => typeof row.genre === "string")
      .map((row) => {
        const point: Record<string, string | number> = {
          genre: String(row.genre),
        }

        for (const app of radarApps) {
          point[app] = toNumber(row[app] as number | string | undefined)
        }

        return point
      })
  }, [rows, radarApps])

  if (radarData.length === 0 || radarApps.length === 0) {
    return <div className="h-full flex items-center justify-center text-sm text-muted-foreground">No specialization data</div>
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={radarData}>
        <PolarGrid className="stroke-muted" />
        <PolarAngleAxis dataKey="genre" tick={{ fontSize: 10 }} className="text-muted-foreground" />
        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} tickFormatter={(v) => `${v}%`} />
        {radarApps.map((app) => {
          const color = getSourceVisual(app).color
          return (
            <Radar
              key={app}
              name={getSourceVisual(app).name}
              dataKey={app}
              stroke={color}
              fill={color}
              fillOpacity={0.15}
              strokeWidth={2}
            />
          )
        })}
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </RadarChart>
    </ResponsiveContainer>
  )
}

function InsightsPanel({ rows }: { rows: TrendInsightItem[] }) {
  const iconColors = {
    positive: "text-emerald-500 bg-emerald-50",
    warning: "text-amber-500 bg-amber-50",
    info: "text-blue-500 bg-blue-50",
  }

  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">No insights available</p>
  }

  return (
    <div className="space-y-3">
      {rows.slice(0, 3).map((insight, idx) => (
        <div key={`${insight.type}-${insight.title}-${idx}`} className="flex items-start gap-3 p-3 rounded-lg border border-border bg-card">
          <div className={cn("p-2 rounded-lg shrink-0", iconColors[insight.type as keyof typeof iconColors] ?? iconColors.info)}>
            <Lightbulb className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-medium">{insight.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{insight.description}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

function GenreTrendsContent() {
  const { selectedApps } = useAppFilter()
  const [selectedGenres, setSelectedGenres] = useState<Genre[]>(["Romance", "Thriller", "Drama"])
  const [timeRange, setTimeRange] = useState<TrendsRange>("14d")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [genreDistribution, setGenreDistribution] = useState<TrendGenreDistributionItem[]>([])
  const [genreMomentum, setGenreMomentum] = useState<TrendGenreMomentumItem[]>([])
  const [genreTimeseries, setGenreTimeseries] = useState<TrendGenreTimeseriesPoint[]>([])
  const [hookAnalysis, setHookAnalysis] = useState<TrendHookAnalysisItem[]>([])
  const [appGenreMatrix, setAppGenreMatrix] = useState<TrendAppGenreMatrixRow[]>([])
  const [appSpecialization, setAppSpecialization] = useState<TrendAppSpecializationRow[]>([])
  const [insights, setInsights] = useState<TrendInsightItem[]>([])

  const selectedAppsSignature = useMemo(() => selectedApps.slice().sort().join(","), [selectedApps])
  const selectedGenresSignature = useMemo(() => selectedGenres.slice().sort().join(","), [selectedGenres])

  useEffect(() => {
    let mounted = true

    async function loadTrends() {
      setLoading(true)
      setError(null)

      const appsParam = selectedApps.length > 0 ? selectedApps.join(",") : undefined
      const baseQuery = {
        ...(appsParam ? { apps: appsParam } : {}),
        range: timeRange,
      }

      const timeseriesQuery = {
        ...baseQuery,
        genres: selectedGenres.join(","),
      }

      const requests = [
        getTrendsGenreDistribution(baseQuery),
        getTrendsGenreMomentum(baseQuery),
        getTrendsGenreTimeseries(timeseriesQuery),
        getTrendsHookAnalysis(baseQuery),
        getTrendsAppGenreMatrix(baseQuery),
        getTrendsAppSpecialization(baseQuery),
        getTrendsInsights(baseQuery),
      ] as const

      const results = await Promise.allSettled(requests)
      if (!mounted) return

      const failures: string[] = []
      const toErrorMessage = (error: unknown, fallback: string) => {
        if (error instanceof ApiClientError) {
          return `${fallback}: ${error.message}${error.requestId ? ` (req: ${error.requestId})` : ""}`
        }
        return fallback
      }

      if (results[0].status === "fulfilled") {
        setGenreDistribution(results[0].value)
      } else {
        setGenreDistribution([])
        failures.push(toErrorMessage(results[0].reason, "Genre distribution request failed"))
      }

      if (results[1].status === "fulfilled") {
        setGenreMomentum(results[1].value)
      } else {
        setGenreMomentum([])
        failures.push(toErrorMessage(results[1].reason, "Genre momentum request failed"))
      }

      if (results[2].status === "fulfilled") {
        setGenreTimeseries(results[2].value)
      } else {
        setGenreTimeseries([])
        failures.push(toErrorMessage(results[2].reason, "Genre timeseries request failed"))
      }

      if (results[3].status === "fulfilled") {
        setHookAnalysis(results[3].value)
      } else {
        setHookAnalysis([])
        failures.push(toErrorMessage(results[3].reason, "Hook analysis request failed"))
      }

      if (results[4].status === "fulfilled") {
        setAppGenreMatrix(results[4].value)
      } else {
        setAppGenreMatrix([])
        failures.push(toErrorMessage(results[4].reason, "App genre matrix request failed"))
      }

      if (results[5].status === "fulfilled") {
        setAppSpecialization(results[5].value)
      } else {
        setAppSpecialization([])
        failures.push(toErrorMessage(results[5].reason, "App specialization request failed"))
      }

      if (results[6].status === "fulfilled") {
        setInsights(results[6].value)
      } else {
        setInsights([])
        failures.push(toErrorMessage(results[6].reason, "Insights request failed"))
      }

      if (failures.length > 0) {
        setError(failures.join(" | "))
      } else {
        setError(null)
      }

      if (mounted) setLoading(false)
    }

    void loadTrends()

    return () => {
      mounted = false
    }
  }, [selectedAppsSignature, selectedGenresSignature, timeRange, reloadKey])

  const topGainer = genreMomentum[0] ?? null
  const topLoser = genreMomentum.length > 0 ? genreMomentum[genreMomentum.length - 1] : null
  const stableGenre =
    genreMomentum.find((item) => Math.abs(item.change) < 3) ??
    (genreMomentum.length > 0 ? genreMomentum[Math.floor(genreMomentum.length / 2)] : null)

  const toggleGenre = useCallback((genre: Genre) => {
    setSelectedGenres((current) => {
      if (current.includes(genre)) {
        if (current.length === 1) return current
        return current.filter((item) => item !== genre)
      }

      return [...current, genre]
    })
  }, [])

  const retry = useCallback(() => {
    setReloadKey((value) => value + 1)
  }, [])

  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-border bg-background/95 backdrop-blur px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Genre Trends & Insights
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Live trends from database (mock trend generation disabled)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Tabs value={timeRange} onValueChange={(value) => setTimeRange(value as TrendsRange)}>
              <TabsList className="h-8">
                <TabsTrigger value="7d" className="text-xs h-7">7 Days</TabsTrigger>
                <TabsTrigger value="14d" className="text-xs h-7">14 Days</TabsTrigger>
                <TabsTrigger value="30d" className="text-xs h-7">30 Days</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button variant="outline" size="sm" onClick={retry}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Reload
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
          )}

          {loading ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="h-36 rounded-lg bg-muted animate-pulse" />
                <div className="h-36 rounded-lg bg-muted animate-pulse" />
                <div className="h-36 rounded-lg bg-muted animate-pulse" />
              </div>
              <div className="h-72 rounded-lg bg-muted animate-pulse" />
              <div className="h-72 rounded-lg bg-muted animate-pulse" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <GenrePerformanceCard data={topGainer} type="hot" />
                <GenrePerformanceCard data={topLoser} type="cooling" />
                <GenrePerformanceCard data={stableGenre} type="stable" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Card className="lg:col-span-1">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <PieChart className="h-4 w-4 text-primary" />
                      Genre Distribution
                    </CardTitle>
                    <CardDescription className="text-xs">Content breakdown by genre</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-56">
                      {genreDistribution.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={genreDistribution}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={45}
                              outerRadius={75}
                              paddingAngle={2}
                            >
                              {genreDistribution.map((entry) => (
                                <Cell key={entry.name} fill={CHART_COLORS[entry.name as Genre] ?? "#94a3b8"} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-sm text-muted-foreground">No distribution data</div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {genreDistribution.slice(0, 6).map((item) => (
                        <div key={item.name} className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: CHART_COLORS[item.name as Genre] ?? "#94a3b8" }}
                          />
                          <span className="text-xs text-muted-foreground truncate">{item.name}</span>
                          <span className="text-xs font-medium ml-auto tabular-nums">{item.percentage}%</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-primary" />
                      Genre Momentum
                    </CardTitle>
                    <CardDescription className="text-xs">Performance change vs previous period</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="rounded-lg border overflow-hidden">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b bg-muted/50">
                            <th className="text-left px-3 py-2 font-medium text-muted-foreground">Genre</th>
                            <th className="text-right px-3 py-2 font-medium text-muted-foreground">Shows</th>
                            <th className="text-right px-3 py-2 font-medium text-muted-foreground">Avg Views</th>
                            <th className="text-right px-3 py-2 font-medium text-muted-foreground">Change</th>
                          </tr>
                        </thead>
                        <tbody>
                          {genreMomentum.map((item) => (
                            <tr key={item.genre} className="border-b last:border-b-0 hover:bg-accent/50 transition-colors">
                              <td className="px-3 py-2.5">
                                <Badge variant="outline" className="text-xs font-medium">{item.genre}</Badge>
                              </td>
                              <td className="px-3 py-2.5 text-right tabular-nums">{item.showCount}</td>
                              <td className="px-3 py-2.5 text-right tabular-nums font-medium">{formatViewership(item.avgViewership)}</td>
                              <td className="px-3 py-2.5 text-right">
                                <span
                                  className={cn(
                                    "flex items-center justify-end gap-0.5 tabular-nums font-semibold",
                                    item.change > 0 ? "text-emerald-600" : item.change < 0 ? "text-red-500" : "text-muted-foreground",
                                  )}
                                >
                                  {item.change > 0 ? <TrendingUp className="h-3.5 w-3.5" /> : item.change < 0 ? <TrendingDown className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                                  {item.change > 0 ? "+" : ""}{item.change.toFixed(1)}%
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <LineChart className="h-4 w-4 text-primary" />
                    Genre Trends Over Time
                  </CardTitle>
                  <CardDescription className="text-xs">Select genres to compare viewership trends</CardDescription>
                  <ScrollArea className="w-full mt-2">
                    <div className="flex items-center gap-2 pb-2">
                      {GENRES.map((genre) => (
                        <button
                          key={genre}
                          onClick={() => toggleGenre(genre)}
                          className={cn(
                            "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all border",
                            selectedGenres.includes(genre)
                              ? "border-transparent text-white"
                              : "border-border bg-card text-muted-foreground hover:bg-muted",
                          )}
                          style={selectedGenres.includes(genre) ? { backgroundColor: CHART_COLORS[genre] } : {}}
                        >
                          {genre}
                        </button>
                      ))}
                    </div>
                    <ScrollBar orientation="horizontal" />
                  </ScrollArea>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <MultiGenreTrendChart data={genreTimeseries} selectedGenres={selectedGenres} />
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-amber-500" />
                      Top Performing Hooks
                    </CardTitle>
                    <CardDescription className="text-xs">By average viewership per show</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <HookAnalysis rows={hookAnalysis} />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Target className="h-4 w-4 text-primary" />
                      App Genre Focus
                    </CardTitle>
                    <CardDescription className="text-xs">Content specialization by platform</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-56">
                      <AppSpecializationRadar rows={appSpecialization} selectedApps={selectedApps} />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-amber-500" />
                      Key Insights
                    </CardTitle>
                    <CardDescription className="text-xs">Derived from live trend endpoints</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <InsightsPanel rows={insights} />
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary" />
                    App-Genre Matrix
                  </CardTitle>
                  <CardDescription className="text-xs">Content distribution across platforms and genres</CardDescription>
                </CardHeader>
                <CardContent>
                  {appGenreMatrix.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No matrix data</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left px-3 py-2 font-medium text-muted-foreground">Platform</th>
                            {GENRES.map((genre) => (
                              <th key={genre} className="text-center px-2 py-2 font-medium text-muted-foreground">
                                <span className="text-[10px] uppercase tracking-wider">{genre.slice(0, 4)}</span>
                              </th>
                            ))}
                            <th className="text-right px-3 py-2 font-medium text-muted-foreground">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {appGenreMatrix.map((row, index) => {
                            const app = String(row.app ?? `app-${index}`)
                            const maxVal = Math.max(...GENRES.map((genre) => toNumber(row[genre] as number | string | undefined)))

                            return (
                              <tr key={app} className="border-b last:border-b-0 hover:bg-accent/50">
                                <td className="px-3 py-2">
                                  <div className="flex items-center gap-2">
                                    <AppLogo appId={app} size="sm" />
                                    <span className="font-medium">{getSourceVisual(app).name}</span>
                                  </div>
                                </td>

                                {GENRES.map((genre) => {
                                  const val = toNumber(row[genre] as number | string | undefined)
                                  const intensity = maxVal > 0 ? val / maxVal : 0

                                  return (
                                    <td key={genre} className="text-center px-2 py-2">
                                      <div
                                        className={cn(
                                          "w-8 h-8 rounded-md flex items-center justify-center text-xs font-medium mx-auto transition-all",
                                          val > 0 ? "text-foreground" : "text-muted-foreground",
                                        )}
                                        style={{
                                          backgroundColor:
                                            val > 0
                                              ? `${CHART_COLORS[genre]}${Math.round(intensity * 40 + 15).toString(16).padStart(2, "0")}`
                                              : "transparent",
                                        }}
                                      >
                                        {val || "-"}
                                      </div>
                                    </td>
                                  )
                                })}

                                <td className="text-right px-3 py-2 font-semibold tabular-nums">
                                  {toNumber(row.total as number | string | undefined)}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {!loading && !error && genreDistribution.length === 0 && genreMomentum.length === 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              No trend rows returned for current app selection.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function TrendsPage() {
  return (
    <AppShell>
      <GenreTrendsContent />
    </AppShell>
  )
}
