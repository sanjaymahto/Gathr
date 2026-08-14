export type UnsplashPhoto = {
  id: string
  description: string | null
  altDescription: string | null
  width: number
  height: number
  color: string | null
  /** Hotlink URL sized for article covers */
  url: string
  /** Smaller preview for the picker grid */
  thumbUrl: string
  downloadLocation: string
  photographer: {
    name: string
    username: string
    profileUrl: string
  }
}

export type UnsplashSearchResult = {
  total: number
  totalPages: number
  page: number
  perPage: number
  results: UnsplashPhoto[]
}
