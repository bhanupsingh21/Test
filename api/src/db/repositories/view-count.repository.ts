import { Prisma } from '@prisma/client'
import { prisma } from '../prisma'

export const viewCountRepository = {
  latestByShowIds(showIds: Array<bigint | number>) {
    if (showIds.length === 0) return Promise.resolve([])

    const normalizedShowIds = showIds.map((showId) => (typeof showId === 'bigint' ? showId : BigInt(showId)))

    return prisma.$queryRaw<Array<{ show_id: bigint; view_count: bigint | null; date: Date; time: Date }>>`
      SELECT DISTINCT ON (vc.show_id)
        vc.show_id,
        vc.view_count,
        vc.date,
        vc.time
      FROM view_count vc
      WHERE vc.show_id IN (${Prisma.join(normalizedShowIds)})
      ORDER BY vc.show_id, vc.date DESC, vc.time DESC
    `
  },

  latestWithPreviousByShowIds(showIds: Array<bigint | number>) {
    if (showIds.length === 0) return Promise.resolve([])

    const normalizedShowIds = showIds.map((showId) => (typeof showId === 'bigint' ? showId : BigInt(showId)))

    return prisma.$queryRaw<
      Array<{ show_id: bigint; current_view_count: bigint | null; previous_view_count: bigint | null }>
    >`
      WITH ranked AS (
        SELECT
          vc.show_id,
          vc.view_count,
          ROW_NUMBER() OVER (PARTITION BY vc.show_id ORDER BY vc.date DESC, vc.time DESC) AS rn
        FROM view_count vc
        WHERE vc.show_id IN (${Prisma.join(normalizedShowIds)})
      )
      SELECT
        ranked.show_id,
        MAX(CASE WHEN ranked.rn = 1 THEN ranked.view_count END) AS current_view_count,
        MAX(CASE WHEN ranked.rn = 2 THEN ranked.view_count END) AS previous_view_count
      FROM ranked
      WHERE ranked.rn <= 2
      GROUP BY ranked.show_id
    `
  },

  listByShowId(showId: bigint | number, limit = 30) {
    return prisma.viewCount
      .findMany({
        where: { show_id: typeof showId === 'bigint' ? showId : BigInt(showId) },
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        take: limit,
      })
      .then((rows) =>
        rows.map((row) => ({
          id: row.id,
          showId: row.show_id,
          viewCount: row.view_count,
          date: row.date,
          time: row.time,
        })),
      )
  },
}
