import {
  BOOKMARK_PLATFORM_LABELS,
  BookmarkPlatform,
  detectBookmarkPlatform,
  getYouTubeThumbnailUrl,
  KnownCategorySlug,
  parseYouTubeVideo,
  type ArticleWithRelations,
} from '@gathr/shared'

export type CoverPlaceholderTheme = {
  gradient: string
  orbs: [string, string, string]
  label: string
  accent: string
}

const PLACEHOLDER_THEMES: Record<string, CoverPlaceholderTheme> = {
  [KnownCategorySlug.AI]: {
    gradient: 'linear-gradient(145deg, #1e1b4b 0%, #312e81 45%, #4c1d95 100%)',
    orbs: ['#818cf8', '#c084fc', '#6366f1'],
    label: 'AI',
    accent: '#a5b4fc',
  },
  [KnownCategorySlug.FRONTEND]: {
    gradient: 'linear-gradient(145deg, #0c4a6e 0%, #075985 45%, #1d4ed8 100%)',
    orbs: ['#38bdf8', '#60a5fa', '#22d3ee'],
    label: 'Frontend',
    accent: '#7dd3fc',
  },
  [KnownCategorySlug.BACKEND]: {
    gradient: 'linear-gradient(145deg, #064e3b 0%, #0f766e 45%, #115e59 100%)',
    orbs: ['#34d399', '#2dd4bf', '#14b8a6'],
    label: 'Backend',
    accent: '#6ee7b7',
  },
  [KnownCategorySlug.ARCHITECTURE]: {
    gradient: 'linear-gradient(145deg, #1e293b 0%, #334155 45%, #0f172a 100%)',
    orbs: ['#94a3b8', '#64748b', '#cbd5e1'],
    label: 'Architecture',
    accent: '#cbd5e1',
  },
  [KnownCategorySlug.SYSTEM_DESIGN]: {
    gradient: 'linear-gradient(145deg, #7c2d12 0%, #c2410c 45%, #991b1b 100%)',
    orbs: ['#fb923c', '#f97316', '#fbbf24'],
    label: 'System Design',
    accent: '#fdba74',
  },
  [KnownCategorySlug.STARTUPS]: {
    gradient: 'linear-gradient(145deg, #831843 0%, #be123c 45%, #c2410c 100%)',
    orbs: ['#f472b6', '#fb7185', '#fb923c'],
    label: 'Startups',
    accent: '#fda4af',
  },
  [KnownCategorySlug.PAPERS]: {
    gradient: 'linear-gradient(145deg, #312e81 0%, #4338ca 45%, #581c87 100%)',
    orbs: ['#a78bfa', '#818cf8', '#c084fc'],
    label: 'Papers',
    accent: '#c4b5fd',
  },
  [KnownCategorySlug.GENERAL]: {
    gradient: 'linear-gradient(145deg, #334155 0%, #475569 45%, #1e293b 100%)',
    orbs: ['#94a3b8', '#64748b', '#e2e8f0'],
    label: 'Tech',
    accent: '#cbd5e1',
  },
}

const BOOKMARK_PLACEHOLDER: CoverPlaceholderTheme = {
  gradient: 'linear-gradient(145deg, #451a03 0%, #92400e 45%, #b45309 100%)',
  orbs: ['#fbbf24', '#f59e0b', '#fcd34d'],
  label: 'Bookmark',
  accent: '#fde68a',
}

