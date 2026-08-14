import { Prisma, SourceStatus, SourceType } from '@prisma/client'
import type { ArticleCategory } from '@gathr/shared'
import { KnownCategorySlug, type BookmarkUrlResponse } from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { AppError, normalizeUrl } from '../utils/errors'
import { extractBookmarkFromUrl } from './extraction/platformBookmarkExtractor'
import { ArticleExtractorService } from './SourceDetectorService'
import { readProgressService } from './ReadProgressService'
import { SummarizerService } from './SummarizerService'

const BOOKMARKS_SOURCE_NAME = 'Bookmarks'
const BOOKMARKS_SOURCE_URL = 'https://bookmarks.aitechradar.local'

export class BookmarkService {
  private extractor = new ArticleExtractorService()
  private summarizer = new SummarizerService()

  private async saveExistingArticle(
    userId: string,
    articleId: string,
    category: ArticleCategory,
    existingCategory: ArticleCategory,
  ): Promise<{ wasAlreadySaved: boolean }> {
    const existingSave = await prisma.savedArticle.findUnique({
      where: {
        userId_articleId: { userId, articleId },
      },
    })

    await prisma.savedArticle.upsert({
      where: {
        userId_articleId: { userId, articleId },
      },
      update: {},
      create: { userId, articleId },
    })

    if (existingCategory !== category) {
      await prisma.article.update({
        where: { id: articleId },
        data: { category },
      })
    }

    return { wasAlreadySaved: Boolean(existingSave) }
  }

  private async getOrCreateBookmarksSource(userId: string) {
    const existing = await prisma.source.findFirst({
      where: { userId, type: SourceType.MANUAL, name: BOOKMARKS_SOURCE_NAME },
    })

    if (existing) return existing

    return prisma.source.create({
      data: {
        userId,
        name: BOOKMARKS_SOURCE_NAME,
        type: SourceType.MANUAL,
        url: BOOKMARKS_SOURCE_URL,
        category: KnownCategorySlug.GENERAL,
        fetchFrequency: 0,
        status: SourceStatus.PAUSED,
      },
    })
  }

  async bookmarkUrl(
    userId: string,
    rawUrl: string,
    category: ArticleCategory = KnownCategorySlug.GENERAL,
  ): Promise<BookmarkUrlResponse> {
    let parsedUrl: URL

    try {
      parsedUrl = new URL(rawUrl)
    } catch {
      throw new AppError('VALIDATION_ERROR', 'Please enter a valid URL including https://', 400)
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new AppError('VALIDATION_ERROR', 'Only http and https URLs are supported', 400)
    }

    const url = parsedUrl.toString()

    const extracted = await extractBookmarkFromUrl(url, this.extractor)

    const canonicalUrl = normalizeUrl(extracted.canonicalUrl ?? url)
    const candidateUrls = [
      ...new Set([canonicalUrl, normalizeUrl(url), normalizeUrl(extracted.url)]),
    ]

    const existingArticle = await prisma.article.findFirst({
      where: {
        source: { userId },
        OR: [
          { canonicalUrl: { in: candidateUrls } },
          { url: { in: candidateUrls } },
        ],
      },
    })

    if (existingArticle) {
      const { wasAlreadySaved } = await this.saveExistingArticle(
        userId,
        existingArticle.id,
        category,
        existingArticle.category,
      )

      // isNew = not currently bookmarked (article may still exist after unsave)
      return { articleId: existingArticle.id, saved: true, isNew: !wasAlreadySaved }
    }

    const bookmarksSource = await this.getOrCreateBookmarksSource(userId)

    try {
      const article = await prisma.article.create({
        data: {
          sourceId: bookmarksSource.id,
          title: extracted.title,
          url: extracted.url,
          canonicalUrl,
          excerpt: extracted.excerpt,
          content: extracted.content,
          coverImage: extracted.coverImage ?? null,
          publishedAt: extracted.publishedAt ?? new Date(),
          author: extracted.author,
          category,
          tags: ['bookmark'],
          importanceScore: 0,
        },
      })

      // Self-cluster until a mate appears from another source
      await prisma.article.update({
        where: { id: article.id },
        data: { storyGroupId: article.id },
      })

      await this.summarizer.summarizeAndSave(
        article.id,
        article.title,
        article.excerpt,
        article.category,
      ).catch(() => undefined)

      await prisma.savedArticle.create({
        data: { userId, articleId: article.id },
      })

      return { articleId: article.id, saved: true, isNew: true }
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const conflict = await prisma.article.findFirst({
          where: {
            source: { userId },
            OR: [{ canonicalUrl }, { url: extracted.url }],
          },
        })

        if (conflict) {
          const { wasAlreadySaved } = await this.saveExistingArticle(
            userId,
            conflict.id,
            category,
            conflict.category,
          )
          return { articleId: conflict.id, saved: true, isNew: !wasAlreadySaved }
        }
      }

      throw error
    }
  }

  async markAsRead(userId: string, articleId: string, read: boolean) {
    const saved = await prisma.savedArticle.findUnique({
      where: { userId_articleId: { userId, articleId } },
    })

    if (!saved) {
      throw new AppError('NOT_FOUND', 'Bookmark not found', 404)
    }

    await prisma.savedArticle.update({
      where: { userId_articleId: { userId, articleId } },
      data: { readAt: read ? new Date() : null },
    })

    const readProgress = await readProgressService.setReadState(userId, articleId, read)

    return { articleId, read, readProgress }
  }
}
