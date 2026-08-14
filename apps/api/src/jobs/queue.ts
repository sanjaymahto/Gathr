import { env } from '../config/env'

const parseRedisConnection = () => {
  const url = new URL(env.redisUrl)
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    maxRetriesPerRequest: null as null,
  }
}

export const redisConnectionOptions = parseRedisConnection()

export const FETCH_SOURCES_QUEUE = 'fetch-sources'

export const createFetchSourcesQueue = async () => {
  const { Queue } = await import('bullmq')
  return new Queue(FETCH_SOURCES_QUEUE, { connection: redisConnectionOptions })
}

let queuePromise: ReturnType<typeof createFetchSourcesQueue> | null = null

const getQueue = async () => {
  if (!queuePromise) {
    queuePromise = createFetchSourcesQueue()
  }
  return queuePromise
}

export const enqueueSourceFetch = async (sourceId: string) => {
  try {
    const queue = await getQueue()
    await queue.add(
      'fetch-source',
      { sourceId },
      {
        removeOnComplete: true,
        removeOnFail: 100,
      },
    )
  } catch (error) {
    console.warn('Could not enqueue source fetch. Is Redis running?', error)
  }
}

export const enqueueFetchAllSources = async () => {
  try {
    const queue = await getQueue()
    await queue.add(
      'fetch-all-sources',
      {},
      {
        removeOnComplete: true,
        removeOnFail: 100,
      },
    )
  } catch (error) {
    console.warn('Could not enqueue fetch-all job. Is Redis running?', error)
  }
}
