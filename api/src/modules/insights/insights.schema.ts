import { z } from 'zod'

export const insightsQuerySchema = z.object({
  source: z.string().optional(),
})