import { Prisma } from '@prisma/client'
import { prisma } from '../prisma'

type ShowRow = {
  id: bigint
  showName: string
  source: string
}

type ShowWithThumbnailRow = ShowRow & {
  thumbnail: { thumbnailUrl: string | null } | null
}

export const showsRepository = {
  findMany(params: {
    page: number
    limit: number
    search?: string
    source?: string
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
  }) {
    const { page, limit, search, source, sortBy = 'id', sortOrder = 'desc' } = params

    const orderBy =
      sortBy === 'showName'
        ? ({ show_name: sortOrder } as const)
        : sortBy === 'source'
          ? ({ source: sortOrder } as const)
          : ({ id: sortOrder } as const)

    return prisma.showsMaster
      .findMany({
        where: {
          ...(search
            ? {
                show_name: {
                  contains: search,
                  mode: 'insensitive',
                },
              }
            : {}),
          ...(source ? { source } : {}),
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      })
      .then((rows): ShowRow[] =>
        rows.map((row) => ({
          id: row.id,
          showName: row.show_name,
          source: row.source,
        })),
      )
  },

  count(params: { search?: string; source?: string }) {
    const { search, source } = params
    return prisma.showsMaster.count({
      where: {
        ...(search
          ? {
              show_name: {
                contains: search,
                mode: 'insensitive',
              },
            }
          : {}),
        ...(source ? { source } : {}),
      },
    })
  },

  findById(id: bigint) {
    return prisma.showsMaster
      .findUnique({
        where: { id },
        include: {
          showThumbnail: {
            select: {
              thumbnail_url: true,
            },
          },
        },
      })
      .then((row): ShowWithThumbnailRow | null => {
        if (!row) return null
        return {
          id: row.id,
          showName: row.show_name,
          source: row.source,
          thumbnail: row.showThumbnail
            ? {
                thumbnailUrl: row.showThumbnail.thumbnail_url,
              }
            : null,
        }
      })
  },

  listSourceNames() {
    return prisma.$queryRaw<Array<{ source: string }>>`
      SELECT source
      FROM shows_master
      GROUP BY source
      ORDER BY source
    `
  },

  listLibraryRows(params: {
    page: number
    limit: number
    search?: string
    source?: string
    sortBy?: 'id' | 'show_name' | 'source' | 'latest_views'
    sortOrder?: 'asc' | 'desc'
  }) {
    const { page, limit, search, source, sortBy = 'latest_views', sortOrder = 'desc' } = params

    const whereParts: Prisma.Sql[] = []
    if (search) {
      whereParts.push(Prisma.sql`s.show_name ILIKE ${`%${search}%`}`)
    }
    if (source) {
      whereParts.push(Prisma.sql`s.source = ${source}`)
    }

    const whereSql = whereParts.length > 0 ? Prisma.sql`WHERE ${Prisma.join(whereParts, ' AND ')}` : Prisma.empty

    const sortExpr =
      sortBy === 'show_name'
        ? Prisma.sql`s.show_name`
        : sortBy === 'source'
          ? Prisma.sql`s.source`
          : sortBy === 'id'
            ? Prisma.sql`s.id`
            : Prisma.sql`COALESCE(lv.view_count, 0)`

    const sortDir = sortOrder === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`
    const offset = Math.max(0, (page - 1) * limit)

    return prisma.$queryRaw<
      Array<{
        id: bigint
        show_name: string
        source: string
        latest_views: bigint | null
        thumbnail_url: string | null
      }>
    >`
      WITH latest_views AS (
        SELECT DISTINCT ON (vc.show_id)
          vc.show_id,
          vc.view_count
        FROM view_count vc
        ORDER BY vc.show_id, vc.date DESC, vc.time DESC
      )
      SELECT
        s.id,
        s.show_name,
        s.source,
        st.thumbnail_url,
        lv.view_count AS latest_views
      FROM shows_master s
      LEFT JOIN show_thumbnails st ON st.show_id = s.id
      LEFT JOIN latest_views lv ON lv.show_id = s.id
      ${whereSql}
      ORDER BY ${sortExpr} ${sortDir} NULLS LAST, s.id DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `
  },

  countLibraryRows(params: { search?: string; source?: string }) {
    const { search, source } = params
    const whereParts: Prisma.Sql[] = []
    if (search) {
      whereParts.push(Prisma.sql`show_name ILIKE ${`%${search}%`}`)
    }
    if (source) {
      whereParts.push(Prisma.sql`source = ${source}`)
    }

    const whereSql = whereParts.length > 0 ? Prisma.sql`WHERE ${Prisma.join(whereParts, ' AND ')}` : Prisma.empty

    return prisma
      .$queryRaw<Array<{ total: bigint }>>`
        SELECT COUNT(*)::bigint AS total
        FROM shows_master
        ${whereSql}
      `
      .then((rows) => Number(rows[0]?.total ?? 0))
  },

  listTickerShows(params: { source?: string }) {
    const { source } = params

    const whereParts: Prisma.Sql[] = []
    if (source) {
      whereParts.push(Prisma.sql`s.source = ${source}`)
    }

    const whereSql = whereParts.length > 0 ? Prisma.sql`WHERE ${Prisma.join(whereParts, ' AND ')}` : Prisma.empty

    return prisma.$queryRaw<
      Array<{
        id: bigint
        show_name: string
        source: string
        thumbnail_url: string | null
        current_views: bigint | null
        previous_views: bigint | null
        first_tag: string | null
        is_new: boolean
      }>
    >`
      WITH latest_scrape AS (
        SELECT COALESCE(MAX(date), CURRENT_DATE) AS max_date FROM shows_details
      ),
      first_seen AS (
        SELECT show_id, MIN(date) AS first_date
        FROM shows_details
        GROUP BY show_id
      ),
      view_ranked AS (
        SELECT
          vc.show_id,
          vc.view_count,
          ROW_NUMBER() OVER (PARTITION BY vc.show_id ORDER BY vc.date DESC, vc.time DESC) AS rn
        FROM view_count vc
      ),
      latest_tags AS (
        SELECT DISTINCT ON (sd.show_id)
          sd.show_id,
          sd.tags[1] AS first_tag
        FROM shows_details sd
        ORDER BY sd.show_id, sd.date DESC, sd.time DESC
      ),
      base AS (
        SELECT
          s.id,
          s.show_name,
          s.source,
          st.thumbnail_url,
          MAX(CASE WHEN vr.rn = 1 THEN vr.view_count END) AS current_views,
          MAX(CASE WHEN vr.rn = 2 THEN vr.view_count END) AS previous_views,
          lt.first_tag,
          CASE WHEN fs.first_date >= ls.max_date THEN true ELSE false END AS is_new
        FROM shows_master s
        CROSS JOIN latest_scrape ls
        LEFT JOIN show_thumbnails st ON st.show_id = s.id
        LEFT JOIN view_ranked vr ON vr.show_id = s.id AND vr.rn <= 2
        LEFT JOIN latest_tags lt ON lt.show_id = s.id
        LEFT JOIN first_seen fs ON fs.show_id = s.id
        ${whereSql}
        GROUP BY s.id, s.show_name, s.source, st.thumbnail_url, lt.first_tag, fs.first_date, ls.max_date
      ),
      deduplicated AS (
        SELECT
          *,
          ROW_NUMBER() OVER (
            PARTITION BY show_name
            ORDER BY
              CASE WHEN is_new THEN 0 ELSE 1 END ASC,
              COALESCE(current_views, 0) DESC
          ) AS name_rank
        FROM base
      )
      SELECT
        id,
        show_name,
        source,
        thumbnail_url,
        current_views,
        previous_views,
        first_tag,
        is_new
      FROM deduplicated
      WHERE name_rank = 1
      ORDER BY
        CASE WHEN is_new THEN 0 ELSE 1 END ASC,
        COALESCE(current_views, 0) DESC
    `
  },
}
