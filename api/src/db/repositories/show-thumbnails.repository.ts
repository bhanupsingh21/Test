import { logger } from '../../config/logger'
import { prisma } from '../prisma'

export interface ThumbnailIngestionRow {
  show_name: string
  thumbnail_url: string
}

function normalizeThumbnailUrl(url: string): string | null {
  const trimmed = url.trim()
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

export const showThumbnailsRepository = {
  async upsertByShowName(input: ThumbnailIngestionRow) {
    const showName = input.show_name.trim()
    const thumbnailUrl = normalizeThumbnailUrl(input.thumbnail_url)

    if (!showName || !thumbnailUrl) {
      return { status: 'skipped-invalid' as const }
    }

    const show = await prisma.showMaster.findUnique({
      where: { showName },
      select: { id: true, showName: true },
    })

    if (!show) {
      logger.warn({ showName }, 'thumbnail ingestion skipped: show not found in shows_master')
      return { status: 'missing-show' as const }
    }

    const row = await prisma.showThumbnail.upsert({
      where: { showId: show.id },
      create: {
        showId: show.id,
        showName: show.showName,
        thumbnailUrl,
      },
      update: {
        showName: show.showName,
        thumbnailUrl,
      },
      select: {
        showId: true,
        showName: true,
        thumbnailUrl: true,
        updatedAt: true,
      },
    })

    return { status: 'upserted' as const, row }
  },

  async upsertBatch(inputs: ThumbnailIngestionRow[]) {
    let upserted = 0
    let skippedInvalid = 0
    let missingShow = 0

    for (const input of inputs) {
      const result = await this.upsertByShowName(input)
      if (result.status === 'upserted') upserted += 1
      if (result.status === 'skipped-invalid') skippedInvalid += 1
      if (result.status === 'missing-show') missingShow += 1
    }

    return {
      total: inputs.length,
      upserted,
      skippedInvalid,
      missingShow,
    }
  },
}
