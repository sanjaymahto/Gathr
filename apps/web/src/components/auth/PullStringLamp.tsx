type PullStringLampProps = {
  lit: boolean
  pulling: boolean
  onPull: () => void
}

export const PullStringLamp = ({ lit, pulling, onPull }: PullStringLampProps) => {
  return (
    <div className="pull-lamp" data-lit={lit} data-pulling={pulling}>
      <div className="pull-lamp__halo" aria-hidden="true" />
      <svg
        className="pull-lamp__svg"
        viewBox="0 0 120 230"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="glassOff" cx="32%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#9a96a8" stopOpacity="0.55" />
            <stop offset="35%" stopColor="#5c586c" stopOpacity="0.75" />
            <stop offset="75%" stopColor="#2e2b3a" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#1a1824" stopOpacity="0.95" />
          </radialGradient>

          <radialGradient id="glassOn" cx="32%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#fffef5" stopOpacity="0.95" />
            <stop offset="25%" stopColor="#fff3c4" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#fcd34d" stopOpacity="0.85" />
            <stop offset="85%" stopColor="#f59e0b" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#d97706" stopOpacity="0.75" />
          </radialGradient>

          <radialGradient id="innerGlow" cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.9" />
            <stop offset="40%" stopColor="#fde68a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="outerAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.55" />
            <stop offset="40%" stopColor="#fbbf24" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="holderMetal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#3a3648" />
            <stop offset="25%" stopColor="#8b8498" />
            <stop offset="50%" stopColor="#c4bdd0" />
            <stop offset="75%" stopColor="#6e677c" />
            <stop offset="100%" stopColor="#3a3648" />
          </linearGradient>

          <linearGradient id="holderSide" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a8a0b4" />
            <stop offset="100%" stopColor="#3f3b4e" />
          </linearGradient>

          <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e8d5a3" />
            <stop offset="30%" stopColor="#c9a227" />
            <stop offset="70%" stopColor="#8a7020" />
            <stop offset="100%" stopColor="#5c4a18" />
          </linearGradient>

          <linearGradient id="brassShine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5c4a18" />
            <stop offset="35%" stopColor="#e8d5a3" />
            <stop offset="55%" stopColor="#f5e6b8" />
            <stop offset="75%" stopColor="#a88420" />
            <stop offset="100%" stopColor="#5c4a18" />
          </linearGradient>

          <linearGradient id="canopy" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7a7388" />
            <stop offset="100%" stopColor="#2e2b3a" />
          </linearGradient>

          <linearGradient id="threadGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f4f4f5" />
            <stop offset="50%" stopColor="#d4d4d8" />
            <stop offset="100%" stopColor="#a1a1aa" />
          </linearGradient>

          <filter id="softBlur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
        </defs>

        {/* Small ceiling mount */}
        <ellipse cx="60" cy="4" rx="14" ry="4" fill="url(#canopy)" />
        <ellipse cx="60" cy="2.5" rx="10" ry="2.2" fill="#9a93a8" opacity="0.4" />
        <rect x="56" y="5" width="8" height="5" rx="1" fill="#5a5468" />

        {/* Thin hanging thread — match holder metal */}
        <line
          className="pull-lamp__thread"
          x1="60"
          y1="10"
          x2="60"
          y2="52"
          stroke="#6e677c"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <line
          className="pull-lamp__thread"
          x1="60"
          y1="10"
          x2="60"
          y2="52"
          stroke="#a8a0b4"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Tiny thread knot / eyelet into holder */}
        <circle cx="60" cy="52" r="2.8" fill="#6e677c" />
        <circle cx="60" cy="52" r="1.4" fill="#a8a0b4" />

        {/* Hanging assembly (gentle sway) */}
        <g className="pull-lamp__hang">
          {/* Soft outer light spill */}
          <ellipse
            className="pull-lamp__glow"
            cx="60"
            cy="148"
            rx="48"
            ry="52"
            fill="url(#outerAura)"
            filter="url(#softBlur)"
          />

          {/* Holder cup */}
          <path
            d="M42 50
               C40 50 38 54 38 58
               L38 70
               C38 76 44 80 50 80
               L70 80
               C76 80 82 76 82 70
               L82 58
               C82 54 80 50 78 50
               Z"
            fill="url(#holderSide)"
          />
          <path
            d="M40 56 C42 54 50 52 60 52 C70 52 78 54 80 56"
            stroke="#d4cfe0"
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity="0.45"
          />
          <ellipse cx="60" cy="80" rx="20" ry="4.5" fill="url(#holderMetal)" />
          <ellipse cx="60" cy="78.5" rx="16" ry="2.8" fill="#2a2736" />

          {/* Brass screw base */}
          <g className="pull-lamp__base">
            <rect x="50" y="78" width="20" height="3.5" rx="0.7" fill="url(#brassShine)" />
            <rect x="49" y="82.5" width="22" height="3" rx="0.5" fill="url(#brass)" />
            <rect x="48" y="86.5" width="24" height="3" rx="0.5" fill="url(#brassShine)" />
            <rect x="47" y="90.5" width="26" height="3" rx="0.5" fill="url(#brass)" />
            <rect x="46" y="94.5" width="28" height="4.5" rx="1" fill="url(#brassShine)" />
            <line x1="48" y1="84" x2="72" y2="84" stroke="#5c4a18" strokeWidth="0.55" opacity="0.5" />
            <line x1="47" y1="88" x2="73" y2="88" stroke="#5c4a18" strokeWidth="0.55" opacity="0.5" />
            <line x1="47" y1="92" x2="73" y2="92" stroke="#5c4a18" strokeWidth="0.55" opacity="0.5" />
          </g>

          {/* Glass neck */}
          <path className="pull-lamp__neck" d="M48 99 L48 108 L72 108 L72 99 Z" opacity="0.85" />

          {/* Main pear glass */}
          <path
            className="pull-lamp__bulb"
            d="M48 106
               C34 114 26 128 26 144
               C26 168 40 188 60 188
               C80 188 94 168 94 144
               C94 128 86 114 72 106
               Z"
          />

          <ellipse
            className="pull-lamp__inner"
            cx="60"
            cy="150"
            rx="24"
            ry="28"
            fill="url(#innerGlow)"
          />

          <path
            className="pull-lamp__shine"
            d="M40 128
               C38 140 40 155 45 166
               C42 150 42 136 40 128
               Z"
            opacity="0.55"
          />
          <ellipse className="pull-lamp__shine-soft" cx="44" cy="142" rx="4.5" ry="15" />
          <ellipse className="pull-lamp__tip" cx="60" cy="180" rx="9" ry="3.5" />

          <g className="pull-lamp__filament" strokeLinecap="round" fill="none">
            <path d="M54 102 L54 132" strokeWidth="1.15" />
            <path d="M66 102 L66 132" strokeWidth="1.15" />
            <path
              d="M54 132
                 Q56 126 58 132
                 Q60 138 62 132
                 Q64 126 66 132"
              strokeWidth="1.7"
            />
            <path
              d="M55 136
                 Q57 130 59 136
                 Q61 142 63 136
                 Q65 130 67 136"
              strokeWidth="1.3"
              opacity="0.75"
            />
          </g>

          <path
            className="pull-lamp__rim"
            d="M48 106
               C34 114 26 128 26 144
               C26 168 40 188 60 188
               C80 188 94 168 94 144
               C94 128 86 114 72 106"
            fill="none"
            strokeWidth="1.2"
          />
        </g>
      </svg>

      <button
        type="button"
        className="pull-lamp__hit"
        aria-label={lit ? 'Turn bulb off' : 'Turn bulb on'}
        aria-pressed={lit}
        tabIndex={0}
        onClick={onPull}
      />
    </div>
  )
}
