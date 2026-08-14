import type { ArticleCategory } from '@gathr/shared'
import { createAiProvider } from '../ai/openaiProvider'
import { prisma } from '../plugins/prisma'

export class SummarizerService {
  private provider = createAiProvider()

  async summarizeAndSave(
    articleId: string,
    title: string,
    excerpt?: string | null,
    category?: ArticleCategory,
  ) {
    const result = await this.provider.summarize({
      title,
      excerpt,
      category,
    })

    await prisma.articleSummary.upsert({
      where: { articleId },
      update: {
        summary: result.summary,
        whyItMatters: result.whyItMatters,
        model: result.model,
      },
      create: {
        articleId,
        summary: result.summary,
        whyItMatters: result.whyItMatters,
        model: result.model,
      },
    })

    return result
  }
}
