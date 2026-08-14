export const BookmarkPlatform = {
  YOUTUBE: 'youtube',
  REDDIT: 'reddit',
  LINKEDIN: 'linkedin',
  TWITTER: 'twitter',
  QUORA: 'quora',
  INSTAGRAM: 'instagram',
  FACEBOOK: 'facebook',
} as const

export type BookmarkPlatform = (typeof BookmarkPlatform)[keyof typeof BookmarkPlatform]

export const BOOKMARK_PLATFORM_LABELS: Record<BookmarkPlatform, string> = {
  youtube: 'YouTube',
  reddit: 'Reddit',
  linkedin: 'LinkedIn',
  twitter: 'X',
  quora: 'Quora',
  instagram: 'Instagram',
  facebook: 'Facebook',
}

export type YouTubeVideoRef = {
  videoId: string
  startSeconds?: number
}

export type RedditPostRef = {
  subreddit: string | null
  postId: string
}

export type LinkedInRef = {
  kind: 'profile' | 'company' | 'post' | 'article' | 'other'
  slug: string | null
}

export type TwitterStatusRef = {
  tweetId: string
  handle: string | null
}

export type QuoraRef = {
  kind: 'question' | 'profile' | 'topic' | 'space' | 'other'
  slug: string | null
}

export type InstagramRef = {
  kind: 'post' | 'reel' | 'profile' | 'other'
  shortcode: string | null
  username: string | null
}

export type FacebookRef = {
  kind: 'post' | 'video' | 'profile' | 'other'
}

const YOUTUBE_ID_RE = /^[\w-]{11}$/

const hostnameOf = (url: string): string | null => {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return null
  }
}

export const detectBookmarkPlatform = (url: string): BookmarkPlatform | null => {
  const host = hostnameOf(url)
  if (!host) return null

  if (
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com' ||
    host.endsWith('.youtube.com')
  ) {
    return BookmarkPlatform.YOUTUBE
  }

  if (host === 'reddit.com' || host === 'redd.it' || host.endsWith('.reddit.com')) {
    return BookmarkPlatform.REDDIT
  }

  if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
    return BookmarkPlatform.LINKEDIN
  }

  if (host === 'x.com' || host === 'twitter.com' || host.endsWith('.twitter.com') || host.endsWith('.x.com')) {
    return BookmarkPlatform.TWITTER
  }

  if (host === 'quora.com' || host.endsWith('.quora.com')) {
    return BookmarkPlatform.QUORA
  }

  if (host === 'instagram.com' || host === 'instagr.am' || host.endsWith('.instagram.com')) {
    return BookmarkPlatform.INSTAGRAM
  }

  if (
    host === 'facebook.com' ||
    host === 'fb.com' ||
    host === 'fb.watch' ||
    host.endsWith('.facebook.com') ||
    host.endsWith('.fb.com')
  ) {
    return BookmarkPlatform.FACEBOOK
  }

  return null
}

const parseStartSeconds = (value: string | null): number | undefined => {
  if (!value) return undefined

  if (/^\d+$/.test(value)) {
    const seconds = Number(value)
    return seconds > 0 ? seconds : undefined
  }

  const match = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i)
  if (!match) return undefined

  const hours = Number(match[1] ?? 0)
  const minutes = Number(match[2] ?? 0)
  const seconds = Number(match[3] ?? 0)
  const total = hours * 3600 + minutes * 60 + seconds
  return total > 0 ? total : undefined
}

export const parseYouTubeVideo = (url: string): YouTubeVideoRef | null => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  const startSeconds = parseStartSeconds(
    parsed.searchParams.get('t') ?? parsed.searchParams.get('start'),
  )

  const withStart = (videoId: string): YouTubeVideoRef =>
    startSeconds ? { videoId, startSeconds } : { videoId }

  if (host === 'youtu.be') {
    const videoId = parsed.pathname.split('/').filter(Boolean)[0]
    return videoId && YOUTUBE_ID_RE.test(videoId) ? withStart(videoId) : null
  }

  if (
    host !== 'youtube.com' &&
    host !== 'm.youtube.com' &&
    host !== 'music.youtube.com' &&
    host !== 'youtube-nocookie.com' &&
    !host.endsWith('.youtube.com')
  ) {
    return null
  }

  const fromQuery = parsed.searchParams.get('v')
  if (fromQuery && YOUTUBE_ID_RE.test(fromQuery)) {
    return withStart(fromQuery)
  }

  const parts = parsed.pathname.split('/').filter(Boolean)
  if (
    parts.length >= 2 &&
    ['embed', 'shorts', 'live', 'v'].includes(parts[0]!.toLowerCase())
  ) {
    const videoId = parts[1]
    return videoId && YOUTUBE_ID_RE.test(videoId) ? withStart(videoId) : null
  }

  return null
}

export const getYouTubeWatchUrl = (video: YouTubeVideoRef): string => {
  const url = new URL('https://www.youtube.com/watch')
  url.searchParams.set('v', video.videoId)
  if (video.startSeconds) {
    url.searchParams.set('t', String(video.startSeconds))
  }
  return url.toString()
}

