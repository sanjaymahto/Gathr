import {
  BookmarkPlatform,
  detectBookmarkPlatform,
  facebookFallbackTitle,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  humanizeSlug,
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
  redditFallbackTitle,
  twitterFallbackTitle,
  type NormalizedArticle,
} from '@gathr/shared'
import { ArticleExtractorService } from '../SourceDetectorService'

const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

type YouTubeOEmbed = {
  title?: string
  author_name?: string
  thumbnail_url?: string
}

type TwitterOEmbed = {
  author_name?: string
  author_url?: string
  html?: string
}

type RedditPostData = {
  title?: string
  selftext?: string
  author?: string
  subreddit?: string
  created_utc?: number
  permalink?: string
  url?: string
  is_self?: boolean
  thumbnail?: string
  preview?: {
    images?: Array<{
      source?: { url?: string }
    }>
  }
}

type RedditListing = {
  data?: {
    children?: Array<{
      data?: RedditPostData
    }>
  }
}

const decodeHtml = (value: string) =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")

const isJunkFallbackTitle = (
  title: string,
  url: string,
  platform: BookmarkPlatform,
) => {
  const trimmed = title.trim()
  if (!trimmed) return true

  const normalized = trimmed.toLowerCase()
  const genericJunk = new Set([
    'watch',
    'shorts',
    'live',
    'embed',
    'comments',
    'linkedin',
    'reddit',
    'youtube',
    'in',
    'posts',
    'pulse',
    'feed',
    'status',
    'share',
    'reel',
    'reels',
    'instagram',
    'facebook',
    'twitter',
    'quora',
  ])
  if (genericJunk.has(normalized)) return true

  if (platform === BookmarkPlatform.REDDIT) {
    const subreddit = parseRedditSubreddit(url)
    if (subreddit && normalized === subreddit.toLowerCase()) return true
  }

  if (platform === BookmarkPlatform.LINKEDIN) {
    const slug = parseLinkedInUrl(url)?.slug
    if (!slug) return false
    return (
      normalized === slug.toLowerCase() ||
      normalized === humanizeSlug(slug).toLowerCase()
    )
  }

  if (platform === BookmarkPlatform.TWITTER) {
    const handle = parseTwitterStatus(url)?.handle
    return Boolean(handle && (normalized === handle.toLowerCase() || normalized === `@${handle.toLowerCase()}`))
  }

  if (platform === BookmarkPlatform.QUORA) {
    const slug = parseQuoraUrl(url)?.slug
    if (!slug) return false
    return normalized === slug.toLowerCase()
  }

  if (platform === BookmarkPlatform.INSTAGRAM) {
    const username = parseInstagramUrl(url)?.username
    return Boolean(username && normalized === username.toLowerCase())
  }

  if (platform === BookmarkPlatform.FACEBOOK) {
    return parseFacebookUrl(url)?.kind !== 'other' && trimmed.length < 24
  }

  return false
}

const withPlatformTag = (
  article: NormalizedArticle,
  platform: BookmarkPlatform,
): NormalizedArticle => ({
  ...article,
  tags: [...new Set([...(article.tags ?? []).filter((tag) => tag !== 'bookmark'), 'bookmark', platform])],
})

const fetchJson = async <T>(url: string): Promise<T | null> => {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'application/json',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
    })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  }
}

const stripHtml = (html: string) =>
  decodeHtml(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  )

const extractTwitter = async (url: string): Promise<NormalizedArticle | null> => {
  const status = parseTwitterStatus(url)
  if (!status) return null

  const canonical = status.handle
    ? `https://x.com/${status.handle}/status/${status.tweetId}`
    : `https://x.com/i/status/${status.tweetId}`
  const oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(canonical)}&omit_script=true`

  const oembed = await fetchJson<TwitterOEmbed>(oembedUrl)
  const text = oembed?.html ? stripHtml(oembed.html) : ''
  const author = oembed?.author_name?.trim()
  const handle = status.handle

  if (!oembed && !text) return null

  return {
    title: author ? `Post by ${author}` : twitterFallbackTitle(canonical),
    url: canonical,
    canonicalUrl: canonical,
    excerpt: text.slice(0, 400) || (handle ? `Post by @${handle}` : 'Post on X'),
    content: text || undefined,
    author: author || (handle ? `@${handle}` : undefined),
    publishedAt: new Date(),
    tags: ['bookmark', BookmarkPlatform.TWITTER],
  }
}

const extractYouTube = async (
  url: string,
  extractor: ArticleExtractorService,
): Promise<NormalizedArticle | null> => {
  const video = parseYouTubeVideo(url)
  if (!video) return null

  const watchUrl = getYouTubeWatchUrl(video)
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`

  const [oembed, og] = await Promise.all([
    fetchJson<YouTubeOEmbed>(oembedUrl),
    extractor.extractFromUrl(watchUrl),
  ])

  const title = oembed?.title?.trim() || og?.title
  if (!title && !oembed && !og) {
    return {
      title: 'YouTube video',
      url: watchUrl,
      canonicalUrl: watchUrl,
      excerpt: 'Watch on YouTube',
      coverImage: getYouTubeThumbnailUrl(video.videoId),
      publishedAt: new Date(),
      tags: ['bookmark', BookmarkPlatform.YOUTUBE],
    }
  }

  return {
    title: title || 'YouTube video',
    url: watchUrl,
    canonicalUrl: watchUrl,
    excerpt:
      og?.excerpt ||
      (oembed?.author_name ? `YouTube video by ${oembed.author_name}` : 'Watch on YouTube'),
    coverImage:
      oembed?.thumbnail_url || og?.coverImage || getYouTubeThumbnailUrl(video.videoId),
    author: oembed?.author_name?.trim() || og?.author,
    publishedAt: og?.publishedAt ?? new Date(),
    tags: ['bookmark', BookmarkPlatform.YOUTUBE],
  }
}

