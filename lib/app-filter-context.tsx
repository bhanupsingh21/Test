"use client"

import {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react"
import type { AppLogoMap, AppSourceMap } from "@/lib/api/adapters"
import type { AppId, CompareMode, TimeRange } from "@/lib/types"

const DASHBOARD_TIME_RANGE_STORAGE_KEY = "creative_os.dashboard.time_range"
const DASHBOARD_COMPARE_MODE_STORAGE_KEY = "creative_os.dashboard.compare_mode"

function isTimeRange(value: unknown): value is TimeRange {
  return value === "today" || value === "yesterday" || value === "7d" || value === "30d"
}

function isCompareMode(value: unknown): value is CompareMode {
  return value === "yesterday" || value === "lastWeek"
}

export function readStoredDashboardFilters(): {
  timeRange: TimeRange
  compareMode: CompareMode
} {
  if (typeof window === "undefined") {
    return {
      timeRange: "today",
      compareMode: "yesterday",
    }
  }

  const rawTimeRange = window.localStorage.getItem(DASHBOARD_TIME_RANGE_STORAGE_KEY)
  const rawCompareMode = window.localStorage.getItem(DASHBOARD_COMPARE_MODE_STORAGE_KEY)

  return {
    timeRange: isTimeRange(rawTimeRange) ? rawTimeRange : "today",
    compareMode: isCompareMode(rawCompareMode) ? rawCompareMode : "yesterday",
  }
}

interface AppFilterContextType {
  selectedSources: string[]
  setSelectedSources: Dispatch<SetStateAction<string[]>>
  availableSources: string[]
  setAvailableSources: Dispatch<SetStateAction<string[]>>
  selectedApps: AppId[]
  appSourceMap: AppSourceMap
  setAppSourceMap: (map: AppSourceMap) => void
  appLogoMap: AppLogoMap
  setAppLogoMap: (map: AppLogoMap) => void
  isMappingLoaded: boolean
  setIsMappingLoaded: (loaded: boolean) => void
  timeRange: TimeRange
  setTimeRange: Dispatch<SetStateAction<TimeRange>>
  compareMode: CompareMode
  setCompareMode: Dispatch<SetStateAction<CompareMode>>
}

const AppFilterContext = createContext<AppFilterContextType | undefined>(undefined)

export function AppFilterProvider({ children }: { children: ReactNode }) {
  const [selectedSources, setSelectedSources] = useState<string[]>([])
  const [availableSources, setAvailableSources] = useState<string[]>([])
  const [appSourceMap, setAppSourceMap] = useState<AppSourceMap>({})
  const [appLogoMap, setAppLogoMap] = useState<AppLogoMap>({})
  const [isMappingLoaded, setIsMappingLoaded] = useState(false)
  const [timeRange, setTimeRange] = useState<TimeRange>(() => readStoredDashboardFilters().timeRange)
  const [compareMode, setCompareMode] = useState<CompareMode>(() => readStoredDashboardFilters().compareMode)
  const selectedApps = useMemo<AppId[]>(() => {
    if (selectedSources.length === 0) {
      return []
    }

    const deduped = new Set<AppId>()
    for (const source of selectedSources) {
      const mappedSource = appSourceMap[source] ?? source
      const normalized = mappedSource.trim()
      if (normalized) {
        deduped.add(normalized)
      }
    }

    return Array.from(deduped)
  }, [selectedSources, appSourceMap])

  useEffect(() => {
    if (typeof window === "undefined") return
    window.localStorage.setItem(DASHBOARD_TIME_RANGE_STORAGE_KEY, timeRange)
  }, [timeRange])

  useEffect(() => {
    if (typeof window === "undefined") return
    window.localStorage.setItem(DASHBOARD_COMPARE_MODE_STORAGE_KEY, compareMode)
  }, [compareMode])

  return (
    <AppFilterContext.Provider
      value={{
        selectedSources,
        setSelectedSources,
        availableSources,
        setAvailableSources,
        selectedApps,
        appSourceMap,
        setAppSourceMap,
        appLogoMap,
        setAppLogoMap,
        isMappingLoaded,
        setIsMappingLoaded,
        timeRange,
        setTimeRange,
        compareMode,
        setCompareMode,
      }}
    >
      {children}
    </AppFilterContext.Provider>
  )
}

export function useAppFilter() {
  const context = useContext(AppFilterContext)
  if (!context) {
    throw new Error("useAppFilter must be used within AppFilterProvider")
  }
  return context
}
