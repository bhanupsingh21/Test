import { z } from 'zod'

export const APP_IDS = [
  'reelshort',
  'dramabox',
  'pocketfm',
  'shortmax',
  'flextv',
  'mxshorts',
] as const

export const GENRES = [
  'Romance',
  'Revenge',
  'Thriller',
  'Comedy',
  'Fantasy',
  'Drama',
  'Horror',
  'Action',
  'Mystery',
  'Family',
] as const

export const HOOKS = [
  'love-triangle',
  'secret-identity',
  'power-struggle',
  'betrayal',
  'rags-to-riches',
  'forbidden-love',
  'amnesia',
  'fake-relationship',
  'second-chance',
  'revenge-plot',
  'contract-marriage',
  'hidden-heir',
  'time-loop',
  'forced-proximity',
  'enemies-to-lovers',
] as const

const splitCsv = (value: unknown): string[] | undefined => {
  if (typeof value !== 'string') {
    return undefined
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export const showIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const showsListQuerySchema = z.object({
  apps: z.string().optional(),
  genre: z.enum(GENRES).optional(),
  hooks: z.string().optional(),
  tone: z.string().optional(),
  cliffhanger: z.string().optional(),
  adLevel: z.string().optional(),
  language: z.enum(['English', 'Hindi']).optional(),
  search: z.string().optional(),
  sort: z
    .enum([
      'viewership-desc',
      'viewership-asc',
      'episodes-desc',
      'episodes-asc',
      'title-asc',
      'title-desc',
      'trending',
    ])
    .optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
})

const showPayloadBaseSchema = z.object({
  title: z.string().min(1),
  source: z.string().min(1).optional(),
  app: z.enum(APP_IDS),
  genre: z.enum(GENRES),
  hooks: z.array(z.enum(HOOKS)).default([]),
  tone: z.string().optional(),
  cliffhangerStyle: z.string().optional(),
  advertisingIntensity: z.string().optional(),
  language: z.enum(['English', 'Hindi']).optional(),
  thumbnailColor: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/).optional(),
})

export const createShowSchema = showPayloadBaseSchema

export const updateShowSchema = showPayloadBaseSchema
  .omit({ title: true, app: true, genre: true })
  .extend({
    title: z.string().min(1).optional(),
    app: z.enum(APP_IDS).optional(),
    genre: z.enum(GENRES).optional(),
    hooks: z.array(z.enum(HOOKS)).optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'At least one field is required for update',
  })

export const parseAppsCsv = (apps?: string): string[] => splitCsv(apps) ?? []

export const parseHooksCsv = (hooks?: string): string[] => splitCsv(hooks) ?? []
