import { z } from 'zod'

export const fastTvListQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  showId: z.string().regex(/^\d+$/).optional(),
  contentType: z.string().optional(),
  search: z.string().optional(),
})