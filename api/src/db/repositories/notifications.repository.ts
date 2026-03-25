import { logger } from '../../config/logger'
import { prisma } from '../prisma'

type NotificationRow = {
  id: number
  showId: bigint | null
  showTitle: string | null
  notificationType: string
  content: string | null
  source: string
  date: Date
  time: Date
  title: string | null
  packageName: string | null
}

type NotificationRecord = {
  id: number
  notification_type: string
  content: string | null
  source: string
  date: Date
  time: Date
  title: string | null
  package_name: string | null
}

const notificationsPrisma = prisma as any

const notificationKey = (source: string, title: string) => `${source}::${title}`

async function resolveShowMatches(
  rows: NotificationRecord[],
): Promise<Map<string, { id: bigint; show_name: string }>> {
  const pairs = Array.from(
    new Set(
      rows
        .filter((row) => row.title)
        .map((row) => notificationKey(row.source, row.title as string)),
    ),
  )

  if (pairs.length === 0) {
    return new Map<string, { id: bigint; show_name: string }>()
  }

  const shows = await notificationsPrisma.showsMaster.findMany({
    where: {
      OR: pairs.map((pair) => {
        const [source, title] = pair.split('::')
        return {
          source,
          show_name: title,
        }
      }),
    },
    select: {
      id: true,
      show_name: true,
      source: true,
    },
  })

  return new Map<string, { id: bigint; show_name: string }>(
    shows.map((show: { id: bigint; show_name: string; source: string }) => [
      notificationKey(show.source, show.show_name),
      { id: show.id, show_name: show.show_name },
    ]),
  )
}

async function mapNotifications(rows: NotificationRecord[]): Promise<NotificationRow[]> {
  const matches = await resolveShowMatches(rows)

  return rows.map((row) => {
    const match = row.title ? matches.get(notificationKey(row.source, row.title)) : undefined

    return {
      id: row.id,
      showId: match?.id ?? null,
      showTitle: match?.show_name ?? row.title ?? null,
      notificationType: row.notification_type,
      content: row.content,
      source: row.source,
      date: row.date,
      time: row.time,
      title: row.title,
      packageName: row.package_name,
    }
  })
}

export const notificationsRepository = {
  async listByShowId(showId: bigint, limit = 30) {
    try {
      const show = await notificationsPrisma.showsMaster.findUnique({
        where: { id: showId },
        select: {
          id: true,
          show_name: true,
          source: true,
        },
      })

      if (!show) {
        return []
      }

      const rows = await notificationsPrisma.notification.findMany({
        where: {
          source: show.source,
          title: show.show_name,
        },
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        take: limit,
      })

      return rows.map((row: NotificationRecord) => ({
        id: row.id,
        showId: show.id,
        showTitle: show.show_name,
        notificationType: row.notification_type,
        content: row.content,
        source: row.source,
        date: row.date,
        time: row.time,
        title: row.title,
        packageName: row.package_name,
      }))
    } catch (error) {
      logger.warn({ err: error }, 'notifications table inaccessible; returning empty list')
      return []
    }
  },

  async listRecent(params: { source?: string; limit: number }) {
    const result = await this.listRecentWithStatus(params)
    return result.items
  },

  async listRecentWithStatus(params: { source?: string; limit: number }) {
    const { source, limit } = params
    try {
      const rows = await notificationsPrisma.notification.findMany({
        where: source ? { source } : undefined,
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        take: limit,
      })

      return { items: await mapNotifications(rows), available: true as const }
    } catch (error) {
      logger.warn(
        { err: error },
        'notifications table inaccessible; grant SELECT on notifications to the API database user',
      )
      return { items: [] as NotificationRow[], available: false as const }
    }
  },
}
