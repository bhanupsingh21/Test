import { describe, expect, it } from 'vitest'
import { parseListQuery } from '../../src/common/utils/query-parser'

describe('parseListQuery', () => {
  it('uses defaults and caps limit', () => {
    const result = parseListQuery({ limit: '999', page: '0' })

    expect(result.page).toBe(1)
    expect(result.limit).toBe(100)
    expect(result.sortOrder).toBe('desc')
  })

  it('extracts filters and search', () => {
    const result = parseListQuery({
      page: '2',
      limit: '25',
      sortBy: 'rank',
      sortOrder: 'asc',
      source: 'KukuTV',
      timeRange: 'today',
      compareMode: 'yesterday',
      search: 'love',
    })

    expect(result.page).toBe(2)
    expect(result.limit).toBe(25)
    expect(result.sortBy).toBe('rank')
    expect(result.sortOrder).toBe('asc')
    expect(result.search).toBe('love')
    expect(result.filters.source).toBe('KukuTV')
    expect(result.filters.timeRange).toBe('today')
    expect(result.filters.compareMode).toBe('yesterday')
  })
})
