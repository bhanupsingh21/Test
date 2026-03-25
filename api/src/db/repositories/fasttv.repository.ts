import { prisma } from '../prisma'

type FastTvItem = {
  id: number
  episodeId: string
  seasonId: string
  showId: bigint
  contentType: string | null
  title: string | null
  parentContentName: string | null
  season: number | null
  episodeNo: number | null
  genre: string | null
  releaseDate: Date | null
  actor: string | null
  director: string | null
  mp4Url: string | null
  createdAt: Date | null
  show: {
    showName: string
    source: string
    thumbnail: { thumbnailUrl: string | null } | null
  }
}

export const fastTvRepository = {
  list(params: {
    page: number
    limit: number
    showId?: bigint
    contentType?: string
    search?: string
    sortOrder?: 'asc' | 'desc'
  }) {
    const { page, limit, showId, contentType, search, sortOrder = 'desc' } = params

    return prisma.fasttv
      .findMany({
        where: {
          ...(showId ? { show_id: showId } : {}),
          ...(contentType ? { content_type: contentType } : {}),
          ...(search
            ? {
                title: {
                  contains: search,
                  mode: 'insensitive',
                },
              }
            : {}),
        },
        include: {
          show: {
            include: {
              showThumbnail: {
                select: {
                  thumbnail_url: true,
                },
              },
            },
          },
        },
        orderBy: [{ created_at: sortOrder }],
        skip: (page - 1) * limit,
        take: limit,
      })
      .then((rows): FastTvItem[] =>
        rows.map((row) => ({
          id: row.id,
          episodeId: row.episode_id,
          seasonId: row.season_id,
          showId: row.show_id,
          contentType: row.content_type,
          title: row.title,
          parentContentName: row.parent_content_name,
          season: row.season,
          episodeNo: row.episode_no,
          genre: row.genre,
          releaseDate: row.release_date,
          actor: row.actor,
          director: row.director,
          mp4Url: row.mp4_url,
          createdAt: row.created_at ?? null,
          show: {
            showName: row.show.show_name,
            source: row.show.source,
            thumbnail: row.show.showThumbnail
              ? {
                  thumbnailUrl: row.show.showThumbnail.thumbnail_url,
                }
              : null,
          },
        })),
      )
  },

  count(params: { showId?: bigint; contentType?: string; search?: string }) {
    const { showId, contentType, search } = params
    return prisma.fasttv.count({
      where: {
        ...(showId ? { show_id: showId } : {}),
        ...(contentType ? { content_type: contentType } : {}),
        ...(search
          ? {
              title: {
                contains: search,
                mode: 'insensitive',
              },
            }
          : {}),
      },
    })
  },
}
