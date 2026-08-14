type GathrLogoProps = {
  className?: string
  title?: string
}

/** Hub + connected nodes — gather articles, your space, and groups. */
export const GathrLogo = ({ className = 'h-8 w-8', title = 'Gathr' }: GathrLogoProps) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    role="img"
    aria-label={title}
  >
    <title>{title}</title>
    <rect width="32" height="32" rx="9" className="fill-accent" />
    <g className="stroke-on-accent" strokeWidth="1.6" strokeLinecap="round">
      <line x1="16" y1="16" x2="16" y2="8.2" />
      <line x1="16" y1="16" x2="22.8" y2="11.2" />
      <line x1="16" y1="16" x2="22.8" y2="20.8" />
      <line x1="16" y1="16" x2="16" y2="23.8" />
      <line x1="16" y1="16" x2="9.2" y2="20.8" />
      <line x1="16" y1="16" x2="9.2" y2="11.2" />
    </g>
    <circle cx="16" cy="16" r="3.1" className="fill-on-accent" />
    <circle cx="16" cy="7.2" r="1.55" className="fill-on-accent" />
    <circle cx="23.6" cy="10.6" r="1.55" className="fill-on-accent" />
    <circle cx="23.6" cy="21.4" r="1.55" className="fill-on-accent" />
    <circle cx="16" cy="24.8" r="1.55" className="fill-on-accent" />
    <circle cx="8.4" cy="21.4" r="1.55" className="fill-on-accent" />
    <circle cx="8.4" cy="10.6" r="1.55" className="fill-on-accent" />
  </svg>
)
