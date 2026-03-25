import jwt from 'jsonwebtoken'
import type { NextFunction, Request, Response } from 'express'
import { env } from '../../config/env'
import { prisma } from '../../db/prisma'
import { getEffectivePermissionKeys, getEffectiveRoleNames, getLegacyAppRole } from '../rbac/access'
import type { JwtClaims } from '../types/auth'
import { AppError } from '../errors/app-error'
import { ERROR_CODES } from '../errors/error-codes'

const authPrisma = prisma as any

export async function authMiddleware(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return next(new AppError(ERROR_CODES.UNAUTHORIZED, 'Missing bearer token', 401))
  }

  const token = authHeader.slice('Bearer '.length)

  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtClaims
    if (decoded.type !== 'access') {
      return next(new AppError(ERROR_CODES.UNAUTHORIZED, 'Invalid token type', 401))
    }

    const userId = Number(decoded.sub)
    const user = await authPrisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true,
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

    const assignedRoles = user.userRoles.map(({ role }: any) => ({
      id: role.id,
      module_id: role.module_id,
      role_name: role.role_name,
      display_name: role.display_name,
      description: role.description,
    }))
    const permissionKeys = user.userRoles.flatMap(({ role }: any) =>
      role.rolePermissions.map(({ permission }: any) => permission.permission_key),
    )
    const snapshot = {
      assignedRoles,
      permissionKeys,
    }

    req.auth = {
      id: userId,
      email: user.email,
      role: getLegacyAppRole(snapshot),
      tokenVersion: decoded.tokenVersion,
      roles: getEffectiveRoleNames(snapshot),
      permissions: getEffectivePermissionKeys(snapshot),
    }

    return next()
  } catch {
    return next(new AppError(ERROR_CODES.UNAUTHORIZED, 'Invalid or expired access token', 401))
  }
}
