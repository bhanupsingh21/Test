import { prisma } from '../prisma'

export type ShowDetailsSnapshot = {
  id: number
  showId: bigint
  tags: string[]
  rank: number | null
  sectionType: string | null
  tab: string | null
  viewCount: bigint | null
  position: number | null
  popularity: bigint | null
  showType: string | null
  descriptor: string | null
  label: string | null
  episodeCount: number | null
  sourceShowId: string | null
}

export type ShowDetailsRow = ShowDetailsSnapshot & {
  date: Date
  time: Date
  show: {
    showName: string
    source: string
    thumbnail: { thumbnailUrl: string | null } | null
  }
}

const showDetailsSelect = {
  id: true,
  show_id: true,
  tags: true,
  rank: true,
  section_type: true,
  tab: true,
  date: true,
  time: true,
  view_count: true,
  position: true,
  popularity: true,
  show_type: true,
  descriptor: true,
  label: true,
  episode_count: true,
  source_show_id: true,
  show: {
    select: {
      show_name: true,
      source: true,
      showThumbnail: {
        select: {
          thumbnail_url: true,
        },
      },
    },
  },
} as const

const mapRow = (row: {
  id: number
  show_id: bigint
  tags: string[]
  rank: number | null
  section_type: string | null
  tab: string | null
  date: Date
  time: Date
  view_count: bigint | null
  position: number | null
  popularity: bigint | null
  show_type: string | null
  descriptor: string | null
  label: string | null
  episode_count: number | null
  source_show_id: string | null
  show: {
    show_name: string
    source: string
    showThumbnail: { thumbnail_url: string } | null
  }
}): ShowDetailsRow => ({
  id: row.id,
  showId: row.show_id,
  tags: row.tags,
  rank: row.rank,
  sectionType: row.section_type,
  tab: row.tab,
  date: row.date,
  time: row.time,
  viewCount: row.view_count,
  position: row.position,
  popularity: row.popularity,
  showType: row.show_type,
  descriptor: row.descriptor,
  label: row.label,
  episodeCount: row.episode_count,
  sourceShowId: row.source_show_id,
  show: {
    showName: row.show.show_name,
    source: row.show.source,
    thumbnail: row.show.showThumbnail
      ? {
          thumbnailUrl: row.show.showThumbnail.thumbnail_url,
        }
      : null,
  },
})

export const showsDetailsRepository = {
  listBySectionType(params: {
    sectionType: string
    page: number
    limit: number
    source?: string
    dateFrom?: Date
    dateTo?: Date
    sortOrder?: 'asc' | 'desc'
  }) {
    const { sectionType, page, limit, source, dateFrom, dateTo, sortOrder = 'desc' } = params

    return prisma.showsDetails
      .findMany({
        where: {
          section_type: sectionType,
          ...(dateFrom || dateTo
            ? {
                date: {
                  gte: dateFrom,
                  lte: dateTo,
                },
              }
            : {}),
          ...(source
            ? {
                show: {
                  source,
                },
              }
            : {}),
        },
        select: showDetailsSelect,
        orderBy: [{ date: sortOrder }, { time: sortOrder }, { rank: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      })
      .then((rows) => rows.map(mapRow))
  },

  countBySectionType(params: { sectionType: string; source?: string; dateFrom?: Date; dateTo?: Date }) {
    const { sectionType, source, dateFrom, dateTo } = params

    return prisma.showsDetails.count({
      where: {
        section_type: sectionType,
        ...(dateFrom || dateTo
          ? {
              date: {
                gte: dateFrom,
                lte: dateTo,
              },
            }
          : {}),
        ...(source
          ? {
              show: {
                source,
              },
            }
          : {}),
      },
    })
  },

  listByShowId(showId: bigint | number, limit = 50) {
    return prisma.showsDetails
      .findMany({
        where: { show_id: typeof showId === 'bigint' ? showId : BigInt(showId) },
        select: showDetailsSelect,
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        take: limit,
      })
      .then((rows) => rows.map(mapRow))
  },

  latestEntries(params?: { limit?: number; dateFrom?: Date; dateTo?: Date }) {
    const { limit = 200, dateFrom, dateTo } = params ?? {}

    return prisma.showsDetails
      .findMany({
        where:
          dateFrom || dateTo
            ? {
                date: {
                  gte: dateFrom,
                  lte: dateTo,
                },
              }
            : undefined,
        select: showDetailsSelect,
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        take: limit,
      })
      .then((rows) => rows.map(mapRow))
  },

  latestEntriesBySource(params: { source: string; limit: number; dateFrom?: Date; dateTo?: Date }) {
    const { source, limit, dateFrom, dateTo } = params

    return prisma.showsDetails
      .findMany({
        where: {
          ...(dateFrom || dateTo
            ? {
                date: {
                  gte: dateFrom,
                  lte: dateTo,
                },
              }
            : {}),
          show: {
            source,
          },
        },
        select: showDetailsSelect,
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        take: limit,
      })
      .then((rows) => rows.map(mapRow))
  },
}
