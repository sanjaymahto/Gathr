import { Worker } from 'bullmq'
import { SourceStatus } from '@prisma/client'
import { FETCH_SOURCES_QUEUE, redisConnectionOptions } from './queue'
import { SourceService } from '../services/SourceService'
import { digestService } from '../services/DigestService'
import { behaviorService } from '../services/BehaviorService'
import { rankingService } from '../services/RankingService'
import { prisma } from '../plugins/prisma'

const sourceService = new SourceService()

const worker = new Worker(
  FETCH_SOURCES_QUEUE,
  async (job) => {
    if (job.name === 'fetch-all-sources') {
      const sources = await prisma.source.findMany({
        where: { status: SourceStatus.ACTIVE },
      })

      for (const source of sources) {
        await sourceService.ingestSource(source.id)
      }
      return
    }

    if (job.name === 'daily-digest') {
      await digestService.generateForAllUsers(8)
      return
    }

    if (job.name === 'refresh-behavior-profiles') {
      const users = await prisma.user.findMany({ select: { id: true } })
      for (const user of users) {
        await behaviorService.refreshProfile(user.id)
        await rankingService.rerankUserArticles(user.id)
      }
      return
    }

    const sourceId = job.data.sourceId as string
    await sourceService.ingestSource(sourceId)
  },
  { connection: redisConnectionOptions },
)

worker.on('failed', (job, error) => {
  console.error(`Job ${job?.id} failed:`, error.message)
})

console.log('BullMQ worker started')

setInterval(async () => {
  const { enqueueFetchAllSources } = await import('./queue')
  await enqueueFetchAllSources()
}, 15 * 60 * 1000)

// Daily digest + behavior refresh ~ every 24h
setInterval(async () => {
  try {
    const { createFetchSourcesQueue } = await import('./queue')
    const queue = await createFetchSourcesQueue()
    await queue.add('daily-digest', {}, { removeOnComplete: true, removeOnFail: 50 })
    await queue.add('refresh-behavior-profiles', {}, { removeOnComplete: true, removeOnFail: 50 })
  } catch (error) {
    console.warn('Could not enqueue daily jobs', error)
  }
}, 24 * 60 * 60 * 1000)
