import { describe, expect, it, vi, afterEach } from 'vitest'
import { resolveQueryDateWindows, resolveRelativeDateWindow } from '../../src/common/utils/time-window'

describe('time-window helpers', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('builds inclusive relative windows from the current local date', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-24T12:00:00+05:30'))

    expect(resolveRelativeDateWindow('today')).toEqual({
      startKey: '2026-03-24',
      endKey: '2026-03-24',
    })
    expect(resolveRelativeDateWindow('yesterday')).toEqual({
      startKey: '2026-03-23',
      endKey: '2026-03-23',
    })
    expect(resolveRelativeDateWindow('7d')).toEqual({
      startKey: '2026-03-18',
      endKey: '2026-03-24',
    })
    expect(resolveRelativeDateWindow('30d')).toEqual({
      startKey: '2026-02-23',
      endKey: '2026-03-24',
    })
  })

  it('lets timeRange take precedence over explicit dateFrom/dateTo filters', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-24T08:00:00+05:30'))

    const result = resolveQueryDateWindows({
      timeRange: 'today',
      compareMode: 'yesterday',
      dateFrom: '2026-03-10',
      dateTo: '2026-03-12',
    })

    expect(result.currentWindow).toEqual({
      startKey: '2026-03-24',
      endKey: '2026-03-24',
    })
    expect(result.comparisonWindow).toEqual({
      startKey: '2026-03-23',
      endKey: '2026-03-23',
    })
    expect(result.fetchWindow).toEqual({
      startKey: '2026-03-23',
      endKey: '2026-03-24',
    })
  })
})
