import { prisma } from '../src/db/prisma'
import { RBAC_PERMISSIONS, RBAC_ROLES } from '../src/common/rbac/registry'

const rbacPrisma = prisma as any

const APPS = [
  { appId: 'reelshort', source: 'ReelShort' },
  { appId: 'dramabox', source: 'DramaBox' },
  { appId: 'pocketfm', source: 'PocketFM' },
  { appId: 'shortmax', source: 'ShortMax' },
  { appId: 'flextv', source: 'FlexTV' },
  { appId: 'mxshorts', source: 'MXShorts' },
] as const

const GENRES = [
  'Romance',
  'Revenge',
  'Thriller',
  'Comedy',
  'Fantasy',
  'Drama',
  'Horror',
  'Action',
  'Mystery',
  'Family',
] as const

const timeOfDay = new Date('1970-01-01T20:00:00.000Z')

const getDateDaysAgo = (daysAgo: number): Date => {
  const date = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()))
  date.setUTCDate(date.getUTCDate() - daysAgo)
  return date
}

const slugify = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

async function seedRbac() {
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
}

async function seedShows() {
  const createdShows: Array<{ id: bigint; title: string; appId: string; source: string }> = []

  for (const app of APPS) {
    for (let index = 1; index <= 9; index += 1) {
      const title = `${app.source} Original ${String(index).padStart(2, '0')}`
      const existingShow = await prisma.showsMaster.findFirst({
        where: {
          show_name: title,
          source: app.source,
        },
      })

      const show = existingShow
        ? await prisma.showsMaster.update({
            where: { id: existingShow.id },
            data: {
              slug: slugify(title),
              source_show_id: `${app.appId}-${index}`,
            },
          })
        : await prisma.showsMaster.create({
            data: {
              show_name: title,
              source: app.source,
              slug: slugify(title),
              source_show_id: `${app.appId}-${index}`,
            },
          })

      createdShows.push({
        id: show.id,
        title,
        appId: app.appId,
        source: app.source,
      })
    }
  }

  return createdShows
}

async function seedEpisodes(shows: Array<{ id: bigint; title: string; appId: string }>) {
  const episodes: Array<{
    episode_id: string
    season_id: string
    show_id: bigint
    content_type: string
    title: string
    parent_content_name: string
    season: number
    episode_no: number
    genre: string
    release_date: Date
    actor: string
    director: string
    mp4_url: string
  }> = []

  const targetShows = shows.slice(0, 30)

  for (const [showIndex, show] of targetShows.entries()) {
    for (let episodeNo = 1; episodeNo <= 4; episodeNo += 1) {
      episodes.push({
        episode_id: `${show.appId.toUpperCase()}-${show.id.toString()}-S1E${String(episodeNo).padStart(2, '0')}`,
        season_id: `${show.id.toString()}-S1`,
        show_id: show.id,
        content_type: 'episode',
        title: `${show.title} - Episode ${episodeNo}`,
        parent_content_name: show.title,
        season: 1,
        episode_no: episodeNo,
        genre: GENRES[showIndex % GENRES.length],
        release_date: getDateDaysAgo(episodeNo * 2),
        actor: 'Lead Cast Ensemble',
        director: 'Creative Studio Team',
        mp4_url: `https://cdn.example.com/${show.id.toString()}/ep${episodeNo}.mp4`,
      })
    }
  }

  await prisma.fasttv.createMany({
    data: episodes,
    skipDuplicates: true,
  })
}

async function seedViewCounts(shows: Array<{ id: bigint }>) {
  const snapshots: Array<{
    show_id: bigint
    view_count: bigint
    date: Date
    time: Date
  }> = []

  for (const [showIndex, show] of shows.entries()) {
    const base = 500_000 + showIndex * 22_000

    for (let day = 29; day >= 0; day -= 1) {
      const growth = (29 - day) * 14_000
      const variation = ((showIndex * 37 + day * 11) % 9_000) * 10
      const viewCount = BigInt(base + growth + variation)

      snapshots.push({
        show_id: show.id,
        view_count: viewCount,
        date: getDateDaysAgo(day),
        time: timeOfDay,
      })
    }
  }

  await prisma.viewCount.createMany({
    data: snapshots,
    skipDuplicates: true,
  })
}

async function seedShowsDetails(shows: Array<{ id: bigint }>) {
  const sectionTypes = ['trending', 'featured', 'top_picks']
  const tabs = ['Popular', 'New & Hot', 'Top Rated']

  const details: Array<{
    show_id: bigint
    view_count: bigint
    tags: string[]
    rank: number
    section_type: string
    tab: string
    date: Date
    time: Date
    position: number
    popularity: bigint
    show_type: string
    descriptor: string
    label: string
    episode_count: number
    source_show_id: string
  }> = []

  for (let index = 0; index < 20; index += 1) {
    const show = shows[index % shows.length]
    const date = getDateDaysAgo(index % 7)
    const time = new Date(`1970-01-01T${String(10 + (index % 8)).padStart(2, '0')}:00:00.000Z`)
    const genre = GENRES[index % GENRES.length]

    details.push({
      show_id: show.id,
      view_count: BigInt(1_500_000 + index * 25_000),
      tags: [genre, 'High Retention'],
      rank: (index % 10) + 1,
      section_type: sectionTypes[index % sectionTypes.length],
      tab: tabs[index % tabs.length],
      date,
      time,
      position: (index % 10) + 1,
      popularity: BigInt(2_000_000 + index * 30_000),
      show_type: 'series',
      descriptor: `${genre} breakout`,
      label: index % 2 === 0 ? 'Rising' : 'Steady',
      episode_count: (index % 4) + 1,
      source_show_id: `seed-${show.id.toString()}`,
    })
  }

  await prisma.showsDetails.createMany({
    data: details,
    skipDuplicates: true,
  })
}

async function seedNotifications(shows: Array<{ title: string; appId: string; source: string }>) {
  const types = ['payment', 'advertisement', 'show'] as const

  const notifications: Array<{
    notification_type: (typeof types)[number]
    content: string
    source: string
    date: Date
    time: Date
    title: string
    package_name: string
  }> = []

  for (let index = 0; index < 10; index += 1) {
    const show = shows[index % shows.length]

    notifications.push({
      notification_type: types[index % types.length],
      content: `Automated notification ${index + 1} for ${show.title}`,
      source: show.source,
      date: getDateDaysAgo(index),
      time: new Date(`1970-01-01T${String(9 + index).padStart(2, '0')}:30:00.000Z`),
      title: show.title,
      package_name: `${show.appId}.example.app`,
    })
  }

  await prisma.notification.createMany({
    data: notifications,
    skipDuplicates: true,
  })
}

async function main() {
  await seedRbac()
  const shows = await seedShows()
  await seedEpisodes(shows)
  await seedViewCounts(shows)
  await seedShowsDetails(shows)
  await seedNotifications(shows)
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error: unknown) => {
    // eslint-disable-next-line no-console
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
