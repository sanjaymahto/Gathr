import { useId, useState } from 'react'
import { detectBookmarkPlatform, type ArticleWithRelations } from '@gathr/shared'
import {
  getCoverPlaceholderTheme,
  getFaviconUrl,
  getPlaceholderMeshLayout,
  getPlaceholderTitlePreview,
  getSourceInitial,
  getSourceLabel,
  isBookmarkArticle,
} from '../../lib/articleMedia'
import { CategoryWatermarkIcon } from './CoverPlaceholderIcons'

type ArticleCoverPlaceholderProps = {
  article: ArticleWithRelations
  showSavedOnly: boolean
}

const NoiseOverlay = ({ patternId }: { patternId: string }) => (
  <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.18]" aria-hidden="true">
    <filter id={`${patternId}-noise`}>
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" stitchTiles="stitch" />
    </filter>
    <rect width="100%" height="100%" filter={`url(#${patternId}-noise)`} opacity="0.35" />
  </svg>
)

export const ArticleCoverPlaceholder = ({
  article,
  showSavedOnly,
}: ArticleCoverPlaceholderProps) => {
  const patternId = useId().replace(/:/g, '')
  const theme = getCoverPlaceholderTheme(article)
  const layout = getPlaceholderMeshLayout(article.id)
  const sourceLabel = getSourceLabel(article, showSavedOnly)
  const faviconUrl = getFaviconUrl(article.url)
  const titlePreview = getPlaceholderTitlePreview(article.title)
  const [faviconFailed, setFaviconFailed] = useState(false)

  const showFavicon = Boolean(faviconUrl) && !faviconFailed
  const categoryKey = isBookmarkArticle(article)
    ? detectBookmarkPlatform(article.url)?.toUpperCase() ?? 'BOOKMARK'
    : article.category

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: theme.gradient }}
      role="img"
      aria-label={`${theme.label} article placeholder for ${article.title}`}
    >
      <div
        className="absolute rounded-full blur-3xl opacity-50"
        style={{
          backgroundColor: theme.orbs[0],
          width: layout.orbSizes[0],
          height: layout.orbSizes[0],
          ...layout.orbOffsets[0],
        }}
      />
      <div
        className="absolute rounded-full blur-3xl opacity-40"
        style={{
          backgroundColor: theme.orbs[1],
          width: layout.orbSizes[1],
          height: layout.orbSizes[1],
          ...layout.orbOffsets[1],
        }}
      />
      <div
        className="absolute rounded-full blur-2xl opacity-35"
        style={{
          backgroundColor: theme.orbs[2],
          width: layout.orbSizes[2],
          height: layout.orbSizes[2],
          ...layout.orbOffsets[2],
        }}
      />

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)',
          backgroundSize: '18px 18px',
        }}
      />

      <NoiseOverlay patternId={patternId} />

      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{
          transform: `rotate(${layout.watermarkRotate}deg) scale(${layout.watermarkScale})`,
        }}
      >
        <CategoryWatermarkIcon
          category={categoryKey}
          accent={theme.accent}
          className="h-[70%] w-[70%] opacity-[0.22]"
        />
      </div>

      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
        <span className="rounded-full border border-white/15 bg-black/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/90 backdrop-blur-md">
          {theme.label}
        </span>
        <span className="max-w-[55%] truncate rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-[10px] font-medium text-white/80 backdrop-blur-md">
          {sourceLabel}
        </span>
      </div>

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative">
          <div
            className="absolute inset-0 scale-110 rounded-[1.35rem] blur-xl"
            style={{ backgroundColor: `${theme.accent}55` }}
          />
          <div className="relative flex h-[4.75rem] w-[4.75rem] items-center justify-center rounded-[1.35rem] border border-white/25 bg-white/12 shadow-[0_12px_40px_rgba(0,0,0,0.28)] backdrop-blur-xl">
            {showFavicon ? (
              <img
                src={faviconUrl}
                alt=""
                width={44}
                height={44}
                className="h-11 w-11 rounded-xl bg-white/90 p-1.5 object-contain shadow-sm"
                onError={() => setFaviconFailed(true)}
              />
            ) : (
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold text-white shadow-sm"
                style={{ backgroundColor: `${theme.accent}33` }}
              >
                {getSourceInitial(sourceLabel)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 pb-3 pt-12">
        <p className="line-clamp-2 text-left text-xs font-medium leading-snug text-white/95">
          {titlePreview}
        </p>
      </div>

      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/10" />
    </div>
  )
}
