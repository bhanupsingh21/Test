import { z } from 'zod'

export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  source: z.string().optional(),
  timeRange: z.enum(['today', 'yesterday', '7d', '30d']).optional(),
  compareMode: z.enum(['yesterday', 'lastWeek']).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
})

export const showDetailParamsSchema = z.object({
  showId: z.string().regex(/^\d+$/),
})