const PLATFORM_PLACEHOLDERS: Record<BookmarkPlatform, CoverPlaceholderTheme> = {
  youtube: {
    gradient: 'linear-gradient(145deg, #450a0a 0%, #7f1d1d 45%, #b91c1c 100%)',
    orbs: ['#f87171', '#ef4444', '#fca5a5'],
    label: 'YouTube',
    accent: '#fca5a5',
  },
  reddit: {
    gradient: 'linear-gradient(145deg, #7c2d12 0%, #c2410c 45%, #ea580c 100%)',
    orbs: ['#fb923c', '#f97316', '#fdba74'],
    label: 'Reddit',
    accent: '#fdba74',
  },
  linkedin: {
    gradient: 'linear-gradient(145deg, #0c4a6e 0%, #1d4ed8 45%, #1e3a8a 100%)',
    orbs: ['#60a5fa', '#3b82f6', '#93c5fd'],
    label: 'LinkedIn',
    accent: '#93c5fd',
  },
  twitter: {
    gradient: 'linear-gradient(145deg, #0f172a 0%, #1e293b 45%, #111827 100%)',
    orbs: ['#e5e7eb', '#9ca3af', '#f9fafb'],
    label: 'X',
    accent: '#e5e7eb',
  },
  quora: {
    gradient: 'linear-gradient(145deg, #7f1d1d 0%, #b91c1c 45%, #991b1b 100%)',
    orbs: ['#f87171', '#ef4444', '#fecaca'],
    label: 'Quora',
    accent: '#fecaca',
  },
  instagram: {
    gradient: 'linear-gradient(145deg, #831843 0%, #c2410c 45%, #7c3aed 100%)',
    orbs: ['#f472b6', '#fb923c', '#c084fc'],
    label: 'Instagram',
    accent: '#f9a8d4',
  },
  facebook: {
    gradient: 'linear-gradient(145deg, #1e3a8a 0%, #1d4ed8 45%, #1e40af 100%)',
    orbs: ['#60a5fa', '#3b82f6', '#93c5fd'],
    label: 'Facebook',
    accent: '#93c5fd',
  },
}

const unsplash = (photoId: string) =>
  `https://images.unsplash.com/${photoId}?w=1200&h=675&fit=crop&auto=format&q=80`

const COVER_IMAGES: Record<string, string[]> = {
  [KnownCategorySlug.AI]: [
    unsplash('photo-1677442136019-21780ecad995'),
    unsplash('photo-1620712943543-bcc4688e7485'),
    unsplash('photo-1485827404703-89b55fcc595e'),
    unsplash('photo-1633356122544-f134324a6cee'),
  ],
  [KnownCategorySlug.FRONTEND]: [
    unsplash('photo-1627398242454-45a1465c2479'),
    unsplash('photo-1498050108023-c5249f4df085'),
    unsplash('photo-1461749280684-dccba630e2f6'),
    unsplash('photo-1517694712202-14dd9538aa97'),
  ],
  [KnownCategorySlug.BACKEND]: [
    unsplash('photo-1558494949-ef010cbdcc31'),
    unsplash('photo-1451187580459-43490279c0fa'),
    unsplash('photo-1544197150-b99a580bb7a8'),
    unsplash('photo-1550751827-4bd374c3f58b'),
  ],
  [KnownCategorySlug.ARCHITECTURE]: [
    unsplash('photo-1486406146926-c627a92ad1ab'),
    unsplash('photo-1504384308090-c894fdcc538d'),
    unsplash('photo-1519389950473-47ba0277781c'),
    unsplash('photo-1497366216548-37526070297c'),
  ],
  [KnownCategorySlug.SYSTEM_DESIGN]: [
    unsplash('photo-1551288049-bebda4e38f71'),
    unsplash('photo-1460925895917-afdab827c52f'),
    unsplash('photo-1555949963-aa79dcee981c'),
    unsplash('photo-1555949963-ff9fe0c870eb'),
  ],
  [KnownCategorySlug.STARTUPS]: [
    unsplash('photo-1559136555-9303baea8ebd'),
    unsplash('photo-1522071820081-009f0129c71c'),
    unsplash('photo-1556761175-5973dc0f32e7'),
    unsplash('photo-1497366811353-6870744d04b2'),
  ],
  [KnownCategorySlug.PAPERS]: [
    unsplash('photo-1456513080510-7bf3a84b82f8'),
    unsplash('photo-1434030216411-0b793f4b4173'),
    unsplash('photo-1488190211105-8b0e65b80b4e'),
    unsplash('photo-1481627834876-b7833e8f5570'),
  ],
  [KnownCategorySlug.GENERAL]: [
    unsplash('photo-1518770660439-4636190af475'),
    unsplash('photo-1516321318423-f06f85e504b3'),
    unsplash('photo-1526374965328-7f61d4dc18c5'),
    unsplash('photo-1504384764586-bb4cdc1707b0'),
    unsplash('photo-1454165804606-c3d57bc86b40'),
    unsplash('photo-1618005182384-a83a8bd57fbe'),
  ],
}

const BOOKMARK_COVERS = [
  unsplash('photo-1481627834876-b7833e8f5570'),
  unsplash('photo-1512820790803-83ca734da794'),
  unsplash('photo-1434030216411-0b793f4b4173'),
]

const ALL_UNSPLASH_COVERS = [
  ...new Set(Object.values(COVER_IMAGES).flat().concat(BOOKMARK_COVERS)),
]

