import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { DEFAULT_SOURCES } from './defaultSources'
import { categoryService } from '../src/services/CategoryService'
import { SourceService } from '../src/services/SourceService'

const prisma = new PrismaClient()
const sourceService = new SourceService()

const DEMO_EMAIL = 'demo@aitechradar.local'
const DEMO_PASSWORD = 'demo1234'

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)

  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {
      passwordHash,
      onboardingCompletedAt: new Date(),
      name: 'Demo User',
    },
    create: {
      email: DEMO_EMAIL,
      name: 'Demo User',
      passwordHash,
      onboardingCompletedAt: new Date(),
      preferences: {
        create: {
          interestedCategories: [
            'AI',
            'FRONTEND',
            'BACKEND',
            'ARCHITECTURE',
            'SYSTEM_DESIGN',
            'STARTUPS',
            'GENERAL',
          ],
        },
      },
    },
    include: { preferences: true },
  })

  if (!user.preferences) {
    await prisma.userPreference.create({
      data: {
        userId: user.id,
        interestedCategories: [
          'AI',
          'FRONTEND',
          'BACKEND',
          'ARCHITECTURE',
          'SYSTEM_DESIGN',
          'STARTUPS',
          'GENERAL',
        ],
      },
    })
  }

  console.log('Demo user:', user.id)
  console.log(`Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`)

  await categoryService.ensureDefaultCategories(user.id)
  await prisma.source.deleteMany({ where: { userId: user.id } })

  let ingestedCount = 0

  for (const sourceData of DEFAULT_SOURCES) {
    const source = await prisma.source.create({
      data: {
        userId: user.id,
        name: sourceData.name,
        type: sourceData.type,
        url: sourceData.url,
        rssUrl: sourceData.rssUrl,
        category: sourceData.category,
        fetchFrequency: sourceData.fetchFrequency,
        extractionMode: sourceData.extractionMode ?? 'DIRECT',
        status: sourceData.status ?? 'ACTIVE',
      },
    })

    if (source.status !== 'ACTIVE') {
      console.log(`Skipped ingest (paused): ${source.name}`)
      continue
    }

    console.log(`Ingesting: ${source.name} (${source.extractionMode})...`)
    await sourceService.ingestSource(source.id)

    const articleCount = await prisma.article.count({ where: { sourceId: source.id } })
    ingestedCount += articleCount
    console.log(`  → ${articleCount} articles`)
  }

  console.log(`Seed completed — ${ingestedCount} real articles ingested`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
