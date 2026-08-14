import {
  MY_SPACE_SOURCE_NAME,
  MY_SPACE_TAG,
  NotificationType,
  normalizeUsername,
  type FollowStateResponse,
  type FollowingUser,
} from '@gathr/shared'
import { SourceType } from '@prisma/client'
import { prisma } from '../plugins/prisma'
import { AppError } from '../utils/errors'
import { notificationService } from './NotificationService'

export class FollowService {
  private async resolveUserByUsername(usernameInput: string) {
    const username = normalizeUsername(usernameInput)
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        name: true,
        bio: true,
      },
    })

    if (!user?.username) {
      throw new AppError('NOT_FOUND', 'Profile not found', 404)
    }

    return user
  }

  private async getFollowCounts(userId: string) {
    const [followerCount, followingCount] = await Promise.all([
      prisma.userFollow.count({ where: { followingId: userId } }),
      prisma.userFollow.count({ where: { followerId: userId } }),
    ])

    return { followerCount, followingCount }
  }

  async followUser(followerId: string, usernameInput: string): Promise<FollowStateResponse> {
    const target = await this.resolveUserByUsername(usernameInput)

    if (target.id === followerId) {
      throw new AppError('VALIDATION_ERROR', 'You cannot follow yourself', 400)
    }

    const existing = await prisma.userFollow.findUnique({
      where: {
        followerId_followingId: {
          followerId,
          followingId: target.id,
        },
      },
      select: { id: true },
    })

    await prisma.userFollow.upsert({
      where: {
        followerId_followingId: {
          followerId,
          followingId: target.id,
        },
      },
      update: {},
      create: {
        followerId,
        followingId: target.id,
      },
    })

    if (!existing) {
      try {
        const actorLabel = await notificationService.resolveActorLabel(followerId)
        await notificationService.create({
          recipientId: target.id,
          actorId: followerId,
          type: NotificationType.NEW_FOLLOWER,
          message: `${actorLabel} started following you`,
        })
      } catch (error) {
        console.error('[notifications] failed to create follow notification', error)
      }
    }

    const counts = await this.getFollowCounts(target.id)

    return {
      username: target.username!,
      isFollowing: true,
      ...counts,
    }
  }

  async unfollowUser(followerId: string, usernameInput: string): Promise<FollowStateResponse> {
    const target = await this.resolveUserByUsername(usernameInput)

    if (target.id === followerId) {
      throw new AppError('VALIDATION_ERROR', 'You cannot unfollow yourself', 400)
    }

    await prisma.userFollow.deleteMany({
      where: {
        followerId,
        followingId: target.id,
      },
    })

    const counts = await this.getFollowCounts(target.id)

    return {
      username: target.username!,
      isFollowing: false,
      ...counts,
    }
  }

  async listFollowing(viewerUserId: string): Promise<FollowingUser[]> {
    const follows = await prisma.userFollow.findMany({
      where: { followerId: viewerUserId },
      orderBy: { createdAt: 'desc' },
      select: {
        following: {
          select: {
            id: true,
            username: true,
            name: true,
            bio: true,
            avatarUrl: true,
            _count: {
              select: {
                followers: true,
                following: true,
              },
            },
          },
        },
      },
    })

    const users = follows
      .map((entry) => entry.following)
      .filter((user): user is typeof user & { username: string } => Boolean(user.username))

    if (users.length === 0) return []

    const publishedCounts = await Promise.all(
      users.map((user) =>
        prisma.article.count({
          where: {
            publishedAt: { not: null },
            tags: { has: MY_SPACE_TAG },
            source: {
              userId: user.id,
              type: SourceType.MANUAL,
              name: MY_SPACE_SOURCE_NAME,
            },
          },
        }),
      ),
    )

    return users.map((user, index) => ({
      username: user.username,
      name: user.name,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
      followerCount: user._count.followers,
      followingCount: user._count.following,
      publishedArticleCount: publishedCounts[index] ?? 0,
      isFollowing: true,
    }))
  }
}

export const followService = new FollowService()
