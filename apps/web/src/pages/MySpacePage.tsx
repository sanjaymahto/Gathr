import { Link } from 'react-router-dom'
import {
  MySpaceArticleCard,
  MySpaceArticleSkeleton,
} from '../components/myspace/MySpaceArticleCard'
import { useMySpaceArticles } from '../hooks/useMySpace'

const WriteCard = () => (
  <Link
    to="/my-space/new"
    aria-label="Write a new article"
    className="neo-card neo-press group flex min-h-[16rem] flex-col items-center justify-center gap-3 rounded-2xl px-6 py-10 text-center"
  >
    <span className="neo-sm flex h-14 w-14 items-center justify-center rounded-full text-2xl font-light text-accent transition-transform group-hover:scale-105">
      +
    </span>
    <span className="text-base font-semibold text-accent">Write</span>
    <span className="max-w-[14rem] text-sm text-accent-muted">
      Start a new draft in My Space
    </span>
  </Link>
)

export const MySpacePage = () => {
  const { data: articles = [], isLoading, isError } = useMySpaceArticles()

  return (
    <div className="flex h-full flex-col overflow-hidden px-4 sm:px-6">
      <header className="flex shrink-0 flex-col gap-3 border-border py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-accent sm:text-2xl">My Space</h2>
          <p className="mt-1 text-sm text-accent-muted">
            Draft privately, then publish to your public profile.
          </p>
        </div>
        <Link
          to="/my-space/new"
          className="neo-sm neo-press neo-focus shrink-0 self-start rounded-xl px-3 py-2.5 text-sm font-medium text-accent"
        >
          + New article
        </Link>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto py-4">
        {isLoading && (
          <div className="grid grid-cols-1 gap-5 p-1 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            <WriteCard />
            {Array.from({ length: 7 }).map((_, index) => (
              <MySpaceArticleSkeleton key={index} />
            ))}
          </div>
        )}

        {isError && (
          <p className="text-sm text-danger-text">Could not load My Space articles.</p>
        )}

        {!isLoading && !isError && (
          <>
            <p className="mb-4 text-sm text-accent-muted">
              {articles.length} {articles.length === 1 ? 'article' : 'articles'}
            </p>
            <div className="grid grid-cols-1 gap-5 p-1 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              <WriteCard />
              {articles.map((article) => (
                <MySpaceArticleCard key={article.id} article={article} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
