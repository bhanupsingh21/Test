import { prisma } from '../src/db/prisma'
import { RBAC_PERMISSIONS, RBAC_ROLES } from '../src/common/rbac/registry'

const rbacPrisma = prisma as any

async function syncRbac() {
  for (const permission of RBAC_PERMISSIONS) {
    await rbacPrisma.permission.upsert({
      where: {
        module_id_permission_key: {
          module_id: permission.moduleId,
          permission_key: permission.permissionKey,
        },
      },
      create: {
        module_id: permission.moduleId,
        permission_key: permission.permissionKey,
        description: permission.description,
      },
      update: {
        description: permission.description,
      },
    })
  }

  const permissions = await rbacPrisma.permission.findMany({
    select: {
      id: true,
      permission_key: true,
    },
  })
  const permissionIdByKey = new Map(permissions.map((permission: any) => [permission.permission_key, permission.id]))

  for (const role of RBAC_ROLES) {
    const createdRole = await rbacPrisma.role.upsert({
      where: {
        module_id_role_name: {
          module_id: role.moduleId,
          role_name: role.roleName,
        },
      },
      create: {
        module_id: role.moduleId,
        role_name: role.roleName,
        display_name: role.displayName,
        description: role.description,
      },
      update: {
        display_name: role.displayName,
        description: role.description,
      },
    })

    await rbacPrisma.rolePermission.deleteMany({
      where: { role_id: createdRole.id },
    })

    for (const permissionKey of role.permissionKeys) {
      const permissionId = permissionIdByKey.get(permissionKey)
      if (!permissionId) {
        throw new Error(`Missing permission id for ${permissionKey}`)
      }

      await rbacPrisma.rolePermission.create({
        data: {
          role_id: createdRole.id,
          permission_id: permissionId,
        },
      })
    }
  }

  const counts = await Promise.all([
    rbacPrisma.permission.count(),
    rbacPrisma.role.count(),
    rbacPrisma.rolePermission.count(),
    rbacPrisma.userRole.count(),
  ])

  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify(
      {
        permissions: counts[0],
        roles: counts[1],
        role_permissions: counts[2],
        user_roles: counts[3],
      },
      null,
      2,
    ),
  )
}

syncRbac()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error: unknown) => {
    // eslint-disable-next-line no-console
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
