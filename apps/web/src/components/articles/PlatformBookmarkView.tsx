import {
  BOOKMARK_PLATFORM_LABELS,
  BookmarkPlatform,
  detectBookmarkPlatform,
  facebookFallbackTitle,
  getFacebookEmbedUrl,
  getInstagramEmbedUrl,
  getTwitterEmbedUrl,
  instagramFallbackTitle,
  linkedInFallbackTitle,
  parseFacebookUrl,
  parseInstagramUrl,
  parseLinkedInUrl,
  parseQuoraUrl,
  parseRedditPost,
  parseRedditSubreddit,
  parseTwitterStatus,
  parseYouTubeVideo,
  quoraFallbackTitle,
  type ArticleDetail,
} from '@gathr/shared'
import { MarkdownBody } from '../myspace/MarkdownBody'
import { YouTubeEmbed } from './YouTubeEmbed'

type PlatformBookmarkViewProps = {
  article: ArticleDetail
}

const OpenOriginalButton = ({ href, label }: { href: string; label: string }) => (
  <a
    href={href}
    target="_blank"
    rel="noreferrer"
    className="inline-flex rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition-opacity hover:opacity-90"
  >
    {label}
  </a>
)

const PlatformCard = ({
  kicker,
  title,
  description,
  href,
  actionLabel,
}: {
  kicker: string
  title: string
  description: string
  href: string
  actionLabel: string
}) => (
  <div className="mt-8 rounded-2xl border border-border bg-surface-card px-5 py-6">
    <p className="text-xs font-semibold uppercase tracking-wider text-accent-muted">{kicker}</p>
    <h2 className="mt-2 text-lg font-semibold text-accent">{title}</h2>
    <p className="mt-2 text-sm leading-relaxed text-accent-muted">{description}</p>
    <div className="mt-5">
      <OpenOriginalButton href={href} label={actionLabel} />
    </div>
  </div>
)

const EmbedFrame = ({
  src,
  title,
  minHeightClass = 'min-h-[420px]',
}: {
  src: string
  title: string
  minHeightClass?: string
}) => (
  <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface-card">
    <iframe
      src={src}
      title={title}
      className={`w-full border-0 ${minHeightClass}`}
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
    />
  </div>
)

