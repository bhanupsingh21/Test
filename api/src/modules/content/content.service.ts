import { showsRepository } from '../../db/repositories/shows.repository'
import type { ListQuery } from '../../common/types/pagination'
import { buildPaginationMeta } from '../../common/utils/pagination'

export const contentService = {
  async listLibrary(query: ListQuery) {
    const source = query.filters.source as string | undefined
    const sortBy =
      query.sortBy === 'id' ||
      query.sortBy === 'show_name' ||
      query.sortBy === 'source' ||
      query.sortBy === 'latest_views'
        ? query.sortBy
        : 'latest_views'

    const [items, total] = await Promise.all([
      showsRepository.listLibraryRows({
        page: query.page,
        limit: query.limit,
        search: query.search,
        source,
        sortBy,
        sortOrder: query.sortOrder,
      }),
      showsRepository.countLibraryRows({
        search: query.search,
        source,
      }),
    ])

    return {
      items: items.map((item) => ({
        id: item.id.toString(),
        show_name: item.show_name,
        source: item.source,
        thumbnail_url: item.thumbnail_url,
        latest_views: item.latest_views !== null ? Number(item.latest_views) : null,
      })),
      total,
      meta: buildPaginationMeta(query.page, query.limit, total),
    }
  },
}
