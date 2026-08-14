/**
 * One-shot: merge per-user articles that share a canonicalUrl into one storyGroupId.
 * Safe to re-run. Usage: `pnpm --filter @gathr/api exec tsx src/scripts/backfillStoryClusters.ts`
 */
import { prisma } from '../plugins/prisma'

export const backfillStoryClusters = async (): Promise<number> => {
  const users = await prisma.user.findMany({ select: { id: true } })
  let updated = 0

  for (const user of users) {
    const articles = await prisma.article.findMany({
      where: {
        source: { userId: user.id },
        canonicalUrl: { not: null },
      },
      select: {
        id: true,
        canonicalUrl: true,
        storyGroupId: true,
        importanceScore: true,
      },
    })

    const byUrl = new Map<string, typeof articles>()
    for (const article of articles) {
      const key = article.canonicalUrl
      if (!key) continue
      const list = byUrl.get(key) ?? []
      list.push(article)
      byUrl.set(key, list)
    }

    for (const group of byUrl.values()) {
      if (group.length < 2) continue

      const primary = [...group].sort((a, b) => b.importanceScore - a.importanceScore)[0]!
      const storyGroupId =
        primary.storyGroupId && primary.storyGroupId !== primary.id
          ? primary.storyGroupId
          : primary.id

      const result = await prisma.article.updateMany({
        where: { id: { in: group.map((item) => item.id) } },
        data: { storyGroupId },
      })
      updated += result.count
    }
  }

  return updated
}

backfillStoryClusters()
  .then(async (count) => {
    console.log(`Backfilled story clusters on ${count} articles`)
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
