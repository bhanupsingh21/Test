import { z } from 'zod'
import { GENRES } from '../shows/shows.schema'

const csvItems = (value: unknown): string[] => {
  if (typeof value !== 'string') {
    return []
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

const appsCsvSchema = z.string().optional()

export const trendsBaseQuerySchema = z.object({
  apps: appsCsvSchema,
  range: z.enum(['7d', '14d', '30d']).optional(),
})

export const trendsTimeseriesQuerySchema = trendsBaseQuerySchema.extend({
  genres: z
    .string()
    .optional()
    .refine(
      (value) => {
        if (!value) {
          return true
        }

        return csvItems(value).every((genre) => GENRES.includes(genre as (typeof GENRES)[number]))
      },
      { message: 'genres contains invalid values' },
    ),
})
