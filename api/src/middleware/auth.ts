import { NextFunction, Request, Response } from 'express'
import jwt, { JwtPayload } from 'jsonwebtoken'
import { config } from '../config'
import { prisma } from '../db/prisma'
import { getEffectivePermissionKeys, getEffectiveRoleNames, getLegacyAppRole } from '../common/rbac/access'
import { AppError, ERROR_CODES } from '../utils/errors'

export type UserRole = string
const authPrisma = prisma as any

interface AuthTokenPayload extends JwtPayload {
  sub: string
  email: string
  role: UserRole
}

const parseBearerToken = (authorizationHeader?: string): string | null => {
  if (!authorizationHeader) {
    return null
  }

  const [scheme, token] = authorizationHeader.split(' ')

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null
  }

  return token
}

export const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
  const token = parseBearerToken(req.headers.authorization)

  if (!token) {
    next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Missing or invalid Authorization header'))
    return
  }

  try {
    const decoded = jwt.verify(token, config.JWT_SECRET)

    if (typeof decoded === 'string') {
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid token payload')
    }

    const payload = decoded as AuthTokenPayload

    if (!payload.sub || !payload.email || !payload.role) {
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid token payload')
    }

    authPrisma.user.findUnique({
      where: { id: Number(payload.sub) },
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
    }).then((user: any) => {
      if (!user) {
        next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'User not found'))
        return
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

      req.user = {
        id: Number(payload.sub),
        email: user.email,
        role: getLegacyAppRole(snapshot),
        roles: getEffectiveRoleNames(snapshot),
        permissions: getEffectivePermissionKeys(snapshot),
      }

      next()
    }).catch(() => {
      next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid or expired token'))
    })
  } catch (error) {
    if (error instanceof AppError) {
      next(error)
      return
    }

    next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid or expired token'))
  }
}

export const requireRole = (requiredRole: UserRole) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Authentication required'))
      return
    }

    if (req.user.permissions?.includes('platform.admin')) {
      next()
      return
    }

    if (req.user.role !== requiredRole && !req.user.roles?.includes(requiredRole)) {
      next(new AppError(403, ERROR_CODES.FORBIDDEN, 'Insufficient permissions'))
      return
    }

    next()
  }
}
