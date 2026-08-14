import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { ArticleWithRelations, MySpaceArticleListItem } from '@gathr/shared'
import { ArticleCoverPlaceholder } from '../articles/ArticleCoverPlaceholder'
import { getCategoryLabel, useCategories } from '../../hooks/useCategories'
import { getArticleCoverImage } from '../../lib/articleMedia'
import { cn, formatDate } from '../../lib/utils'

type MySpaceArticleCardProps = {
  article: MySpaceArticleListItem
}

const toCardArticle = (article: MySpaceArticleListItem): ArticleWithRelations => ({
  id: article.id,
  title: article.title,
  url: `https://myspace.gathr.local/${article.id}`,
  canonicalUrl: null,
  storyGroupId: null,
  excerpt: article.excerpt,
  coverImage: article.coverImage,
  createdAt: article.updatedAt,
  publishedAt: article.publishedAt,
  updatedAt: article.updatedAt,
  author: null,
  profileUsername: null,
  profileAvatarUrl: null,
  category: article.category,
  tags: ['my-space'],
  importanceScore: 0,
  isSaved: false,
  isFavorite: false,
  isRead: false,
  isOpened: true,
  readProgress: 0,
  savedAt: null,
  favoriteAt: null,
  note: null,
  commentCount: 0,
  source: {
    id: 'my-space',
    name: 'My Space',
    // Use WEBSITE so placeholders use category themes, not bookmark styling
    type: 'WEBSITE',
  },
  summary: null,
})

export const MySpaceArticleCard = ({ article }: MySpaceArticleCardProps) => {
  const { data: categories = [] } = useCategories()
  const [coverFailed, setCoverFailed] = useState(false)
  const cardArticle = toCardArticle(article)
  const coverImage = article.coverImage ?? getArticleCoverImage(cardArticle)
  const showPlaceholder = !coverImage || coverFailed
  const categoryLabel = getCategoryLabel(categories, article.category)

  return (
    <article className="neo-card group flex flex-col overflow-hidden rounded-2xl">
      <Link to={`/my-space/${article.id}`} className="contents" aria-label={`Open ${article.title}`}>
        <div className="relative aspect-video overflow-hidden bg-surface-muted">
          {showPlaceholder ? (
            <ArticleCoverPlaceholder article={cardArticle} showSavedOnly={false} />
          ) : (
            <img
              src={coverImage}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              onError={() => setCoverFailed(true)}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
          <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
            {categoryLabel}
          </span>
          <span
            className={
              article.status === 'published'
                ? 'absolute right-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-medium text-on-accent'
                : 'absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm'
            }
          >
            {article.status === 'published' ? 'Published' : 'Draft'}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
          <h2 className="line-clamp-2 text-base font-semibold leading-snug text-accent transition-colors group-hover:underline">
            {article.title}
          </h2>

          {article.excerpt && (
            <p className="line-clamp-2 text-sm leading-relaxed text-accent-muted">{article.excerpt}</p>
          )}

          <div className="mt-auto flex items-end justify-between gap-3 pt-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-surface-muted text-[10px] font-bold text-accent-muted">
                M
              </span>
              <span className="truncate text-sm text-accent-muted">My Space</span>
            </div>

            <time
              dateTime={article.updatedAt}
              className="shrink-0 text-xs text-accent-muted"
              title={`Updated ${formatDate(article.updatedAt)}`}
            >
              {formatDate(article.updatedAt)}
            </time>
          </div>
        </div>
      </Link>
    </article>
  )
}

export const MySpaceArticleSkeleton = () => (
  <div className={cn('neo-card animate-pulse overflow-hidden rounded-2xl')}>
    <div className="aspect-video bg-surface-muted" />
    <div className="space-y-2 p-4">
      <div className="h-4 w-full rounded bg-surface-muted" />
      <div className="h-4 w-4/5 rounded bg-surface-muted" />
      <div className="h-3 w-full rounded bg-surface-muted" />
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="h-3 w-1/3 rounded bg-surface-muted" />
        <div className="h-3 w-16 rounded bg-surface-muted" />
      </div>
    </div>
  </div>
)
