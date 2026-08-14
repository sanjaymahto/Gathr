import { ExtractionMode, SourceStatus, SourceType } from '@prisma/client'
import type {
  CreateSourceRequest,
  SourcePreviewResponse,
  SourceResponse,
  UpdateSourceRequest,
} from '@gathr/shared'
import { MY_SPACE_SOURCE_NAME, SOURCE_FAILURE_PAUSE_THRESHOLD } from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { getArticleTtlCutoff, normalizeArticleTtlDays } from '../utils/articleTtl'
import { findExistingInSource, resolveStoryGroupId } from '../utils/dedupe'
import { AppError, normalizeUrl } from '../utils/errors'
import { FeedFetcherService } from './FeedFetcherService'
import { RankingService, rankingService } from './RankingService'
import { SummarizerService } from './SummarizerService'
import { notificationService } from './NotificationService'
import { SourceUrlValidator } from './extraction/SourceUrlValidator'

type SourceWithCount = {
  id: string
  name: string
  type: SourceType
  url: string
  rssUrl: string | null
  category: string | null
  fetchFrequency: number
  articleTtlDays: number | null
  extractionMode: ExtractionMode
  status: SourceStatus
  boost: number
  consecutiveFailures: number
  lastError: string | null
  lastFetchedAt: Date | null
  createdAt: Date
  _count: { articles: number }
}

export class SourceService {
  private fetcher = new FeedFetcherService()
  private summarizer = new SummarizerService()
  private ranking = new RankingService()
  private urlValidator = new SourceUrlValidator()

  private mapSourceToResponse(
    source: SourceWithCount,
    mutedSourceIds: Set<string> = new Set(),
  ): SourceResponse {
    return {
      id: source.id,
      name: source.name,
      type: source.type,
      url: source.url,
      rssUrl: source.rssUrl,
      category: source.category,
      fetchFrequency: source.fetchFrequency,
      articleTtlDays: source.articleTtlDays,
      extractionMode: source.extractionMode,
      status: source.status,
      boost: source.boost,
      consecutiveFailures: source.consecutiveFailures,
      lastError: source.lastError,
      lastFetchedAt: source.lastFetchedAt?.toISOString() ?? null,
      articleCount: source._count.articles,
      createdAt: source.createdAt.toISOString(),
      isMuted: mutedSourceIds.has(source.id),
    }
  }

  async purgeExpiredArticles(sourceId: string) {
    const source = await prisma.source.findUnique({ where: { id: sourceId } })

    if (!source?.articleTtlDays) return 0

    const cutoff = getArticleTtlCutoff(source.articleTtlDays)

    // Retention is based on when the article entered the feed (createdAt), not
    // the original publish date — otherwise infrequent blogs (e.g. Medium) are
    // ingested and immediately deleted on the same refresh.
    const result = await prisma.article.deleteMany({
      where: {
        sourceId,
        savedBy: { none: {} },
        createdAt: { lt: cutoff },
      },
    })

    return result.count
  }

