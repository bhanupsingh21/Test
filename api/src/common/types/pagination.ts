export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ListQuery {
  page: number
  limit: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  search?: string
  filters: Record<string, string | number | boolean | undefined>
}