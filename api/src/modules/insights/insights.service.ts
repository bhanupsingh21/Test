import { notificationsRepository } from '../../db/repositories/notifications.repository'
import { showsDetailsRepository } from '../../db/repositories/shows-details.repository'
import { RAIL_SECTION_TYPE, isHeroSectionType } from '../../config/constants'

export const insightsService = {
  async summaries(source?: string) {
    const [recentPlacements, notifications] = await Promise.all([
      showsDetailsRepository.latestEntries({ limit: 600 }),
      notificationsRepository.listRecent({ source, limit: 300 }),
    ])

    const filtered = source
      ? recentPlacements.filter((row: (typeof recentPlacements)[number]) => row.show.source === source)
      : recentPlacements

    const heroCount = filtered.filter((row: (typeof filtered)[number]) => isHeroSectionType(row.sectionType)).length
    const bucketCount = filtered.filter((row: (typeof filtered)[number]) => row.sectionType === RAIL_SECTION_TYPE).length

    return {
      source: source ?? 'all',
      summary:
        heroCount > bucketCount
          ? 'Hero exposure is currently dominant over rail placements.'
          : 'Rail placements are currently broader than hero placements.',
      metrics: {
        heroPlacements: heroCount,
        railPlacements: bucketCount,
        notificationCount: notifications.length,
      },
    }
  },

  async patterns(source?: string) {
    const notifications = await notificationsRepository.listRecent({ source, limit: 400 })
    const byType = new Map<string, number>()
    for (const item of notifications) {
      byType.set(item.notificationType, (byType.get(item.notificationType) ?? 0) + 1)
    }

    return Array.from(byType.entries()).map(([type, count]) => ({ type, count }))
  },
}
