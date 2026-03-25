import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../config/constants'
import type { ListQuery } from '../types/pagination'

function parseNum(value: string | undefined, fallback: number): number {
  if (!value) return fallback
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 1) return fallback
  return parsed
}

export function parseListQuery(query: Record<string, unknown>): ListQuery {
  const page = parseNum(query.page as string | undefined, DEFAULT_PAGE)
  const limit = Math.min(parseNum(query.limit as string | undefined, DEFAULT_LIMIT), MAX_LIMIT)
  const sortBy = (query.sortBy as string | undefined) || undefined
  const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc'
  const search = (query.search as string | undefined) || undefined

  const filters: Record<string, string | number | boolean | undefined> = {}
  for (const [key, value] of Object.entries(query)) {
    if (['page', 'limit', 'sortBy', 'sortOrder', 'search'].includes(key)) continue
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      filters[key] = value
    }
  }

  return {
    page,
    limit,
    sortBy,
    sortOrder,
    search,
    filters,
  }
}