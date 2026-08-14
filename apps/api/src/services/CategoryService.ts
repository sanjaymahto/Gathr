import { DEFAULT_CATEGORY_DEFINITIONS } from '@gathr/shared'
import type {
  CategoryResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { AppError } from '../utils/errors'

const slugifyLabel = (label: string) => {
  const slug = label
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48)

  return slug || 'CUSTOM'
}

export class CategoryService {
  async ensureDefaultCategories(userId: string) {
    const existingCount = await prisma.category.count({ where: { userId } })

    // First-time setup: seed the full default set once.
    // After that, deleted defaults stay deleted (except GENERAL below).
    if (existingCount === 0) {
      for (const definition of DEFAULT_CATEGORY_DEFINITIONS) {
        await prisma.category.create({
          data: {
            userId,
            slug: definition.slug,
            label: definition.label,
            isDefault: true,
          },
        })
      }
      return
    }

    // Always keep General as a system fallback for bookmarks and uncategorized items.
    const general = DEFAULT_CATEGORY_DEFINITIONS.find((definition) => definition.slug === 'GENERAL')
    if (!general) return

    await prisma.category.upsert({
      where: {
        userId_slug: {
          userId,
          slug: general.slug,
        },
      },
      update: {
        label: general.label,
        isDefault: true,
      },
      create: {
        userId,
        slug: general.slug,
        label: general.label,
        isDefault: true,
      },
    })
  }

  private async mapCategory(
    category: {
      id: string
      slug: string
      label: string
      isDefault: boolean
      createdAt: Date
    },
    userId: string,
  ): Promise<CategoryResponse> {
    const [sourceCount, articleCount, savedCount, favoriteCount] = await Promise.all([
      prisma.source.count({
        where: { userId, category: category.slug },
      }),
      prisma.article.count({
        where: {
          category: category.slug,
          source: { userId },
        },
      }),
      prisma.savedArticle.count({
        where: {
          userId,
          article: { category: category.slug },
        },
      }),
      prisma.favoriteArticle.count({
        where: {
          userId,
          article: { category: category.slug },
        },
      }),
    ])

    return {
      id: category.id,
      slug: category.slug,
      label: category.label,
      isDefault: category.isDefault,
      sourceCount,
      articleCount,
      savedCount,
      favoriteCount,
      createdAt: category.createdAt.toISOString(),
    }
  }

  async listCategories(userId: string): Promise<CategoryResponse[]> {
    await this.ensureDefaultCategories(userId)

    const categories = await prisma.category.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { label: 'asc' }],
    })

    return Promise.all(categories.map((category) => this.mapCategory(category, userId)))
  }

  async assertCategorySlug(userId: string, slug: string) {
    await this.ensureDefaultCategories(userId)

    const category = await prisma.category.findFirst({
      where: { userId, slug },
    })

    if (!category) {
      throw new AppError('VALIDATION_ERROR', `Unknown category: ${slug}`, 400)
    }

    return category
  }

  async createCategory(userId: string, input: CreateCategoryRequest): Promise<CategoryResponse> {
    const label = input.label.trim()

    if (label.length < 2) {
      throw new AppError('VALIDATION_ERROR', 'Category name must be at least 2 characters', 400)
    }

    let slug = slugifyLabel(label)
    let suffix = 1

    while (await prisma.category.findFirst({ where: { userId, slug } })) {
      slug = `${slugifyLabel(label).slice(0, 44)}_${suffix}`
      suffix += 1
    }

    const category = await prisma.category.create({
      data: {
        userId,
        slug,
        label,
        isDefault: false,
      },
    })

    return this.mapCategory(category, userId)
  }

  async updateCategory(
    userId: string,
    id: string,
    input: UpdateCategoryRequest,
  ): Promise<CategoryResponse> {
    const category = await prisma.category.findFirst({ where: { id, userId } })

    if (!category) {
      throw new AppError('NOT_FOUND', 'Category not found', 404)
    }

    const label = input.label.trim()

    if (label.length < 2) {
      throw new AppError('VALIDATION_ERROR', 'Category name must be at least 2 characters', 400)
    }

    const updated = await prisma.category.update({
      where: { id },
      data: { label },
    })

    return this.mapCategory(updated, userId)
  }

  async deleteCategory(userId: string, id: string) {
    const category = await prisma.category.findFirst({ where: { id, userId } })

    if (!category) {
      throw new AppError('NOT_FOUND', 'Category not found', 404)
    }

    if (category.slug === 'GENERAL') {
      throw new AppError('VALIDATION_ERROR', 'The General category cannot be deleted', 400)
    }

    // Deleting sources cascades to their articles via Prisma onDelete.
    // Also remove any leftover articles still tagged with this slug
    // (e.g. article category differs from its source category).
    await prisma.$transaction(async (tx) => {
      await tx.source.deleteMany({
        where: { userId, category: category.slug },
      })

      await tx.article.deleteMany({
        where: {
          category: category.slug,
          source: { userId },
        },
      })

      await tx.category.delete({ where: { id } })
    })
  }
}

export const categoryService = new CategoryService()
