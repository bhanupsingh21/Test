import type { Request, Response } from 'express'
import { sendSuccess } from '../../common/utils/response'
import { adminService } from './admin.service'

export const adminController = {
  async apps(_req: Request, res: Response) {
    const result = await adminService.listApps()
    return sendSuccess(res, result)
  },

  async upsertSourceMap(req: Request, res: Response) {
    const result = await adminService.upsertSourceMap(req.body.sourceName, req.body.mappedAppId)
    return sendSuccess(res, result)
  },

  async users(_req: Request, res: Response) {
    const result = await adminService.listUsers()
    return sendSuccess(res, result)
  },

  async updateUserAccess(req: Request, res: Response) {
    const userId = Number(req.params.id)
    const result = await adminService.updateUserAccess(userId, req.body)
    return sendSuccess(res, result)
  },

  async deleteUser(req: Request, res: Response) {
    const userId = Number(req.params.id)
    const result = await adminService.deleteUser(userId, req.auth?.id)
    return sendSuccess(res, result)
  },

  async roles(_req: Request, res: Response) {
    const result = await adminService.listRoles()
    return sendSuccess(res, result)
  },

  async permissions(_req: Request, res: Response) {
    const result = await adminService.listPermissions()
    return sendSuccess(res, result)
  },
}
