import { NextFunction, Request, Response, Router } from 'express'
import { requireAuth, requireRole } from '../../middleware/auth'
import { validate } from '../../middleware/validate'
import { showsController } from './shows.controller'
import {
  createShowSchema,
  showIdParamSchema,
  showsListQuerySchema,
  updateShowSchema,
} from './shows.schema'

const asyncHandler = (
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res, next).catch(next)
  }
}

export const showsRouter = Router()

showsRouter.use(requireAuth)

showsRouter.get('/', validate({ query: showsListQuerySchema }), asyncHandler(showsController.list))
showsRouter.get('/stats', asyncHandler(showsController.stats))
showsRouter.get('/featured', asyncHandler(showsController.featured))
showsRouter.get('/:id', validate({ params: showIdParamSchema }), asyncHandler(showsController.getById))

showsRouter.post(
  '/',
  requireRole('admin'),
  validate({ body: createShowSchema }),
  asyncHandler(showsController.create),
)

showsRouter.patch(
  '/:id',
  requireRole('admin'),
  validate({ params: showIdParamSchema, body: updateShowSchema }),
  asyncHandler(showsController.update),
)

showsRouter.delete(
  '/:id',
  requireRole('admin'),
  validate({ params: showIdParamSchema }),
  asyncHandler(showsController.remove),
)
