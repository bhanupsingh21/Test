import { prisma } from '../../db/prisma'
import { AppError, ERROR_CODES } from '../../utils/errors'

const notificationsPrisma = prisma as any

const parseDate = (dateString: string): Date => {
  const date = new Date(`${dateString}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Invalid date format')
  }

  return date
}

const parseTime = (timeString: string): Date => {
  const date = new Date(`1970-01-01T${timeString}Z`)
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Invalid time format')
  }

  return date
}

const formatDate = (value: Date): string => value.toISOString().slice(0, 10)

const formatTime = (value: Date): string => value.toISOString().slice(11, 19)

const notificationKey = (source: string, title: string) => `${source}::${title}`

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

async function mapNotifications(rows: NotificationRecord[]) {
  const matches = await resolveShowMatches(rows)

  return rows.map((row) => {
    const match = row.title ? matches.get(notificationKey(row.source, row.title)) : undefined

    return {
      id: row.id,
      showId: match ? String(match.id) : null,
      showTitle: match?.show_name ?? row.title ?? null,
      type: row.notification_type,
      content: row.content,
      source: row.source,
      date: formatDate(row.date),
      time: formatTime(row.time),
    }
  })
}

async function findShowById(showId: number) {
  return notificationsPrisma.showsMaster.findUnique({
    where: {
      id: BigInt(showId),
    },
    select: {
      id: true,
      show_name: true,
      source: true,
    },
  }) as Promise<{ id: bigint; show_name: string; source: string } | null>
}

async function findPackageNameBySource(source: string) {
  const sourceInfo = await notificationsPrisma.sourceInfo.findFirst({
    where: {
      app_name: source,
    },
    select: {
      package_name: true,
    },
  })

  return sourceInfo?.package_name ?? null
}

export const notificationsService = {
  async list(
    query: Record<string, string | undefined>,
    pagination: { page: number; limit: number; skip: number },
  ) {
    const matchedShow = query.showId ? await findShowById(Number(query.showId)) : null

    if (query.showId && !matchedShow) {
      return {
        total: 0,
        items: [],
      }
    }

    const where = {
      notification_type: query.type,
      source: query.source ?? matchedShow?.source,
      title: matchedShow?.show_name,
    }

    const [rows, total] = await Promise.all([
      notificationsPrisma.notification.findMany({
        where,
        orderBy: [{ date: 'desc' }, { time: 'desc' }],
        skip: pagination.skip,
        take: pagination.limit,
      }) as Promise<NotificationRecord[]>,
      notificationsPrisma.notification.count({ where }) as Promise<number>,
    ])

    const items = matchedShow
      ? rows.map((row) => ({
          id: row.id,
          showId: String(matchedShow.id),
          showTitle: matchedShow.show_name,
          type: row.notification_type,
          content: row.content,
          source: row.source,
          date: formatDate(row.date),
          time: formatTime(row.time),
        }))
      : await mapNotifications(rows)

    return {
      total,
      items,
    }
  },

  async getById(id: number) {
    const notification = await notificationsPrisma.notification.findUnique({
      where: { id },
    }) as NotificationRecord | null

    if (!notification) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, `Notification with id ${id} not found`)
    }

    const [item] = await mapNotifications([notification])

    return item
  },

  async create(payload: {
    showId: number
    type: 'payment' | 'advertisement' | 'show'
    content?: string
    source: string
    date: string
    time: string
  }) {
    const show = await findShowById(payload.showId)

    if (!show) {
      throw new AppError(404, ERROR_CODES.SHOW_NOT_FOUND, `Show with id ${payload.showId} not found`)
    }

    const notificationSource = payload.source.trim() || show.source
    const packageName = await findPackageNameBySource(notificationSource)

    const notification = await notificationsPrisma.notification.create({
      data: {
        notification_type: payload.type,
        content: payload.content,
        source: notificationSource,
        date: parseDate(payload.date),
        time: parseTime(payload.time),
        title: show.show_name,
        package_name: packageName,
      },
    }) as NotificationRecord

    return {
      id: notification.id,
      showId: String(show.id),
      showTitle: show.show_name,
      type: notification.notification_type,
      content: notification.content,
      source: notification.source,
      date: formatDate(notification.date),
      time: formatTime(notification.time),
    }
  },

  async remove(id: number) {
    const notification = await notificationsPrisma.notification.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!notification) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, `Notification with id ${id} not found`)
    }

    await notificationsPrisma.notification.delete({
      where: { id },
    })

    return {
      id,
      deleted: true,
    }
  },
}
