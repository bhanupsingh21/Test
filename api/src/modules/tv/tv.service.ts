import { parseListQuery } from '../../common/utils/query-parser'
import { isDateWithinWindow, resolveQueryDateWindows, windowToDateFilter } from '../../common/utils/time-window'
import { radarService } from '../radar/radar.service'
import { showsDetailsRepository } from '../../db/repositories/shows-details.repository'
import { isHeroSectionType } from '../../config/constants'

export type TvListQuery = ReturnType<typeof parseListQuery>

export const tvService = {
  async heroMovers(query: TvListQuery) {
    const hero = await radarService.getHeroPlacements({ ...query, page: 1, limit: 300 })
    return hero.items
      .filter((item) => item.status !== 'holding')
      .sort((a, b) => (b.positionDelta ?? 0) - (a.positionDelta ?? 0))
      .slice(0, query.limit)
  },

  async topGainers(query: TvListQuery) {
    const rail = await radarService.getRailPlacements({ ...query, page: 1, limit: 500 })
    return rail.items
      .filter((item) => (item.positionDelta ?? 0) > 0)
      .sort((a, b) => (b.positionDelta ?? 0) - (a.positionDelta ?? 0))
      .slice(0, query.limit)
  },

  async newEntries(query: TvListQuery) {
    const hero = await radarService.getHeroPlacements({ ...query, page: 1, limit: 300 })
    const rail = await radarService.getRailPlacements({ ...query, page: 1, limit: 300 })

    return [...hero.items, ...rail.items]
      .filter((item) => item.status === 'entered')
      .sort((a, b) => {
        const at = a.timestamp ? new Date(a.timestamp).getTime() : 0
        const bt = b.timestamp ? new Date(b.timestamp).getTime() : 0
        return bt - at
      })
      .slice(0, query.limit)
  },

  async genrePulse(query: TvListQuery) {
    const windows = resolveQueryDateWindows(query.filters)
    const dateFilter = windowToDateFilter(windows.currentWindow)
    const rows = await showsDetailsRepository.latestEntries({
      limit: 1000,
      ...(dateFilter ?? {}),
    })
    const filtered = rows.filter((row) => {
      if (query.filters.source && row.show.source !== query.filters.source) return false
      if (!isDateWithinWindow(row.date, windows.currentWindow)) return false
      return true
    })

    const agg = new Map<string, Record<string, number>>()

    for (const row of filtered) {
      const source = row.show.source
      const genre = row.tags[0] ?? 'Unknown'

      if (!agg.has(source)) agg.set(source, {})
      const byGenre = agg.get(source)!
      byGenre[genre] = (byGenre[genre] ?? 0) + (isHeroSectionType(row.sectionType) ? 2 : 1)
    }

    return Array.from(agg.entries()).map(([source, genres]) => ({
      source,
      genres,
    }))
  },
}
