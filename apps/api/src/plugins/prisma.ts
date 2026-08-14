import { PrismaClient } from '@prisma/client'

export const prisma = new PrismaClient()

export const getDemoUserId = async (): Promise<string> => {
  const { env } = await import('../config/env')

  if (env.demoUserId) {
    return env.demoUserId
  }

  const user = await prisma.user.findUnique({
    where: { email: 'demo@aitechradar.local' },
  })

  if (!user) {
    throw new Error('Demo user not found. Run pnpm db:seed first.')
  }

  return user.id
}
