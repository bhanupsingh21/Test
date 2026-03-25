import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export const refreshSchema = z.object({
  token: z.string().min(1),
})

export const exchangeSchema = z.object({
  email: z.string().email(),
  name: z.string().trim().min(1).max(255).optional(),
})
