import type { AccessModule } from '../access-modules'
import {
  ACCESS_STATUS_ROLE_NAME_SET,
  INTERNAL_ROLE_NAME_SET,
  LEGACY_ADMIN_FALLBACK_ROLE,
} from './registry'

export type AssignedRoleSummary = {
  id: number
  module_id: string
  role_name: string
  display_name: string | null
  description: string | null
}

export type UserRbacSnapshot = {
  assignedRoles: AssignedRoleSummary[]
  permissionKeys: string[]
}

const MODULE_PERMISSION_MAP: Record<AccessModule, string[]> = {
  'raydar.home': ['raydar.read.home', 'raydar.write.home'],
  'raydar.library': ['raydar.read.library', 'raydar.write.library'],
  'raydar.trends': ['raydar.read.trends', 'raydar.write.trends'],
  'raydar.tv': ['raydar.read.tv', 'raydar.write.tv'],
  'raydar.admin': ['raydar.read.admin', 'raydar.write.admin'],
}

export function getEffectiveRoleNames(snapshot: UserRbacSnapshot): string[] {
  return Array.from(new Set(snapshot.assignedRoles.map((role) => role.role_name))).sort((a, b) => a.localeCompare(b))
}

export function getEffectivePermissionKeys(snapshot: UserRbacSnapshot): string[] {
  return Array.from(new Set(snapshot.permissionKeys)).sort((a, b) => a.localeCompare(b))
}

export function getAssignableRoles(snapshot: UserRbacSnapshot): AssignedRoleSummary[] {
  return snapshot.assignedRoles.filter((role) => !INTERNAL_ROLE_NAME_SET.has(role.role_name))
}

export function getAccessStatus(snapshot: UserRbacSnapshot): 'pending' | 'approved' | 'rejected' {
  const roleNames = getEffectiveRoleNames(snapshot)

  if (roleNames.includes('platform.access.rejected')) {
    return 'rejected'
  }

  if (roleNames.includes('platform.access.approved')) {
    return 'approved'
  }

  if (roleNames.includes('platform.access.pending')) {
    return 'pending'
  }

  return snapshot.assignedRoles.length > 0 ? 'approved' : 'pending'
}

export function getAllowedModulesFromPermissions(permissionKeys: string[]): AccessModule[] {
  return (Object.entries(MODULE_PERMISSION_MAP) as Array<[AccessModule, string[]]>)
    .filter(([, modulePermissions]) => modulePermissions.some((permission) => permissionKeys.includes(permission)))
    .map(([module]) => module)
}

export function getLegacyAppRole(snapshot: UserRbacSnapshot): 'admin' | 'viewer' {
  const permissions = getEffectivePermissionKeys(snapshot)

  if (
    permissions.includes('platform.admin') ||
    permissions.includes('platform.write.role') ||
    permissions.includes('platform.write.user') ||
    permissions.includes('raydar.write.admin') ||
    getEffectiveRoleNames(snapshot).includes(LEGACY_ADMIN_FALLBACK_ROLE)
  ) {
    return 'admin'
  }

  return 'viewer'
}

export function isInternalRoleName(roleName: string): boolean {
  return INTERNAL_ROLE_NAME_SET.has(roleName) || ACCESS_STATUS_ROLE_NAME_SET.has(roleName)
}