  async listSources(userId: string): Promise<SourceResponse[]> {
    const [sources, preferences] = await Promise.all([
      prisma.source.findMany({
        where: {
          userId,
          NOT: {
            AND: [{ type: SourceType.MANUAL, name: MY_SPACE_SOURCE_NAME }],
          },
        },
        include: { _count: { select: { articles: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.userPreference.findUnique({
        where: { userId },
        select: { mutedSourceIds: true },
      }),
    ])

    const mutedSourceIds = new Set(preferences?.mutedSourceIds ?? [])
    return sources.map((source) => this.mapSourceToResponse(source, mutedSourceIds))
  }

  async previewSource(url: string): Promise<SourcePreviewResponse> {
    return this.urlValidator.validate(url)
  }

  async createSource(userId: string, input: CreateSourceRequest): Promise<SourceResponse> {
    const existing = await prisma.source.findFirst({
      where: { userId, url: input.url },
    })

    if (existing) {
      throw new AppError('CONFLICT', 'Source with this URL already exists', 409)
    }

    const extractionMode = (input.extractionMode as ExtractionMode | undefined) ?? ExtractionMode.DIRECT

    const source = await prisma.source.create({
      data: {
        userId,
        name: input.name,
        type: input.type,
        url: input.url,
        rssUrl: input.rssUrl,
        category: input.category,
        fetchFrequency: input.fetchFrequency ?? 60,
        articleTtlDays: normalizeArticleTtlDays(input.articleTtlDays),
        extractionMode,
        status: SourceStatus.ACTIVE,
      },
    })

    await this.ingestSource(source.id)

    const refreshed = await prisma.source.findUnique({
      where: { id: source.id },
      include: { _count: { select: { articles: true } } },
    })

    if (!refreshed) {
      throw new AppError('INTERNAL_ERROR', 'Failed to load created source', 500)
    }

    return this.mapSourceToResponse(refreshed)
  }

  async updateSource(userId: string, id: string, input: UpdateSourceRequest) {
    const source = await prisma.source.findFirst({ where: { id, userId } })

    if (!source) {
      throw new AppError('NOT_FOUND', 'Source not found', 404)
    }

    const { articleTtlDays, extractionMode, boost, ...rest } = input

    if (boost !== undefined && boost !== 0 && boost !== 1) {
      throw new AppError('VALIDATION_ERROR', 'Boost must be 0 or 1', 400)
    }

    const updateData = {
      ...rest,
      ...(boost !== undefined ? { boost } : {}),
      ...(articleTtlDays !== undefined
        ? { articleTtlDays: normalizeArticleTtlDays(articleTtlDays) }
        : {}),
      ...(extractionMode !== undefined
        ? { extractionMode: extractionMode as ExtractionMode }
        : {}),
      // Clearing error state when user reactivates
      ...(input.status === SourceStatus.ACTIVE
        ? { consecutiveFailures: 0, lastError: null }
        : {}),
    }

    await prisma.source.update({
      where: { id },
      data: updateData,
    })

    if (input.category !== undefined) {
      await prisma.article.updateMany({
        where: { sourceId: id },
        data: { category: input.category },
      })
    }

    if (articleTtlDays !== undefined) {
      await this.purgeExpiredArticles(id)
    }

    if (
      input.status === SourceStatus.ACTIVE &&
      source.status !== SourceStatus.ACTIVE
    ) {
      await this.ingestSource(id)
    }

    if (boost !== undefined && boost !== source.boost) {
      void rankingService.rerankUserArticles(userId).catch(() => undefined)
    }

    const refreshed = await prisma.source.findUnique({
      where: { id },
      include: { _count: { select: { articles: true } } },
    })

    if (!refreshed) {
      throw new AppError('NOT_FOUND', 'Source not found', 404)
    }

    const preferences = await prisma.userPreference.findUnique({
      where: { userId },
      select: { mutedSourceIds: true },
    })

    return this.mapSourceToResponse(refreshed, new Set(preferences?.mutedSourceIds ?? []))
  }

  async refreshSource(userId: string, id: string): Promise<SourceResponse> {
    const source = await prisma.source.findFirst({ where: { id, userId } })

    if (!source) {
      throw new AppError('NOT_FOUND', 'Source not found', 404)
    }

    if (source.status !== SourceStatus.ACTIVE) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Only active sources can be refreshed',
        400,
      )
    }

    await this.ingestSource(id)

    const refreshed = await prisma.source.findUnique({
      where: { id },
      include: { _count: { select: { articles: true } } },
    })

    if (!refreshed) {
      throw new AppError('NOT_FOUND', 'Source not found', 404)
    }

    return this.mapSourceToResponse(refreshed)
  }

  async deleteSource(userId: string, id: string) {
    const source = await prisma.source.findFirst({ where: { id, userId } })

    if (!source) {
      throw new AppError('NOT_FOUND', 'Source not found', 404)
    }

    await prisma.source.delete({ where: { id } })

    // Drop from mute list if present
    const preferences = await prisma.userPreference.findUnique({ where: { userId } })
    if (preferences?.mutedSourceIds.includes(id)) {
      await prisma.userPreference.update({
        where: { userId },
        data: {
          mutedSourceIds: preferences.mutedSourceIds.filter((sourceId) => sourceId !== id),
        },
      })
    }
  }

  private async markFetchSuccess(sourceId: string) {
    await prisma.source.update({
      where: { id: sourceId },
      data: {
        lastFetchedAt: new Date(),
        consecutiveFailures: 0,
        lastError: null,
      },
    })
  }

  private async markFetchFailure(sourceId: string, error: unknown) {
    const message =
      error instanceof Error ? error.message.slice(0, 500) : 'Unknown fetch error'

    const source = await prisma.source.findUnique({ where: { id: sourceId } })
    if (!source) return

    const consecutiveFailures = source.consecutiveFailures + 1
    const shouldPause = consecutiveFailures >= SOURCE_FAILURE_PAUSE_THRESHOLD

    await prisma.source.update({
      where: { id: sourceId },
      data: {
        consecutiveFailures,
        lastError: message,
        ...(shouldPause ? { status: SourceStatus.ERROR } : {}),
      },
    })
  }

  async ingestSource(sourceId: string) {
    const source = await prisma.source.findUnique({ where: { id: sourceId } })

    if (!source || source.status !== SourceStatus.ACTIVE) return

    const isMySpace =
      source.type === SourceType.MANUAL && source.name === MY_SPACE_SOURCE_NAME

    const limit = source.extractionMode === ExtractionMode.DIGEST ? 40 : 20

    try {
      const articles = await this.fetcher.fetchArticles(
        source.type,
        source.url,
        source.rssUrl,
        limit,
        source.extractionMode,
      )

      const createdArticleIds: string[] = []

      for (const article of articles) {
        const existing = await findExistingInSource(source.id, article)
        if (existing) {
          // Backfill cover when a later fetch finds an RSS/OG image.
          if (!existing.coverImage && article.coverImage) {
            await prisma.article.update({
              where: { id: existing.id },
              data: { coverImage: article.coverImage },
            })
          }
          continue
        }

        const importanceScore = await this.ranking.rankArticle(
          article,
          source.type,
          source.userId,
          source.boost,
          source.id,
        )

        const storyGroupId = await resolveStoryGroupId(source.userId, source.id, article)

        const created = await prisma.article.create({
          data: {
            sourceId: source.id,
            title: article.title,
            url: article.url,
            canonicalUrl: normalizeUrl(article.canonicalUrl ?? article.url),
            storyGroupId,
            content: article.content,
            excerpt: article.excerpt,
            coverImage: article.coverImage ?? null,
            publishedAt: article.publishedAt,
            author: article.author,
            category: source.category ?? article.category ?? 'GENERAL',
            tags: [...new Set([...(article.tags ?? []), source.name])],
            importanceScore,
          },
        })

        createdArticleIds.push(created.id)

        await this.summarizer.summarizeAndSave(
          created.id,
          created.title,
          created.excerpt,
          created.category,
        )
      }

      if (!isMySpace && createdArticleIds.length > 0) {
        try {
          await notificationService.notifyNewFeedArticles({
            recipientId: source.userId,
            sourceName: source.name,
            count: createdArticleIds.length,
            firstArticleId: createdArticleIds[0]!,
          })
        } catch (error) {
          console.error('[notifications] failed to notify new feed articles', error)
        }
      }

      await this.purgeExpiredArticles(source.id)
      await this.markFetchSuccess(source.id)
    } catch (error) {
      console.error(`[ingest] source ${sourceId} failed`, error)
      await this.markFetchFailure(sourceId, error)
    }
  }
}
