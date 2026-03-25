import type { ListQuery } from '../../common/types/pagination'
import { buildPaginationMeta } from '../../common/utils/pagination'
import { fastTvRepository } from '../../db/repositories/fasttv.repository'
import { combineDateTimeToISO } from '../../common/utils/date-time'

export const fastTvService = {
  async list(query: ListQuery) {
    const showId = query.filters.showId ? BigInt(query.filters.showId as string) : undefined
    const contentType = query.filters.contentType as string | undefined

    const [items, total] = await Promise.all([
      fastTvRepository.list({
        page: query.page,
        limit: query.limit,
        showId,
        contentType,
        search: query.search,
        sortOrder: query.sortOrder,
      }),
      fastTvRepository.count({
        showId,
        contentType,
        search: query.search,
      }),
    ])

    return {
      items: items.map((item: (typeof items)[number]) => ({
        id: item.id,
        episode_id: item.episodeId,
        season_id: item.seasonId,
        show_id: item.showId.toString(),
        show_name: item.show.showName,
        show_thumbnail_url: item.show.thumbnail?.thumbnailUrl ?? null,
        source: item.show.source,
        content_type: item.contentType,
        title: item.title,
        parent_content_name: item.parentContentName,
        season: item.season,
        episode_no: item.episodeNo,
        genre: item.genre,
        release_date: item.releaseDate,
        actor: item.actor,
        director: item.director,
        mp4_url: item.mp4Url,
        created_at: item.createdAt ? combineDateTimeToISO(item.createdAt, item.createdAt) : null,
      })),
      total,
      meta: buildPaginationMeta(query.page, query.limit, total),
    }
  },
}
