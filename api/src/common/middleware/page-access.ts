import type { NextFunction, Request, Response } from 'express'
import { prisma } from '../../db/prisma'
import { AppError } from '../errors/app-error'
import { ERROR_CODES } from '../errors/error-codes'
import { type AccessModule } from '../access-modules'
import { getEffectivePermissionKeys } from '../rbac/access'

export function moduleAccessMiddleware(requiredModule: AccessModule) {
  return async function moduleAccess(req: Request, _res: Response, next: NextFunction): Promise<void> {
    if (!req.auth?.id) {
      return next(new AppError(ERROR_CODES.UNAUTHORIZED, 'Authentication required', 401))
    }

    const user = await (prisma as any).user.findUnique({
      where: { id: req.auth.id },
      select: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: {
                      select: {
                        permission_key: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!user) {
      return next(new AppError(ERROR_CODES.UNAUTHORIZED, 'User not found', 401))
    }

    const permissionKeys = getEffectivePermissionKeys({
      assignedRoles: user.userRoles.map(({ role }: any) => ({
        id: role.id,
        module_id: role.module_id,
        role_name: role.role_name,
        display_name: role.display_name,
        description: role.description,
      })),
      permissionKeys: user.userRoles.flatMap(({ role }: any) =>
        role.rolePermissions.map(({ permission }: any) => permission.permission_key),
      ),
    })

    const requiredPermission = `raydar.read.${requiredModule.split('.').at(-1)}`

    if (!permissionKeys.includes(requiredPermission) && !permissionKeys.includes(requiredPermission.replace('raydar.read.', 'raydar.write.'))) {
      return next(new AppError(ERROR_CODES.FORBIDDEN, `Access denied for ${requiredModule}`, 403))
    }

    return next()
  }
}

export const pageAccessMiddleware = moduleAccessMiddleware
