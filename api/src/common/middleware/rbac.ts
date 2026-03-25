import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../errors/app-error'
import { ERROR_CODES } from '../errors/error-codes'

export function rbacMiddleware(allowed: string[]) {
  return function rbac(req: Request, _res: Response, next: NextFunction): void {
    if (!req.auth) {
      return next(new AppError(ERROR_CODES.UNAUTHORIZED, 'Authentication required', 401))
    }

    const auth = req.auth
    const permissions = auth.permissions ?? []
    const roles = auth.roles ?? []

    if (permissions.includes('platform.admin')) {
      return next()
    }

    if (!allowed.some((role) => roles.includes(role) || auth.role === role)) {
      return next(new AppError(ERROR_CODES.FORBIDDEN, 'Insufficient role', 403, { allowed }))
    }

    return next()
  }
}

export function permissionMiddleware(required: string | string[]) {
  const requiredPermissions = Array.isArray(required) ? required : [required]

  return function permission(req: Request, _res: Response, next: NextFunction): void {
    if (!req.auth) {
      return next(new AppError(ERROR_CODES.UNAUTHORIZED, 'Authentication required', 401))
    }

    const auth = req.auth
    const permissions = auth.permissions ?? []

    if (permissions.includes('platform.admin')) {
      return next()
    }

    if (!requiredPermissions.every((permission) => permissions.includes(permission))) {
      return next(new AppError(ERROR_CODES.FORBIDDEN, 'Insufficient permissions', 403, { required: requiredPermissions }))
    }

    return next()
  }
}
