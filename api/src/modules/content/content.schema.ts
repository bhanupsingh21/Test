import { z } from 'zod'

const emptyToUndefined = (value: unknown) => {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined
  }

  return value
}

export const contentListQuerySchema = z.object({
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  // Upper-bound clamping is handled in parseListQuery via MAX_LIMIT.
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  sortBy: z.preprocess(emptyToUndefined, z.enum(['id', 'show_name', 'source', 'latest_views']).optional()),
  sortOrder: z.preprocess(emptyToUndefined, z.enum(['asc', 'desc']).optional()),
  source: z.preprocess(emptyToUndefined, z.string().optional()),
  search: z.preprocess(emptyToUndefined, z.string().optional()),
})