const redditCoverImage = (post: RedditPostData | undefined) => {
  const preview = post?.preview?.images?.[0]?.source?.url
  if (preview) return decodeHtml(preview)

  const thumbnail = post?.thumbnail
  if (thumbnail && /^https?:\/\//i.test(thumbnail)) return thumbnail

  return undefined
}

const extractReddit = async (url: string): Promise<NormalizedArticle | null> => {
  const postRef = parseRedditPost(url)
  if (!postRef) return null

  const jsonUrl = `https://www.reddit.com/comments/${postRef.postId}.json?raw_json=1`
  const payload = await fetchJson<RedditListing[]>(jsonUrl)
  const post = payload?.[0]?.data?.children?.[0]?.data
  if (!post?.title) return null

  const permalink = post.permalink
    ? `https://www.reddit.com${post.permalink}`
    : url
  const subreddit = post.subreddit || postRef.subreddit
  const selftext = post.selftext?.trim()
  const outbound = !post.is_self && post.url && !/reddit\.com/i.test(post.url) ? post.url : null
  const content = selftext || (outbound ? `[Open linked URL](${outbound})` : undefined)

  return {
    title: post.title.trim(),
    url: permalink,
    canonicalUrl: permalink,
    excerpt: selftext
      ? selftext.slice(0, 400)
      : subreddit
        ? `Posted in r/${subreddit}`
        : 'Reddit post',
    content,
    coverImage: redditCoverImage(post),
    author: post.author && post.author !== '[deleted]' ? post.author : undefined,
    publishedAt: post.created_utc ? new Date(post.created_utc * 1000) : new Date(),
    tags: [
      'bookmark',
      BookmarkPlatform.REDDIT,
      ...(subreddit ? [`r/${subreddit}`] : []),
    ],
  }
}

const enrichGeneric = (
  article: NormalizedArticle,
  url: string,
  platform: BookmarkPlatform,
): NormalizedArticle => {
  const tagged = withPlatformTag(article, platform)
  if (!isJunkFallbackTitle(tagged.title, url, platform)) return tagged

  if (platform === BookmarkPlatform.YOUTUBE) {
    const video = parseYouTubeVideo(url)
    return {
      ...tagged,
      title: 'YouTube video',
      coverImage: tagged.coverImage ?? (video ? getYouTubeThumbnailUrl(video.videoId) : undefined),
      excerpt: tagged.excerpt || 'Watch on YouTube',
    }
  }

  if (platform === BookmarkPlatform.REDDIT) {
    const subreddit = parseRedditPost(url)?.subreddit ?? parseRedditSubreddit(url)
    return {
      ...tagged,
      title: redditFallbackTitle(url),
      excerpt: tagged.excerpt || (subreddit ? `r/${subreddit}` : 'Reddit'),
    }
  }

  if (platform === BookmarkPlatform.LINKEDIN) {
    const linkedIn = parseLinkedInUrl(url)
    return {
      ...tagged,
      title: linkedInFallbackTitle(url),
      excerpt:
        tagged.excerpt ||
        (linkedIn?.kind === 'profile'
          ? 'LinkedIn profile'
          : linkedIn?.kind === 'company'
            ? 'LinkedIn company page'
            : 'Open on LinkedIn'),
      author: tagged.author || (linkedIn?.slug ? humanizeSlug(linkedIn.slug) : undefined),
    }
  }

  if (platform === BookmarkPlatform.TWITTER) {
    const status = parseTwitterStatus(url)
    return {
      ...tagged,
      title: twitterFallbackTitle(url),
      excerpt: tagged.excerpt || 'Open this post on X',
      author: tagged.author || (status?.handle ? `@${status.handle}` : undefined),
    }
  }

  if (platform === BookmarkPlatform.QUORA) {
    const quora = parseQuoraUrl(url)
    return {
      ...tagged,
      title: quoraFallbackTitle(url),
      excerpt:
        tagged.excerpt ||
        (quora?.kind === 'profile' ? 'Quora profile' : 'Open this on Quora'),
    }
  }

  if (platform === BookmarkPlatform.INSTAGRAM) {
    return {
      ...tagged,
      title: instagramFallbackTitle(url),
      excerpt: tagged.excerpt || 'Open this on Instagram',
    }
  }

  if (platform === BookmarkPlatform.FACEBOOK) {
    return {
      ...tagged,
      title: facebookFallbackTitle(url),
      excerpt: tagged.excerpt || 'Open this on Facebook',
    }
  }

  return tagged
}

export const extractBookmarkFromUrl = async (
  url: string,
  extractor: ArticleExtractorService,
): Promise<NormalizedArticle> => {
  const platform = detectBookmarkPlatform(url)

  if (platform === BookmarkPlatform.YOUTUBE) {
    const youtube = await extractYouTube(url, extractor)
    if (youtube) return youtube
  }

  if (platform === BookmarkPlatform.REDDIT) {
    const reddit = await extractReddit(url)
    if (reddit) return reddit
  }

  if (platform === BookmarkPlatform.TWITTER) {
    const twitter = await extractTwitter(url)
    if (twitter) return twitter
  }

  const generic =
    (await extractor.extractFromUrl(url)) ?? extractor.createFallbackFromUrl(url)

  if (!platform) return generic

  return enrichGeneric(generic, url, platform)
}
