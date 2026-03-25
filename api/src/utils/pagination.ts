type QueryLike = {
  page?: string | number
  limit?: string | number
}

export const parsePagination = (query: QueryLike) => {
  const page = Math.max(1, Number.parseInt(String(query.page ?? '1'), 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(String(query.limit ?? '20'), 10) || 20))
  const skip = (page - 1) * limit

  return {
    page,
    limit,
    skip,
  }
}

export const buildPaginationMeta = (total: number, page: number, limit: number) => {
  return {
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}
