import type { PaginationMeta } from './pagination'

export interface ApiErrorBody {
  code: string
  message: string
  details?: unknown
  requestId: string
}

export interface ApiMeta {
  requestId: string
  timestamp: string
  pagination?: PaginationMeta
  sort?: {
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
  }
  filters?: Record<string, unknown>
  [key: string]: unknown
}

export interface ApiResponse<T> {
  success: boolean
  data: T | null
  error: ApiErrorBody | null
  meta: ApiMeta
}