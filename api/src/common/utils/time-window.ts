export type RelativeTimeRange = 'today' | 'yesterday' | '7d' | '30d'
export type RelativeCompareMode = 'yesterday' | 'lastWeek'

export type DateKeyWindow = {
  startKey: string
  endKey: string
}

type QueryFilterValue = string | number | boolean | undefined

const RELATIVE_TIME_RANGES = new Set<RelativeTimeRange>(['today', 'yesterday', '7d', '30d'])
const RELATIVE_COMPARE_MODES = new Set<RelativeCompareMode>(['yesterday', 'lastWeek'])

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function toLocalDateKey(value: Date): string {
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
}

function dateKeyToUtcDate(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00.000Z`)
}

function shiftDateKey(dateKey: string, days: number): string {
  const shifted = dateKeyToUtcDate(dateKey)
  shifted.setUTCDate(shifted.getUTCDate() + days)
  return shifted.toISOString().slice(0, 10)
}

function normalizeDateKey(input?: string): string | null {
  if (!input) return null
  const parsed = new Date(input)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toISOString().slice(0, 10)
}

export function getDateKey(value: Date): string {
  return value.toISOString().slice(0, 10)
}

export function isRelativeTimeRange(value: unknown): value is RelativeTimeRange {
  return typeof value === 'string' && RELATIVE_TIME_RANGES.has(value as RelativeTimeRange)
}

export function isRelativeCompareMode(value: unknown): value is RelativeCompareMode {
  return typeof value === 'string' && RELATIVE_COMPARE_MODES.has(value as RelativeCompareMode)
}

export function resolveRelativeDateWindow(timeRange: RelativeTimeRange, now = new Date()): DateKeyWindow {
  const todayKey = toLocalDateKey(now)

  if (timeRange === 'today') {
    return {
      startKey: todayKey,
      endKey: todayKey,
    }
  }

  if (timeRange === 'yesterday') {
    const yesterdayKey = shiftDateKey(todayKey, -1)
    return {
      startKey: yesterdayKey,
      endKey: yesterdayKey,
    }
  }

  const days = timeRange === '7d' ? 7 : 30

  return {
    startKey: shiftDateKey(todayKey, -(days - 1)),
    endKey: todayKey,
  }
}

export function resolveComparisonWindow(
  currentWindow: DateKeyWindow,
  compareMode: RelativeCompareMode,
): DateKeyWindow {
  const previousEndKey = shiftDateKey(currentWindow.startKey, -1)

  if (compareMode === 'yesterday') {
    return {
      startKey: previousEndKey,
      endKey: previousEndKey,
    }
  }

  return {
    startKey: shiftDateKey(previousEndKey, -6),
    endKey: previousEndKey,
  }
}

export function mergeDateWindows(...windows: Array<DateKeyWindow | null | undefined>): DateKeyWindow | null {
  const validWindows = windows.filter((window): window is DateKeyWindow => Boolean(window))
  if (validWindows.length === 0) return null

  return validWindows.reduce((merged, current) => ({
    startKey: merged.startKey < current.startKey ? merged.startKey : current.startKey,
    endKey: merged.endKey > current.endKey ? merged.endKey : current.endKey,
  }))
}

export function windowToDateFilter(window: DateKeyWindow | null | undefined):
  | {
      dateFrom: Date
      dateTo: Date
    }
  | undefined {
  if (!window) return undefined

  return {
    dateFrom: dateKeyToUtcDate(window.startKey),
    dateTo: dateKeyToUtcDate(window.endKey),
  }
}

export function isDateWithinWindow(value: Date, window: DateKeyWindow | null | undefined): boolean {
  if (!window) return true

  const dateKey = getDateKey(value)
  return dateKey >= window.startKey && dateKey <= window.endKey
}

function resolveExplicitDateWindow(dateFrom?: string, dateTo?: string): DateKeyWindow | null {
  const startKey = normalizeDateKey(dateFrom)
  const endKey = normalizeDateKey(dateTo)

  if (!startKey && !endKey) {
    return null
  }

  if (startKey && endKey) {
    return startKey <= endKey
      ? { startKey, endKey }
      : { startKey: endKey, endKey: startKey }
  }

  const singleKey = startKey ?? endKey
  if (!singleKey) return null

  return {
    startKey: singleKey,
    endKey: singleKey,
  }
}

export function resolveQueryDateWindows(
  filters: Record<string, QueryFilterValue>,
  now = new Date(),
): {
  currentWindow: DateKeyWindow | null
  comparisonWindow: DateKeyWindow | null
  fetchWindow: DateKeyWindow | null
  timeRange?: RelativeTimeRange
  compareMode?: RelativeCompareMode
} {
  const timeRange = isRelativeTimeRange(filters.timeRange) ? filters.timeRange : undefined
  const currentWindow = timeRange
    ? resolveRelativeDateWindow(timeRange, now)
    : resolveExplicitDateWindow(
        typeof filters.dateFrom === 'string' ? filters.dateFrom : undefined,
        typeof filters.dateTo === 'string' ? filters.dateTo : undefined,
      )

  if (!currentWindow) {
    return {
      currentWindow: null,
      comparisonWindow: null,
      fetchWindow: null,
    }
  }

  const compareMode = isRelativeCompareMode(filters.compareMode) ? filters.compareMode : 'yesterday'
  const comparisonWindow = resolveComparisonWindow(currentWindow, compareMode)

  return {
    currentWindow,
    comparisonWindow,
    fetchWindow: mergeDateWindows(currentWindow, comparisonWindow),
    timeRange,
    compareMode,
  }
}
