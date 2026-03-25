import { NextFunction, Request, Response, Router } from 'express'
import { requireAuth, requireRole } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { notificationsController } from './notifications.controller'
import {
  createNotificationSchema,
  notificationIdParamSchema,
  notificationsListQuerySchema,
} from './notifications.schema'

const asyncHandler = (
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res, next).catch(next)
  }
}

export const notificationsRouter = Router()

notificationsRouter.use(requireAuth)

notificationsRouter.get(
  '/',
  validate({ query: notificationsListQuerySchema }),
  asyncHandler(notificationsController.list),
)

notificationsRouter.get(
  '/:id',
  validate({ params: notificationIdParamSchema }),
  asyncHandler(notificationsController.getById),
)

notificationsRouter.post(
  '/',
  requireRole('admin'),
  validate({ body: createNotificationSchema }),
  asyncHandler(notificationsController.create),
)

notificationsRouter.delete(
  '/:id',
  requireRole('admin'),
  validate({ params: notificationIdParamSchema }),
  asyncHandler(notificationsController.remove),
)
