import { z } from 'zod'

export const notificationsListQuerySchema = z.object({
  showId: z.coerce.number().int().positive().optional(),
  type: z.enum(['payment', 'advertisement', 'show']).optional(),
  source: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
})

export const notificationIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const createNotificationSchema = z.object({
  showId: z.coerce.number().int().positive(),
  type: z.enum(['payment', 'advertisement', 'show']),
  content: z.string().optional(),
  source: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}:\d{2}$/),
})
