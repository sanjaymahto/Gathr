import { getYouTubeEmbedUrl, type YouTubeVideoRef } from '@gathr/shared'

type YouTubeEmbedProps = {
  video: YouTubeVideoRef
  title: string
}

export const YouTubeEmbed = ({ video, title }: YouTubeEmbedProps) => {
  return (
    <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-black shadow-sm">
      <div className="relative aspect-video w-full">
        <iframe
          src={getYouTubeEmbedUrl(video)}
          title={title}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </div>
  )
}
