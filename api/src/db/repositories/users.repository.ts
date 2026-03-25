import { prisma } from '../prisma'

export const usersRepository = {
  findUserByEmail(email: string) {
    return prisma.appUser.findUnique({
      where: { email },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
      },
    })
  },

  findUserById(id: number) {
    return prisma.appUser.findUnique({
      where: { id },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
      },
    })
  },

  createRefreshToken(params: { userId: number; tokenHash: string; expiresAt: Date }) {
    const { userId, tokenHash, expiresAt } = params
    return prisma.appRefreshToken.create({
      data: {
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
      },
    })
  },

  findRefreshToken(tokenHash: string) {
    return prisma.appRefreshToken.findFirst({
      where: {
        token_hash: tokenHash,
        revoked_at: null,
      },
      include: {
        user: {
          include: {
            roles: {
              include: {
                role: true,
              },
            },
          },
        },
      },
    })
  },

  revokeRefreshToken(tokenHash: string) {
    return prisma.appRefreshToken.updateMany({
      where: {
        token_hash: tokenHash,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    })
  },

  revokeAllUserRefreshTokens(userId: number) {
    return prisma.appRefreshToken.updateMany({
      where: {
        user_id: userId,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    })
  },

  listSourceInfoNames() {
    return prisma.$queryRaw<Array<{ id: number; app_name: string; logo: string | null }>>`
      SELECT id, app_name, logo
      FROM source_info
      ORDER BY app_name ASC
    `
  },

  listSourceMapRows() {
    return prisma.$queryRaw<Array<{ source_name: string; mapped_app_id: string | null }>>`
      SELECT source_name, mapped_app_id
      FROM source_map
      ORDER BY source_name ASC
    `
  },

  upsertSourceMap(sourceName: string, mappedAppId: string | null) {
    return prisma.sourceMap.upsert({
      where: { source_name: sourceName },
      create: { source_name: sourceName, mapped_app_id: mappedAppId },
      update: { mapped_app_id: mappedAppId },
    })
  },
}
