import type { UnsplashPhoto, UnsplashSearchResult } from '@gathr/shared'
import { env } from '../config/env'
import { AppError } from '../utils/errors'

type UnsplashApiUser = {
  name?: string
  username?: string
  links?: { html?: string }
}

type UnsplashApiPhoto = {
  id: string
  description?: string | null
  alt_description?: string | null
  width: number
  height: number
  color?: string | null
  urls?: {
    raw?: string
    regular?: string
    small?: string
    thumb?: string
  }
  links?: {
    download_location?: string
    html?: string
  }
  user?: UnsplashApiUser
}

type UnsplashApiSearchResponse = {
  total: number
  total_pages: number
  results: UnsplashApiPhoto[]
}

const COVER_WIDTH = 1200
const COVER_HEIGHT = 675
const THUMB_WIDTH = 400

const mapPhoto = (photo: UnsplashApiPhoto): UnsplashPhoto | null => {
  const raw = photo.urls?.raw
  const regular = photo.urls?.regular
  const small = photo.urls?.small
  const thumb = photo.urls?.thumb
  const downloadLocation = photo.links?.download_location

  if (!downloadLocation || (!raw && !regular)) {
    return null
  }

  const base = raw ?? regular!
  const url = raw
    ? `${raw}&w=${COVER_WIDTH}&h=${COVER_HEIGHT}&fit=crop&auto=format&q=80`
    : regular!
  const thumbUrl = raw
    ? `${raw}&w=${THUMB_WIDTH}&fit=crop&auto=format&q=60`
    : small ?? thumb ?? regular ?? base

  const username = photo.user?.username ?? 'unsplash'
  const name = photo.user?.name?.trim() || username

  return {
    id: photo.id,
    description: photo.description ?? null,
    altDescription: photo.alt_description ?? null,
    width: photo.width,
    height: photo.height,
    color: photo.color ?? null,
    url,
    thumbUrl,
    downloadLocation,
    photographer: {
      name,
      username,
      profileUrl: photo.user?.links?.html ?? `https://unsplash.com/@${username}`,
    },
  }
}

class UnsplashService {
  private ensureConfigured() {
    if (!env.unsplashAccessKey) {
      throw new AppError(
        'UNSPLASH_NOT_CONFIGURED',
        'Unsplash search is not configured. Add UNSPLASH_ACCESS_KEY to your environment.',
        503,
      )
    }
  }

  private async unsplashFetch(path: string, init?: RequestInit) {
    this.ensureConfigured()

    const response = await fetch(`https://api.unsplash.com${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        Authorization: `Client-ID ${env.unsplashAccessKey}`,
        'Accept-Version': 'v1',
        ...(init?.headers ?? {}),
      },
    })

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new AppError('UNSPLASH_UNAUTHORIZED', 'Unsplash API key is invalid', 502)
      }
      if (response.status === 429) {
        throw new AppError('UNSPLASH_RATE_LIMITED', 'Unsplash rate limit reached. Try again shortly.', 429)
      }
      throw new AppError('UNSPLASH_ERROR', 'Could not reach Unsplash. Please try again.', 502)
    }

    return response
  }

  async search(query: string, page = 1, perPage = 20): Promise<UnsplashSearchResult> {
    const trimmed = query.trim()
    if (!trimmed) {
      throw new AppError('VALIDATION_ERROR', 'Search query is required', 400)
    }

    const safePage = Math.max(1, Math.floor(page))
    const safePerPage = Math.min(30, Math.max(1, Math.floor(perPage)))

    const params = new URLSearchParams({
      query: trimmed,
      page: String(safePage),
      per_page: String(safePerPage),
      orientation: 'landscape',
      content_filter: 'high',
    })

    const response = await this.unsplashFetch(`/search/photos?${params.toString()}`)
    const payload = (await response.json()) as UnsplashApiSearchResponse

    const results = (payload.results ?? [])
      .map(mapPhoto)
      .filter((photo): photo is UnsplashPhoto => photo !== null)

    return {
      total: payload.total ?? results.length,
      totalPages: payload.total_pages ?? 1,
      page: safePage,
      perPage: safePerPage,
      results,
    }
  }

  /** Required by Unsplash API guidelines when a photo is selected for use. */
  async trackDownload(downloadLocation: string): Promise<void> {
    this.ensureConfigured()

    let parsed: URL
    try {
      parsed = new URL(downloadLocation)
    } catch {
      throw new AppError('VALIDATION_ERROR', 'Invalid download location', 400)
    }

    if (parsed.hostname !== 'api.unsplash.com') {
      throw new AppError('VALIDATION_ERROR', 'Invalid download location', 400)
    }

    await this.unsplashFetch(`${parsed.pathname}${parsed.search}`)
  }
}

export const unsplashService = new UnsplashService()
