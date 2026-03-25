import { z } from 'zod'
import { ACCESS_MODULES } from '../../common/access-modules'

export const upsertSourceMapBodySchema = z.object({
  sourceName: z.string().min(1),
  mappedAppId: z.string().min(1).nullable(),
})

export const updateUserAccessBodySchema = z.object({
  accessStatus: z.enum(["pending", "approved", "rejected"]),
  allowedModules: z.array(z.enum(ACCESS_MODULES)).default([]),
  roleIds: z.array(z.number().int().positive()).default([]),
})

export const adminUserIdParamSchema = z.object({
  id: z.string().regex(/^\d+$/),
})
