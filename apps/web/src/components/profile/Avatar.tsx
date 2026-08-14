import { cn } from '../../lib/utils'

const SIZE_CLASSES = {
  xs: 'h-4 w-4 text-[10px]',
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-16 w-16 text-xl',
} as const

type AvatarProps = {
  name: string
  avatarUrl?: string | null
  size?: keyof typeof SIZE_CLASSES
  className?: string
}

export const Avatar = ({ name, avatarUrl, size = 'md', className }: AvatarProps) => {
  const initial = (name.trim().charAt(0) || '?').toUpperCase()

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt=""
        className={cn(
          'shrink-0 rounded-full object-cover',
          SIZE_CLASSES[size],
          className,
        )}
      />
    )
  }

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-surface-muted font-semibold text-accent',
        SIZE_CLASSES[size],
        className,
      )}
      aria-hidden="true"
    >
      {initial}
    </span>
  )
}
