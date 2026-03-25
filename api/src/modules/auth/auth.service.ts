import { randomUUID } from 'crypto'
import bcrypt from 'bcryptjs'
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken'
import { prisma } from '../../db/prisma'
import { config } from '../../config'
import { AppError, ERROR_CODES } from '../../utils/errors'
import { getAccessStatus, getAllowedModulesFromPermissions, getAssignableRoles, getEffectivePermissionKeys, getEffectiveRoleNames, getLegacyAppRole } from '../../common/rbac/access'

const authPrisma = prisma as any

type JwtUserPayload = JwtPayload & {
  sub: string
  email: string
  role: 'admin' | 'viewer'
  type: 'access' | 'refresh'
}

type AuthUserRecord = {
  id: number
  name: string | null
  email: string
  userRoles?: Array<{
    role: {
      id: number
      module_id: string
      role_name: string
      display_name: string | null
      description: string | null
      rolePermissions: Array<{
        permission: {
          permission_key: string
        }
      }>
    }
  }>
}

const signToken = (
  payload: Omit<JwtUserPayload, 'iat' | 'exp' | 'nbf' | 'jti'>,
  expiresIn: SignOptions['expiresIn'],
): string => {
  return jwt.sign(payload, config.JWT_SECRET, {
    expiresIn,
  })
}

const buildUserPayload = (user: AuthUserRecord) => {
  const assignedRoles = user.userRoles?.map(({ role }: any) => ({
    id: role.id,
    module_id: role.module_id,
    role_name: role.role_name,
    display_name: role.display_name,
    description: role.description,
  })) ?? []
  const permissionKeys = user.userRoles?.flatMap(({ role }: any) =>
    role.rolePermissions.map(({ permission }: any) => permission.permission_key),
  ) ?? []
  const role = getLegacyAppRole({
    assignedRoles,
    permissionKeys,
  })

  return {
    sub: String(user.id),
    email: user.email,
    role,
  } as const
}

const normalizeEmail = (email: string) => email.trim().toLowerCase()
const normalizeName = (name?: string | null) => {
  const trimmed = name?.trim()
  return trimmed ? trimmed : null
}

const issueTokenPair = (user: AuthUserRecord) => {
  const payload = buildUserPayload(user)

  const accessToken = signToken(
    {
      ...payload,
      type: 'access',
    },
    config.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  )

  const refreshToken = signToken(
    {
      ...payload,
      type: 'refresh',
    },
    '30d' as SignOptions['expiresIn'],
  )

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: payload.role,
    },
  }
}

export const authService = {
  async login(email: string, password: string) {
    const normalizedEmail = normalizeEmail(email)

    const user = await authPrisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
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
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid email or password')
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid email or password')
    }

    const accessStatus = getAccessStatus({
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

    if (accessStatus !== 'approved') {
      const message =
        accessStatus === 'rejected'
          ? 'Login request rejected by admin'
          : 'Access request sent to admin for approval'
      throw new AppError(403, ERROR_CODES.FORBIDDEN, message)
    }

    return issueTokenPair(user)
  },

  async exchange(email: string, name?: string) {
    const normalizedEmail = normalizeEmail(email)
    const normalizedName = normalizeName(name)

    if (!normalizedEmail) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Email is required for token exchange')
    }

    const exchangePasswordHash = await bcrypt.hash(randomUUID(), 10)
    const existingUser = await authPrisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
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

    if (!existingUser) {
      await authPrisma.user.create({
        data: {
          name: normalizedName,
          email: normalizedEmail,
          password: exchangePasswordHash,
        },
      })
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Login request created and sent to admin for approval')
    }

    const user = await authPrisma.user.update({
      where: { email: normalizedEmail },
      data: {
        ...(normalizedName ? { name: normalizedName } : {}),
      },
      include: {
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

    const accessStatus = getAccessStatus({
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

    if (accessStatus !== 'approved') {
      const message =
        accessStatus === 'rejected'
          ? 'Login request rejected by admin'
          : 'Login request is pending admin approval'
      throw new AppError(403, ERROR_CODES.FORBIDDEN, message)
    }

    return issueTokenPair(user)
  },

  async refresh(token: string) {
    let decoded: JwtUserPayload

    try {
      const payload = jwt.verify(token, config.JWT_SECRET)
      if (typeof payload === 'string') {
        throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid refresh token')
      }

      decoded = payload as JwtUserPayload
    } catch (_error) {
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid refresh token')
    }

    if (decoded.type !== 'refresh') {
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid refresh token type')
    }

    const userId = Number(decoded.sub)

    const user = await authPrisma.user.findUnique({
      where: { id: userId },
      include: {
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
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'User not found')
    }

    const accessStatus = getAccessStatus({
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

    if (accessStatus !== 'approved') {
      const message =
        accessStatus === 'rejected'
          ? 'Login request rejected by admin'
          : 'Access request sent to admin for approval'
      throw new AppError(403, ERROR_CODES.FORBIDDEN, message)
    }

    const accessToken = signToken(
      {
        ...buildUserPayload(user),
        type: 'access',
      },
      config.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    )

    return { accessToken }
  },

  async me(userId: number) {
    const user = await authPrisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        created_at: true,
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
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'User not found')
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

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: getLegacyAppRole(snapshot),
      accessStatus: getAccessStatus(snapshot),
      allowedModules: getAllowedModulesFromPermissions(getEffectivePermissionKeys(snapshot)),
      roles: getAssignableRoles(snapshot).map((role) => role.role_name),
      permissions: getEffectivePermissionKeys(snapshot),
      createdAt: user.created_at,
    }
  },
}
