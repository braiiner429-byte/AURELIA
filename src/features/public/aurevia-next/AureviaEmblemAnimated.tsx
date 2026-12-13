interface AureviaEmblemAnimatedProps {
  tone?: 'dark' | 'light';
  size?: 'nav' | 'veil' | 'monument';
  animateEntry?: boolean;
}

/**
 * Símbolo vectorial oficial de AUREVIA (conservando las proporciones exactas de AureviaLogo.tsx:
 * círculo exterior cx=32 cy=32 r=28 y monograma «A» oficial M32 13L45 47...)
 * con biselado sutil de relieve clásico e intercambio vertical en hover.
 */
export function AureviaEmblemAnimated({
  tone = 'dark',
  size = 'nav',
  animateEntry = false,
}: AureviaEmblemAnimatedProps) {
  const ink = tone === 'light' ? '#FAF7F2' : '#342D27';
  const gold = '#B99A65';
  const ringStroke = tone === 'light' ? '#D7BD91' : '#B99A65';

  const svgDim = size === 'veil' ? 68 : size === 'monument' ? 52 : 28;
  const clipId = `aurevia-official-a-${size}-${tone}`;

  return (
    <span className="group inline-flex items-center gap-3 select-none">
      <svg
        width={svgDim}
        height={svgDim}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 overflow-visible"
      >
        <defs>
          <clipPath id={clipId}>
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M32 13L45 47H39.2L36.2 38.6H27.8L24.8 47H19L32 13ZM29.2 34.2H34.8L32 25.2L29.2 34.2Z"
            />
          </clipPath>
        </defs>

        {/* Aro oficial r=28 (escala exacta ×2 de AureviaLogo 14/32) */}
        <circle
          cx="32"
          cy="32"
          r="28"
          stroke={ringStroke}
          strokeWidth="2.2"
          className={animateEntry ? 'an-emblem-ring' : ''}
        />

        {/* Símbolo «A» oficial con faceta de luz sutil sin alterar su silueta */}
        <g
          clipPath={`url(#${clipId})`}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          style={{ transformOrigin: '32px 32px' }}
        >
          <rect x="16" y="11" width="32" height="38" fill={ink} />
          <polygon
            points="32,13 19,47 25,47 32,25.2"
            fill={tone === 'light' ? '#FFFFFF' : '#C5A46D'}
            fillOpacity={tone === 'light' ? '0.16' : '0.22'}
          />
          <polygon
            points="27.8,36.4 36.2,36.4 35.4,34.2 28.6,34.2"
            fill={gold}
            fillOpacity="0.32"
          />
        </g>
      </svg>

      {size === 'nav' && (
        <span className="relative inline-flex h-[1.15em] overflow-hidden font-display text-sm font-semibold tracking-[0.26em] sm:text-[15px]">
          <span
            style={{ color: ink }}
            className="block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full"
          >
            AUREVIA
          </span>
          <span
            style={{ color: gold }}
            aria-hidden="true"
            className="absolute inset-0 translate-y-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0"
          >
            AUREVIA
          </span>
        </span>
      )}

      {size === 'veil' && (
        <span className="flex flex-col items-start">
          <span
            style={{ color: ink }}
            className={`font-display text-2xl font-semibold sm:text-3xl ${
              animateEntry ? 'an-emblem-wordmark' : 'tracking-[0.26em]'
            }`}
          >
            AUREVIA
          </span>
        </span>
      )}
    </span>
  );
}