export const getYouTubeEmbedUrl = (video: YouTubeVideoRef): string => {
  const url = new URL(`https://www.youtube-nocookie.com/embed/${video.videoId}`)
  if (video.startSeconds) {
    url.searchParams.set('start', String(video.startSeconds))
  }
  return url.toString()
}

export const getYouTubeThumbnailUrl = (videoId: string): string =>
  `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`

export const parseRedditPost = (url: string): RedditPostRef | null => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  const path = parsed.pathname

  if (host === 'redd.it') {
    const postId = path.split('/').filter(Boolean)[0]
    return postId ? { subreddit: null, postId } : null
  }

  if (host !== 'reddit.com' && !host.endsWith('.reddit.com')) {
    return null
  }

  const comments = path.match(/^\/r\/([^/]+)\/comments\/([a-z0-9]+)/i)
  if (comments) {
    return { subreddit: comments[1] ?? null, postId: comments[2]! }
  }

  const bare = path.match(/^\/(?:r\/[^/]+\/)?comments\/([a-z0-9]+)/i)
  if (bare) {
    return { subreddit: null, postId: bare[1]! }
  }

  return null
}

export const parseRedditSubreddit = (url: string): string | null => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  if (host !== 'reddit.com' && !host.endsWith('.reddit.com')) return null

  const match = parsed.pathname.match(/^\/r\/([^/]+)\/?$/i)
  return match?.[1] ?? null
}

export const parseLinkedInUrl = (url: string): LinkedInRef | null => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) return null

  const parts = parsed.pathname.split('/').filter(Boolean)
  const head = parts[0]?.toLowerCase()

  if (head === 'in' || head === 'pub') {
    return { kind: 'profile', slug: parts[1] ?? null }
  }
  if (head === 'company' || head === 'school') {
    return { kind: 'company', slug: parts[1] ?? null }
  }
  if (head === 'posts' || head === 'feed') {
    return { kind: 'post', slug: null }
  }
  if (head === 'pulse' || head === 'news') {
    return { kind: 'article', slug: parts[1] ?? null }
  }

  return { kind: 'other', slug: parts[1] ?? parts[0] ?? null }
}

export const humanizeSlug = (slug: string): string => {
  const decoded = decodeURIComponent(slug)
    .replace(/[-_+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!decoded) return slug

  return decoded.replace(/\b\w/g, (char) => char.toUpperCase())
}

export const linkedInFallbackTitle = (url: string): string => {
  const parsed = parseLinkedInUrl(url)
  if (!parsed) return 'LinkedIn'

  if (parsed.kind === 'profile' && parsed.slug) {
    return `${humanizeSlug(parsed.slug)} on LinkedIn`
  }
  if (parsed.kind === 'company' && parsed.slug) {
    return `${humanizeSlug(parsed.slug)} on LinkedIn`
  }
  if (parsed.kind === 'post') return 'LinkedIn post'
  if (parsed.kind === 'article') {
    return parsed.slug ? `${humanizeSlug(parsed.slug)} · LinkedIn` : 'LinkedIn article'
  }
  return 'LinkedIn'
}

export const redditFallbackTitle = (url: string): string => {
  const post = parseRedditPost(url)
  if (post?.subreddit) return `Reddit post in r/${post.subreddit}`

  const subreddit = parseRedditSubreddit(url)
  if (subreddit) return `r/${subreddit} on Reddit`

  return 'Reddit post'
}

export const parseTwitterStatus = (url: string): TwitterStatusRef | null => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  if (
    host !== 'x.com' &&
    host !== 'twitter.com' &&
    !host.endsWith('.x.com') &&
    !host.endsWith('.twitter.com')
  ) {
    return null
  }

  const parts = parsed.pathname.split('/').filter(Boolean)
  const statusIndex = parts.findIndex((part) => part.toLowerCase() === 'status')
  if (statusIndex === -1 || !parts[statusIndex + 1]) return null

  const tweetId = parts[statusIndex + 1]!.split('?')[0] ?? ''
  if (!/^\d+$/.test(tweetId)) return null

  const handle = statusIndex > 0 && parts[0]!.toLowerCase() !== 'i' ? parts[0]! : null
  return { tweetId, handle }
}

export const getTwitterEmbedUrl = (tweetId: string): string => {
  const url = new URL('https://platform.twitter.com/embed/Tweet.html')
  url.searchParams.set('id', tweetId)
  url.searchParams.set('dnt', 'true')
  return url.toString()
}

export const twitterFallbackTitle = (url: string): string => {
  const status = parseTwitterStatus(url)
  if (status?.handle) return `Post by @${status.handle}`
  return 'Post on X'
}