export const PlatformBookmarkView = ({ article }: PlatformBookmarkViewProps) => {
  const platform = detectBookmarkPlatform(article.url)
  const youtube =
    parseYouTubeVideo(article.url) ??
    (article.canonicalUrl ? parseYouTubeVideo(article.canonicalUrl) : null)
  const reddit =
    parseRedditPost(article.url) ??
    (article.canonicalUrl ? parseRedditPost(article.canonicalUrl) : null)
  const subreddit =
    reddit?.subreddit ??
    parseRedditSubreddit(article.url) ??
    article.tags.find((tag) => tag.startsWith('r/'))?.slice(2)
  const linkedIn = parseLinkedInUrl(article.url)
  const twitter =
    parseTwitterStatus(article.url) ??
    (article.canonicalUrl ? parseTwitterStatus(article.canonicalUrl) : null)
  const quora = parseQuoraUrl(article.url)
  const instagram =
    parseInstagramUrl(article.url) ??
    (article.canonicalUrl ? parseInstagramUrl(article.canonicalUrl) : null)
  const facebook = parseFacebookUrl(article.url)
  const body = article.content?.trim() ?? ''
  const excerpt = article.excerpt?.trim() ?? ''

  if (platform === BookmarkPlatform.YOUTUBE && youtube) {
    const cannedExcerpt = article.author
      ? `YouTube video by ${article.author}`
      : 'Watch on YouTube'
    const showExcerpt = excerpt && excerpt !== cannedExcerpt

    return (
      <>
        <YouTubeEmbed video={youtube} title={article.title} />
        {showExcerpt && (
          <p className="mt-6 text-sm leading-relaxed text-accent-muted">{excerpt}</p>
        )}
      </>
    )
  }

  if (platform === BookmarkPlatform.REDDIT) {
    return (
      <div className="mt-8 space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-sm text-accent-muted">
          {subreddit && (
            <span className="rounded-full border border-border bg-surface-muted px-2.5 py-1 text-xs font-semibold text-accent">
              r/{subreddit}
            </span>
          )}
          {article.author && <span>u/{article.author.replace(/^u\//, '')}</span>}
        </div>

        {body ? (
          <MarkdownBody content={body} />
        ) : excerpt ? (
          <p className="text-sm leading-relaxed text-accent-muted">{excerpt}</p>
        ) : (
          <p className="text-sm text-accent-muted">
            Open this thread on Reddit to read the full discussion.
          </p>
        )}

        <OpenOriginalButton href={article.url} label="Open on Reddit" />
      </div>
    )
  }

  if (platform === BookmarkPlatform.TWITTER) {
    return (
      <div className="mt-8 space-y-5">
        {twitter && (
          <EmbedFrame
            src={getTwitterEmbedUrl(twitter.tweetId)}
            title={article.title}
            minHeightClass="min-h-[420px]"
          />
        )}
        {(body || excerpt) && (
          <div className="rounded-2xl border border-border bg-surface-card px-5 py-5">
            {article.author && (
              <p className="text-sm font-semibold text-accent">{article.author}</p>
            )}
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-accent">
              {body || excerpt}
            </p>
          </div>
        )}
        <OpenOriginalButton href={article.url} label="Open on X" />
      </div>
    )
  }

  if (platform === BookmarkPlatform.INSTAGRAM) {
    const embedUrl = instagram ? getInstagramEmbedUrl(instagram) : null
    const kindLabel =
      instagram?.kind === 'reel'
        ? 'Reel'
        : instagram?.kind === 'profile'
          ? 'Profile'
          : 'Post'

    return (
      <div className="mt-8 space-y-5">
        {embedUrl ? (
          <EmbedFrame
            src={embedUrl}
            title={article.title}
            minHeightClass="min-h-[540px]"
          />
        ) : (
          <PlatformCard
            kicker={`${BOOKMARK_PLATFORM_LABELS.instagram} · ${kindLabel}`}
            title={article.title || instagramFallbackTitle(article.url)}
            description={
              excerpt ||
              'Instagram often blocks in-app previews. Open the original page to view this.'
            }
            href={article.url}
            actionLabel="Open on Instagram"
          />
        )}
        {embedUrl && <OpenOriginalButton href={article.url} label="Open on Instagram" />}
      </div>
    )
  }

  if (platform === BookmarkPlatform.FACEBOOK) {
    const embedUrl = getFacebookEmbedUrl(article.url)
    const kindLabel =
      facebook?.kind === 'video'
        ? 'Video'
        : facebook?.kind === 'profile'
          ? 'Profile'
          : 'Post'

    return (
      <div className="mt-8 space-y-5">
        {embedUrl ? (
          <EmbedFrame
            src={embedUrl}
            title={article.title}
            minHeightClass="min-h-[480px]"
          />
        ) : (
          <PlatformCard
            kicker={`${BOOKMARK_PLATFORM_LABELS.facebook} · ${kindLabel}`}
            title={article.title || facebookFallbackTitle(article.url)}
            description={
              excerpt ||
              'Facebook blocks most in-app previews. Open the original page to view this.'
            }
            href={article.url}
            actionLabel="Open on Facebook"
          />
        )}
        {embedUrl && <OpenOriginalButton href={article.url} label="Open on Facebook" />}
      </div>
    )
  }

  if (platform === BookmarkPlatform.QUORA) {
    const kindLabel =
      quora?.kind === 'profile'
        ? 'Profile'
        : quora?.kind === 'topic'
          ? 'Topic'
          : quora?.kind === 'space'
            ? 'Space'
            : 'Question'

    return (
      <PlatformCard
        kicker={`${BOOKMARK_PLATFORM_LABELS.quora} · ${kindLabel}`}
        title={article.title || quoraFallbackTitle(article.url)}
        description={
          excerpt ||
          'Quora is login-walled. Open the original page to read the question and answers.'
        }
        href={article.url}
        actionLabel="Open on Quora"
      />
    )
  }

  if (platform === BookmarkPlatform.LINKEDIN) {
    const kindLabel =
      linkedIn?.kind === 'profile'
        ? 'Profile'
        : linkedIn?.kind === 'company'
          ? 'Company'
          : linkedIn?.kind === 'article'
            ? 'Article'
            : 'Post'

    return (
      <PlatformCard
        kicker={`${BOOKMARK_PLATFORM_LABELS.linkedin} · ${kindLabel}`}
        title={article.title || linkedInFallbackTitle(article.url)}
        description={
          excerpt ||
          'LinkedIn blocks in-app previews. Open the original page to view this profile or post.'
        }
        href={article.url}
        actionLabel="Open on LinkedIn"
      />
    )
  }

  if (platform === BookmarkPlatform.YOUTUBE) {
    return (
      <PlatformCard
        kicker={BOOKMARK_PLATFORM_LABELS.youtube}
        title={article.title}
        description={excerpt || 'Open this on YouTube to watch.'}
        href={article.url}
        actionLabel="Open on YouTube"
      />
    )
  }

  return null
}

export const hasPlatformBookmarkView = (url: string) => detectBookmarkPlatform(url) !== null
