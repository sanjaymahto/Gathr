type CategoryIconProps = {
  accent: string
  className?: string
}

export const CategoryWatermarkIcon = ({
  category,
  accent,
  className,
}: CategoryIconProps & { category: string | 'BOOKMARK' }) => {
  const props = { className, stroke: accent, fill: 'none', strokeWidth: 1.5 }

  switch (category) {
    case 'AI':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <circle cx="60" cy="28" r="8" fill={accent} stroke="none" opacity="0.9" />
          <circle cx="28" cy="72" r="7" fill={accent} stroke="none" opacity="0.7" />
          <circle cx="92" cy="72" r="7" fill={accent} stroke="none" opacity="0.7" />
          <circle cx="60" cy="92" r="6" fill={accent} stroke="none" opacity="0.55" />
          <path d="M60 36 L28 65 M60 36 L92 65 M28 72 L60 86 L92 72" strokeLinecap="round" />
          <path d="M44 52 L76 52" strokeLinecap="round" opacity="0.5" />
        </svg>
      )
    case 'FRONTEND':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <path d="M24 24 L60 96 L96 24" strokeLinejoin="round" />
          <path d="M38 58 H82" strokeLinecap="round" />
          <rect x="34" y="34" width="52" height="52" rx="8" opacity="0.35" />
        </svg>
      )
    case 'BACKEND':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <ellipse cx="60" cy="34" rx="28" ry="10" />
          <path d="M32 34 V68 C32 78 44 84 60 84 C76 84 88 78 88 68 V34" />
          <path d="M32 52 H88 M32 68 H88" strokeLinecap="round" opacity="0.55" />
        </svg>
      )
    case 'ARCHITECTURE':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <path d="M60 18 L98 38 V82 L60 102 L22 82 V38 Z" strokeLinejoin="round" />
          <path d="M60 18 V102 M22 38 L98 82 M98 38 L22 82" opacity="0.45" />
        </svg>
      )
    case 'SYSTEM_DESIGN':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <circle cx="32" cy="32" r="10" />
          <circle cx="88" cy="32" r="10" />
          <circle cx="32" cy="88" r="10" />
          <circle cx="88" cy="88" r="10" />
          <circle cx="60" cy="60" r="12" />
          <path d="M42 32 H78 M32 42 V78 M88 42 V78 M42 88 H78 M41 41 L52 52 M79 41 L68 52 M41 79 L52 68 M79 79 L68 68" strokeLinecap="round" />
        </svg>
      )
    case 'STARTUPS':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <path d="M60 22 L72 58 H96 L76 76 L84 104 L60 86 L36 104 L44 76 L24 58 H48 Z" strokeLinejoin="round" />
        </svg>
      )
    case 'PAPERS':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <path d="M34 24 H74 L86 36 V96 H34 Z" strokeLinejoin="round" />
          <path d="M74 24 V36 H86" strokeLinejoin="round" />
          <path d="M42 50 H78 M42 62 H78 M42 74 H64" strokeLinecap="round" opacity="0.65" />
        </svg>
      )
    case 'BOOKMARK':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <path d="M34 24 H86 V96 L60 78 L34 96 Z" strokeLinejoin="round" />
          <path d="M48 42 H72 M48 54 H68" strokeLinecap="round" opacity="0.55" />
        </svg>
      )
    case 'YOUTUBE':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <rect x="18" y="32" width="84" height="56" rx="14" />
          <path d="M52 46 L78 60 L52 74 Z" fill={accent} stroke="none" />
        </svg>
      )
    case 'REDDIT':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <circle cx="60" cy="64" r="28" />
          <circle cx="48" cy="58" r="5" fill={accent} stroke="none" />
          <circle cx="72" cy="58" r="5" fill={accent} stroke="none" />
          <path d="M48 74 C54 80 66 80 72 74" strokeLinecap="round" />
          <circle cx="84" cy="40" r="6" />
          <path d="M78 42 L66 30 H54" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'LINKEDIN':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <rect x="24" y="24" width="72" height="72" rx="10" />
          <path d="M42 54 V84 M42 40 V44" strokeLinecap="round" />
          <path d="M58 84 V62 C58 54 78 54 78 62 V84" strokeLinejoin="round" />
        </svg>
      )
    case 'TWITTER':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <path d="M34 34 L56 62 L34 86 H46 L64 66 L86 86 H86 L62 56 L86 34 H74 L58 52 L38 34 Z" strokeLinejoin="round" />
        </svg>
      )
    case 'QUORA':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <circle cx="58" cy="58" r="26" />
          <path d="M76 76 L90 94" strokeLinecap="round" />
        </svg>
      )
    case 'INSTAGRAM':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <rect x="28" y="28" width="64" height="64" rx="16" />
          <circle cx="60" cy="60" r="16" />
          <circle cx="78" cy="42" r="4" fill={accent} stroke="none" />
        </svg>
      )
    case 'FACEBOOK':
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <rect x="24" y="24" width="72" height="72" rx="14" />
          <path d="M66 92 V66 H78 V54 H66 V48 C66 44 68 42 74 42 H78 V32 C76 32 70 32 64 32 C52 32 46 40 46 50 V54 H38 V66 H46 V92 Z" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
          <rect x="26" y="30" width="68" height="60" rx="8" />
          <path d="M26 46 H94" strokeLinecap="round" />
          <path d="M38 58 H82 M38 70 H70" strokeLinecap="round" opacity="0.55" />
        </svg>
      )
  }
}