export type PlaceholderMeshLayout = {
  orbOffsets: [{ top: string; left: string }, { top: string; right: string }, { bottom: string; left: string }]
  orbSizes: [string, string, string]
  watermarkRotate: number
  watermarkScale: number
}

const hashString = (value: string): number => {
  let hash = 0

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index)
    hash |= 0
  }

  return Math.abs(hash)
}

export const getDomainFromUrl = (url: string): string | null => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

export const getFaviconUrl = (url: string): string => {
  const domain = getDomainFromUrl(url)

  if (!domain) {
    return ''
  }

  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
}

export const isBookmarkArticle = (article: ArticleWithRelations): boolean =>
  article.source.type === 'MANUAL' || article.tags.includes('bookmark')

export const getCoverPlaceholderTheme = (article: ArticleWithRelations): CoverPlaceholderTheme => {
  const platform = detectBookmarkPlatform(article.url)
  if (platform) {
    return PLATFORM_PLACEHOLDERS[platform]
  }

  if (isBookmarkArticle(article)) {
    return BOOKMARK_PLACEHOLDER
  }

  return PLACEHOLDER_THEMES[article.category] ?? PLACEHOLDER_THEMES[KnownCategorySlug.GENERAL]
}

export const getPlaceholderMeshLayout = (articleId: string): PlaceholderMeshLayout => {
  const hash = hashString(articleId)

  return {
    orbOffsets: [
      { top: `${8 + (hash % 18)}%`, left: `${5 + ((hash >> 2) % 22)}%` },
      { top: `${10 + ((hash >> 4) % 20)}%`, right: `${4 + ((hash >> 6) % 18)}%` },
      { bottom: `${6 + ((hash >> 8) % 16)}%`, left: `${30 + ((hash >> 10) % 35)}%` },
    ],
    orbSizes: [
      `${52 + (hash % 28)}%`,
      `${38 + ((hash >> 3) % 24)}%`,
      `${44 + ((hash >> 5) % 20)}%`,
    ],
    watermarkRotate: -18 + (hash % 36),
    watermarkScale: 1 + (hash % 5) * 0.04,
  }
}

export const getArticleCoverImage = (article: ArticleWithRelations): string | null => {
  const explicitCover = article.coverImage?.trim()

  if (explicitCover) {
    return explicitCover
  }

  const youtube =
    parseYouTubeVideo(article.url) ??
    (article.canonicalUrl ? parseYouTubeVideo(article.canonicalUrl) : null)
  if (youtube) {
    return getYouTubeThumbnailUrl(youtube.videoId)
  }

  const pool = isBookmarkArticle(article)
    ? BOOKMARK_COVERS
    : COVER_IMAGES[article.category] ?? COVER_IMAGES[KnownCategorySlug.GENERAL]
  // Stable "random" pick from the category pool, seeded by title so similar cards stay consistent.
  const index = hashString(article.title || article.id) % pool.length

  return pool[index]
}

/** Picks a random free Unsplash cover for a category (curated, verified image set). */
export const getRandomUnsplashCover = (
  category?: string | null,
  excludeUrl?: string | null,
): string => {
  const categoryPool = COVER_IMAGES[category ?? ''] ?? COVER_IMAGES[KnownCategorySlug.GENERAL]
  const pool = categoryPool.length > 0 ? categoryPool : ALL_UNSPLASH_COVERS
  const candidates = excludeUrl ? pool.filter((url) => url !== excludeUrl) : pool
  const choices = candidates.length > 0 ? candidates : ALL_UNSPLASH_COVERS
  const index = Math.floor(Math.random() * choices.length)
  return choices[index]
}

export const getSourceLabel = (article: ArticleWithRelations, showSavedOnly: boolean): string => {
  const platform = detectBookmarkPlatform(article.url)
  if (platform) {
    return BOOKMARK_PLATFORM_LABELS[platform]
  }

  if (showSavedOnly && article.savedAt) {
    return getDomainFromUrl(article.url) ?? article.source.name
  }

  return article.source.name
}

export const getSourceInitial = (label: string): string => {
  const trimmed = label.trim()
  if (!trimmed) return '?'

  return trimmed.charAt(0).toUpperCase()
}

export const getPlaceholderTitlePreview = (title: string): string => {
  const trimmed = title.trim()
  if (trimmed.length <= 72) return trimmed

  return `${trimmed.slice(0, 69).trimEnd()}…`
}
