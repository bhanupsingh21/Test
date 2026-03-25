import { Router } from 'express'
import { authMiddleware } from '../../common/middleware/auth'
import { validateMiddleware } from '../../common/middleware/validate'
import { contentController } from './content.controller'
import { contentListQuerySchema } from './content.schema'
import { asyncHandler } from '../../common/middleware/async-handler'

export const contentRouter = Router()

contentRouter.use(authMiddleware)

contentRouter.get('/library', validateMiddleware({ query: contentListQuerySchema }), asyncHandler(contentController.library))
contentRouter.get('/search', validateMiddleware({ query: contentListQuerySchema }), asyncHandler(contentController.search))