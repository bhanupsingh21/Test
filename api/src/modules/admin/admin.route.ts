import { Router } from 'express'
import { adminController } from './admin.controller'
import { authMiddleware } from '../../common/middleware/auth'
import { permissionMiddleware, rbacMiddleware } from '../../common/middleware/rbac'
import { validateMiddleware } from '../../common/middleware/validate'
import { adminUserIdParamSchema, updateUserAccessBodySchema, upsertSourceMapBodySchema } from './admin.schema'
import { asyncHandler } from '../../common/middleware/async-handler'

export const adminRouter = Router()

adminRouter.get('/apps', authMiddleware, asyncHandler(adminController.apps))

adminRouter.post(
  '/source-map',
  authMiddleware,
  rbacMiddleware(['platform.super_admin']),
  validateMiddleware({ body: upsertSourceMapBodySchema }),
  asyncHandler(adminController.upsertSourceMap),
)

adminRouter.get('/users', authMiddleware, permissionMiddleware('platform.read.user'), asyncHandler(adminController.users))
adminRouter.patch(
  '/users/:id',
  authMiddleware,
  permissionMiddleware(['platform.write.user', 'platform.write.role']),
  validateMiddleware({ params: adminUserIdParamSchema }),
  validateMiddleware({ body: updateUserAccessBodySchema }),
  asyncHandler(adminController.updateUserAccess),
)
adminRouter.delete(
  '/users/:id',
  authMiddleware,
  permissionMiddleware('platform.write.user'),
  validateMiddleware({ params: adminUserIdParamSchema }),
  asyncHandler(adminController.deleteUser),
)
adminRouter.get('/roles', authMiddleware, permissionMiddleware('platform.write.role'), asyncHandler(adminController.roles))
adminRouter.get('/permissions', authMiddleware, permissionMiddleware('platform.write.role'), asyncHandler(adminController.permissions))