export const parseQuoraUrl = (url: string): QuoraRef | null => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  if (host !== 'quora.com' && !host.endsWith('.quora.com')) return null

  const parts = parsed.pathname.split('/').filter(Boolean)
  const head = parts[0]?.toLowerCase()
  const reserved = new Set([
    'about',
    'careers',
    'login',
    'signup',
    'search',
    'explore',
    'answer',
    'answers',
  ])

  if (head === 'profile') return { kind: 'profile', slug: parts[1] ?? null }
  if (head === 'topic') return { kind: 'topic', slug: parts[1] ?? null }
  if (head === 'q') return { kind: 'space', slug: parts[1] ?? null }
  if (head === 'unanswered' && parts[1]) return { kind: 'question', slug: parts[1] }
  if (!head || reserved.has(head)) return { kind: 'other', slug: head ?? null }

  return { kind: 'question', slug: parts[0] ?? null }
}

export const quoraFallbackTitle = (url: string): string => {
  const parsed = parseQuoraUrl(url)
  if (!parsed) return 'Quora'

  if (parsed.kind === 'question' && parsed.slug) {
    return humanizeSlug(parsed.slug)
  }
  if (parsed.kind === 'profile' && parsed.slug) {
    return `${humanizeSlug(parsed.slug)} on Quora`
  }
  if (parsed.kind === 'topic' && parsed.slug) {
    return `${humanizeSlug(parsed.slug)} · Quora`
  }
  if (parsed.kind === 'space' && parsed.slug) {
    return `${humanizeSlug(parsed.slug)} on Quora`
  }
  return 'Quora'
}

export const parseInstagramUrl = (url: string): InstagramRef | null => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  if (host !== 'instagram.com' && host !== 'instagr.am' && !host.endsWith('.instagram.com')) {
    return null
  }

  const parts = parsed.pathname.split('/').filter(Boolean)
  const head = parts[0]?.toLowerCase()

  if ((head === 'p' || head === 'tv') && parts[1]) {
    return { kind: 'post', shortcode: parts[1], username: null }
  }
  if ((head === 'reel' || head === 'reels') && parts[1]) {
    return { kind: 'reel', shortcode: parts[1], username: null }
  }
  if (head === 'stories') {
    return { kind: 'other', shortcode: null, username: parts[1] ?? null }
  }
  if (head && !['explore', 'accounts', 'direct', 'legal'].includes(head)) {
    return { kind: 'profile', shortcode: null, username: parts[0] ?? null }
  }

  return { kind: 'other', shortcode: null, username: null }
}

export const getInstagramEmbedUrl = (ref: InstagramRef): string | null => {
  if (!ref.shortcode) return null
  const kind = ref.kind === 'reel' ? 'reel' : 'p'
  return `https://www.instagram.com/${kind}/${ref.shortcode}/embed`
}

export const instagramFallbackTitle = (url: string): string => {
  const parsed = parseInstagramUrl(url)
  if (parsed?.kind === 'profile' && parsed.username) {
    return `@${parsed.username} on Instagram`
  }
  if (parsed?.kind === 'reel') return 'Instagram reel'
  if (parsed?.kind === 'post') return 'Instagram post'
  return 'Instagram'
}

export const parseFacebookUrl = (url: string): FacebookRef | null => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
  if (
    host !== 'facebook.com' &&
    host !== 'fb.com' &&
    host !== 'fb.watch' &&
    !host.endsWith('.facebook.com') &&
    !host.endsWith('.fb.com')
  ) {
    return null
  }

  if (host === 'fb.watch') return { kind: 'video' }

  const path = parsed.pathname.toLowerCase()
  if (
    path.includes('/watch') ||
    path.includes('/reel') ||
    path.includes('/videos/') ||
    parsed.searchParams.has('v')
  ) {
    return { kind: 'video' }
  }
  if (
    path.includes('/posts/') ||
    path.includes('/permalink') ||
    path.includes('/story.php') ||
    path.includes('/photo') ||
    path.includes('/share/')
  ) {
    return { kind: 'post' }
  }

  const parts = parsed.pathname.split('/').filter(Boolean)
  if (parts.length === 1) return { kind: 'profile' }

  return { kind: 'other' }
}

export const getFacebookEmbedUrl = (url: string): string | null => {
  const parsed = parseFacebookUrl(url)
  if (!parsed || parsed.kind === 'profile' || parsed.kind === 'other') return null

  const endpoint =
    parsed.kind === 'video'
      ? 'https://www.facebook.com/plugins/video.php'
      : 'https://www.facebook.com/plugins/post.php'
  const embed = new URL(endpoint)
  embed.searchParams.set('href', url)
  embed.searchParams.set('show_text', 'true')
  embed.searchParams.set('width', '550')
  return embed.toString()
}

export const facebookFallbackTitle = (url: string): string => {
  const parsed = parseFacebookUrl(url)
  if (parsed?.kind === 'video') return 'Facebook video'
  if (parsed?.kind === 'post') return 'Facebook post'

  try {
    const slug = new URL(url).pathname.split('/').filter(Boolean)[0]
    if (slug && !['watch', 'reel', 'share', 'photo.php', 'permalink.php'].includes(slug.toLowerCase())) {
      return `${humanizeSlug(slug)} on Facebook`
    }
  } catch {
    // fall through
  }

  return 'Facebook'
}
