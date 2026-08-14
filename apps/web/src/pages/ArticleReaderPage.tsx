import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArticleReader } from '../components/articles/ArticleReader'
import { useArticle } from '../hooks/useArticle'
import { useMarkArticleOpened } from '../hooks/useArticles'

export const ArticleReaderPage = () => {
  const { id = '' } = useParams()
  const { data: article, isLoading, isError, refetch } = useArticle(id)
  const markOpenedMutation = useMarkArticleOpened()

  useEffect(() => {
    if (!article?.id || article.isOpened) return
    markOpenedMutation.mutate(article.id)
    // Intentionally only react to article identity/open state; mutation is stable enough per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- avoid re-firing on mutation identity changes
  }, [article?.id, article?.isOpened])

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center px-6">
        <p className="text-sm text-accent-muted">Loading article...</p>
      </div>
    )
  }

  if (isError || !article) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-lg font-medium text-accent">Could not load this article</p>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Retry loading article"
            tabIndex={0}
            onClick={() => refetch()}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-accent"
          >
            Retry
          </button>
          <Link
            to="/"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-on-accent"
          >
            Back to feed
          </Link>
        </div>
      </div>
    )
  }

  return <ArticleReader article={article} />
}
