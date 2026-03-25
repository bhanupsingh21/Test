import { usersRepository } from '../../db/repositories/users.repository'
import { showsRepository } from '../../db/repositories/shows.repository'
import { logger } from '../../config/logger'
import { prisma } from '../../db/prisma'
import { AppError } from '../../common/errors/app-error'
import { ERROR_CODES } from '../../common/errors/error-codes'
import { normalizeAllowedModules } from '../../common/access-modules'
import { getAccessStatus, getAllowedModulesFromPermissions, getAssignableRoles, getEffectivePermissionKeys, getLegacyAppRole, isInternalRoleName, type AssignedRoleSummary } from '../../common/rbac/access'
import { RAYDAR_MODULE_ROLE_BY_MODULE } from '../../common/rbac/registry'

const adminPrisma = prisma as any

function normalizeSourceName(source: string): string {
  return source.trim().toLowerCase().replace(/[\s_-]+/g, '')
}

function normalizeLogoUrl(logo: string | null | undefined): string | null {
  if (!logo) return null
  const trimmed = logo.trim()
  if (!trimmed) return null

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }

    return parsed.toString()
  } catch {
    return null
  }
}

function extractDbCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined
  const candidate = error as { code?: unknown; meta?: { code?: unknown } }
  if (typeof candidate.meta?.code === 'string') return candidate.meta.code
  if (typeof candidate.code === 'string') return candidate.code
  return undefined
}

