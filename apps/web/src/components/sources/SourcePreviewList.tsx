import type { PreviewArticle } from '@gathr/shared'
import { formatDate } from '../../lib/utils'

type SourcePreviewListProps = {
  articles: PreviewArticle[]
}

export const SourcePreviewList = ({ articles }: SourcePreviewListProps) => {
  if (articles.length === 0) {
    return (
      <p className="rounded-lg bg-surface-muted px-3 py-4 text-sm text-accent-muted">
        No preview articles found for this source.
      </p>
    )
  }

  return (
    <ul className="space-y-2">
      {articles.map((article) => (
        <li
          key={article.url}
          className="rounded-lg border border-border px-3 py-2 text-sm"
        >
          <p className="font-medium text-accent">{article.title}</p>
          <p className="mt-1 text-xs text-accent-muted">
            {formatDate(article.publishedAt)}
          </p>
        </li>
      ))}
    </ul>
  )
}
