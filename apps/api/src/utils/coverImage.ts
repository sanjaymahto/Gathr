/** Extract usable cover image URLs from RSS items and HTML. */

const TRACKING_OR_ICON_RE =
  /(?:pixel|spacer|tracking|1x1|favicon|emoji|badge|avatar|logo|sprite|icon[-_/]|\/icons?\/)/i

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif)(?:$|[?#])/i

type MediaAttrs = {
  url?: string
  type?: string
  medium?: string
  width?: string | number
  height?: string | number
}

type MediaNode =
  | string
  | MediaAttrs
  | {
      $?: MediaAttrs
      url?: string
    }

export type RssCoverSource = {
  link?: string
  content?: string
  'content:encoded'?: string
  enclosure?: { url?: string; type?: string }
  'media:content'?: MediaNode | MediaNode[]
  'media:thumbnail'?: MediaNode | MediaNode[]
  itunes?: { image?: string }
}

const asAbsoluteUrl = (raw: string, baseUrl?: string): string | null => {
  const trimmed = raw.trim()
  if (!trimmed) return null

  try {
    return new URL(trimmed, baseUrl).toString()
  } catch {
    return null
  }
}

const looksLikeImageUrl = (url: string, mimeType?: string): boolean => {
  if (mimeType?.startsWith('image/')) return true
  if (IMAGE_EXT_RE.test(url)) return true
  // Many CDNs omit extensions (Cloudinary, Substack CDN, etc.)
  if (/\/(?:image|img|media|uploads?|photos?|cdn)\b/i.test(url)) return true
  return false
}

const isUsableCoverUrl = (
  url: string,
  mimeType?: string,
  width?: number,
  height?: number,
): boolean => {
  if (!/^https?:\/\//i.test(url)) return false
  if (TRACKING_OR_ICON_RE.test(url)) return false
  if (width !== undefined && width > 0 && width < 64) return false
  if (height !== undefined && height > 0 && height < 64) return false
  return looksLikeImageUrl(url, mimeType)
}

const parseDimension = (value: string | number | undefined): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number.parseInt(value, 10)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

const mediaAttrs = (node: MediaNode | undefined): MediaAttrs | null => {
  if (!node) return null
  if (typeof node === 'string') return { url: node }
  if (typeof node !== 'object') return null

  if ('$' in node && node.$) return node.$
  return {
    url: 'url' in node ? node.url : undefined,
    type: 'type' in node ? (node as MediaAttrs).type : undefined,
    medium: 'medium' in node ? (node as MediaAttrs).medium : undefined,
    width: 'width' in node ? (node as MediaAttrs).width : undefined,
    height: 'height' in node ? (node as MediaAttrs).height : undefined,
  }
}

const firstMediaUrl = (
  value: MediaNode | MediaNode[] | undefined,
  baseUrl?: string,
): string | null => {
  const nodes = Array.isArray(value) ? value : value ? [value] : []

  for (const node of nodes) {
    const attrs = mediaAttrs(node)
    if (!attrs?.url) continue

    const absolute = asAbsoluteUrl(attrs.url, baseUrl)
    if (!absolute) continue

    const medium = attrs.medium?.toLowerCase()
    if (medium && medium !== 'image') continue

    const mime = attrs.type
    if (mime && !mime.startsWith('image/') && medium !== 'image') continue

    if (
      isUsableCoverUrl(
        absolute,
        mime,
        parseDimension(attrs.width),
        parseDimension(attrs.height),
      )
    ) {
      return absolute
    }
  }

  return null
}

export const extractCoverImageFromHtml = (
  html: string | null | undefined,
  baseUrl?: string,
): string | null => {
  if (!html?.trim()) return null

  const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i)
  if (!imgMatch?.[1]) return null

  const absolute = asAbsoluteUrl(imgMatch[1], baseUrl)
  if (!absolute || !isUsableCoverUrl(absolute)) return null

  return absolute
}

export const extractCoverImageFromRssItem = (item: RssCoverSource): string | null => {
  const baseUrl = item.link

  const fromThumbnail = firstMediaUrl(item['media:thumbnail'], baseUrl)
  if (fromThumbnail) return fromThumbnail

  const fromMedia = firstMediaUrl(item['media:content'], baseUrl)
  if (fromMedia) return fromMedia

  const enclosureUrl = item.enclosure?.url
  if (enclosureUrl) {
    const absolute = asAbsoluteUrl(enclosureUrl, baseUrl)
    if (absolute && isUsableCoverUrl(absolute, item.enclosure?.type)) {
      return absolute
    }
  }

  if (item.itunes?.image) {
    const absolute = asAbsoluteUrl(item.itunes.image, baseUrl)
    if (absolute && isUsableCoverUrl(absolute)) return absolute
  }

  const html = item['content:encoded'] ?? item.content
  return extractCoverImageFromHtml(html, baseUrl)
}