function mapAssignedRoles(
  user: {
    userRoles: Array<{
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
  },
): { assignedRoles: AssignedRoleSummary[]; permissionKeys: string[] } {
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

  return { assignedRoles, permissionKeys }
}

function mapAdminUserDto(
  user: {
    id: number
    name: string | null
    email: string
    updated_at: Date
    userRoles: Array<{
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
  },
) {
  const { assignedRoles, permissionKeys } = mapAssignedRoles(user)
  const snapshot = {
    assignedRoles,
    permissionKeys,
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: getLegacyAppRole(snapshot),
    access_status: getAccessStatus(snapshot),
    allowed_modules: getAllowedModulesFromPermissions(getEffectivePermissionKeys(snapshot)),
    updated_at: user.updated_at,
    roles: getAssignableRoles(snapshot),
    permission_keys: getEffectivePermissionKeys(snapshot),
  }
}

async function getUserWithRbac(userId: number) {
  return adminPrisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      updated_at: true,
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
}

export const adminService = {
  async listApps() {
    const [sourceInfoRows, showSourceNames, sourceMapRows] = await Promise.all([
      usersRepository
        .listSourceInfoNames()
        .catch((error) => {
          logger.warn(
            {
              err: error,
              dbCode: extractDbCode(error),
            },
            'source_info read failed; continuing with shows_master sources',
          )
          return [] as Array<{ id: number; app_name: string; logo: string | null }>
        }),
      showsRepository.listSourceNames().then((rows) => rows.map((row: any) => row.source)),
      usersRepository
        .listSourceMapRows()
        .catch((error) => {
          logger.warn(
            {
              err: error,
              dbCode: extractDbCode(error),
            },
            'source_map read failed; returning null mapped_app_id values',
          )
          return [] as Array<{ source_name: string; mapped_app_id: string | null }>
        }),
    ])

    const sourcesByKey = new Map<string, string>()
    const sourceInfoById = new Map<string, { id: number; app_name: string; logo: string | null }>()
    const sourceInfoByKey = new Map<string, { id: number; app_name: string; logo: string | null }>()
    const logoByAppName = new Map<string, string>()
    const addSource = (source: string) => {
      const trimmed = source.trim()
      if (!trimmed) return
      const key = normalizeSourceName(trimmed)
      if (!sourcesByKey.has(key)) {
        sourcesByKey.set(key, trimmed)
      }
    }

    for (const row of sourceInfoRows) {
      addSource(row.app_name)
      sourceInfoById.set(String(row.id), row)
      if (row.logo) logoByAppName.set(row.app_name, row.logo)
      const normalized = normalizeSourceName(row.app_name)
      if (!sourceInfoByKey.has(normalized)) {
        sourceInfoByKey.set(normalized, row)
      }
    }
    for (const source of showSourceNames) addSource(source)

    const mappedByKey = new Map<
      string,
      {
        mappedValue: string | null
        rawValue: string | null
        resolvedSourceInfo: { id: number; app_name: string; logo: string | null } | null
      }
    >()
    for (const row of sourceMapRows) {
      const rawValue = row.mapped_app_id?.trim() || null
      let mappedValue: string | null = rawValue
      let resolvedSourceInfo: { id: number; app_name: string; logo: string | null } | null = null

      if (rawValue && /^\d+$/.test(rawValue)) {
        resolvedSourceInfo = sourceInfoById.get(rawValue) ?? null
        mappedValue = resolvedSourceInfo?.app_name ?? null
      } else if (rawValue) {
        resolvedSourceInfo = sourceInfoByKey.get(normalizeSourceName(rawValue)) ?? null
        if (resolvedSourceInfo) {
          mappedValue = resolvedSourceInfo.app_name
        }
      }

      if (mappedValue) {
        const normalizedMapped = normalizeSourceName(mappedValue)
        mappedValue = sourcesByKey.get(normalizedMapped) ?? mappedValue
      }

      mappedByKey.set(normalizeSourceName(row.source_name), {
        mappedValue,
        rawValue,
        resolvedSourceInfo,
      })
    }

    const mergedSources = Array.from(sourcesByKey.values()).sort((a, b) => a.localeCompare(b))

    logger.info(
      {
        sourceInfoCount: sourceInfoRows.length,
        showsMasterCount: showSourceNames.length,
        mergedCount: mergedSources.length,
      },
      'built admin apps registry',
    )

    return mergedSources.map((app_name) => {
      const mapping = mappedByKey.get(normalizeSourceName(app_name))
      const directSourceInfo = sourceInfoByKey.get(normalizeSourceName(app_name)) ?? null
      const resolvedSourceInfo = mapping?.resolvedSourceInfo ?? directSourceInfo
      const visualName = resolvedSourceInfo?.app_name ?? app_name

      return {
        app_name,
        mapped_app_id: mapping?.mappedValue ?? null,
        mapped_source_name: mapping?.mappedValue ?? null,
        mapped_app_id_raw: mapping?.rawValue ?? null,
        source_info_id: resolvedSourceInfo?.id ?? null,
        visual_name: visualName,
        logo_url: normalizeLogoUrl(logoByAppName.get(app_name) ?? null),
      }
    })
  },

  async upsertSourceMap(sourceName: string, mappedAppId: string | null) {
    const row = await usersRepository.upsertSourceMap(sourceName, mappedAppId)
    return {
      source_name: row.source_name,
      mapped_app_id: row.mapped_app_id,
    }
  },

  async listUsers() {
    const users = await adminPrisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        updated_at: true,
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
      orderBy: {
        updated_at: 'desc',
      },
    })

    return users.map((user: any) => mapAdminUserDto(user))
  },

  async updateUserAccess(
    userId: number,
    payload: { accessStatus: 'pending' | 'approved' | 'rejected'; allowedModules: string[]; roleIds: number[] },
  ) {
    const requestedModules = normalizeAllowedModules(payload.allowedModules)
    const requestedRoleIds = Array.from(new Set(payload.roleIds))

    const roles = requestedRoleIds.length
      ? await adminPrisma.role.findMany({
          where: {
            id: {
              in: requestedRoleIds,
            },
          },
          select: {
            id: true,
            role_name: true,
          },
        })
      : []

    if (roles.length !== requestedRoleIds.length) {
      throw new AppError(ERROR_CODES.VALIDATION_FAILED, 'One or more roles are invalid', 400)
    }

    const moduleRoleNames = requestedModules.map((moduleKey) => RAYDAR_MODULE_ROLE_BY_MODULE[moduleKey])
    const statusRoleName = payload.accessStatus === 'approved'
      ? 'platform.access.approved'
      : payload.accessStatus === 'rejected'
        ? 'platform.access.rejected'
        : 'platform.access.pending'

    const internalRoles = await adminPrisma.role.findMany({
      where: {
        role_name: {
          in: [...moduleRoleNames, statusRoleName],
        },
      },
      select: {
        id: true,
        role_name: true,
      },
    })

    const finalRoleIds = Array.from(new Set([
      ...requestedRoleIds,
      ...internalRoles.map((role: any) => role.id),
    ]))

    await adminPrisma.$transaction(async (tx: any) => {
      const existingUser = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true },
      })

      if (!existingUser) {
        throw new AppError(ERROR_CODES.NOT_FOUND, 'User not found', 404)
      }
      await tx.userRole.deleteMany({
        where: { user_id: userId },
      })

      if (finalRoleIds.length > 0) {
        await tx.userRole.createMany({
          data: finalRoleIds.map((roleId: number) => ({
            user_id: userId,
            role_id: roleId,
          })),
        })
      }
    })

    const user = await getUserWithRbac(userId)
    if (!user) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 'User not found', 404)
    }

    return mapAdminUserDto(user)
  },

  async deleteUser(userId: number, actorUserId?: number) {
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError(ERROR_CODES.VALIDATION_FAILED, 'Invalid user id', 400)
    }

    if (actorUserId === userId) {
      throw new AppError(ERROR_CODES.FORBIDDEN, 'You cannot delete your own account', 403)
    }

    const user = await adminPrisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    })

    if (!user) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 'User not found', 404)
    }

    await adminPrisma.user.delete({
      where: { id: userId },
    })

    return {
      id: userId,
      deleted: true as const,
    }
  },

  async listRoles() {
    const roles = await adminPrisma.role.findMany({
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
        _count: {
          select: {
            userRoles: true,
            rolePermissions: true,
          },
        },
      },
      orderBy: [
        { module_id: 'asc' },
        { role_name: 'asc' },
      ],
    })

    return roles
      .filter((role: any) => !isInternalRoleName(role.role_name))
      .map((role: any) => ({
      id: role.id,
      module_id: role.module_id,
      role_name: role.role_name,
      display_name: role.display_name,
      description: role.description,
      user_count: role._count.userRoles,
      permission_count: role._count.rolePermissions,
      permission_keys: role.rolePermissions.map((item: any) => item.permission.permission_key).sort((a: string, b: string) => a.localeCompare(b)),
    }))
  },

  async listPermissions() {
    const permissions = await adminPrisma.permission.findMany({
      include: {
        _count: {
          select: {
            rolePermissions: true,
          },
        },
      },
      orderBy: [
        { module_id: 'asc' },
        { permission_key: 'asc' },
      ],
    })

    return permissions.map((permission: any) => ({
      id: permission.id,
      module_id: permission.module_id,
      permission_key: permission.permission_key,
      description: permission.description,
      role_count: permission._count.rolePermissions,
    }))
  },
}
