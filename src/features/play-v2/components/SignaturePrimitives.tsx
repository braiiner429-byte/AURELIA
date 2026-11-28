import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { PlayV2ResolvedTheme } from '../themeAdapter';

/**
 * Escudo y monograma editorial adaptable a la personalidad de cada plantilla.
 */
export function SignatureMonogramCrest({
  monogram,
  theme,
  size = 'md',
  onStage = false,
}: {
  monogram: string;
  theme: PlayV2ResolvedTheme;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onStage?: boolean;
}) {
  const isCompactText = monogram.trim().length >= 4;
  const dims =
    size === 'sm'
      ? `h-11 w-11 ${isCompactText ? 'text-[10px]' : 'text-xs'}`
      : size === 'md'
        ? `h-16 w-16 ${isCompactText ? 'text-sm' : 'text-lg'}`
        : size === 'lg'
          ? `h-24 w-24 ${isCompactText ? 'text-xl' : 'text-2xl'}`
          : `h-32 w-32 ${isCompactText ? 'text-2xl' : 'text-3xl'}`;

  const borderTone = onStage ? theme.accentColor : theme.strongBorder;
  const fg = onStage
    ? theme.accentColor
    : theme.isDarkSurface
      ? theme.accentColor
      : theme.primaryColor;
  const bg = onStage
    ? 'rgba(255, 255, 255, 0.03)'
    : theme.isDarkSurface
      ? theme.elevatedSurfaceColor
      : theme.surfaceColor;

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${dims}`}>
      {/* Anillo exterior ornamental */}
      <svg
        viewBox="0 0 120 120"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {theme.ornamentStyle === 'geometric' ? (
          <>
            <polygon
              points="60,4 112,32 112,88 60,116 8,88 8,32"
              fill={bg}
              stroke={borderTone}
              strokeWidth="1.4"
            />
            <polygon
              points="60,11 105,36 105,84 60,109 15,84 15,36"
              fill="none"
              stroke={theme.accentColor}
              strokeOpacity="0.42"
              strokeWidth="0.9"
            />
          </>
        ) : theme.ornamentStyle === 'minimal' ? (
          <>
            <rect
              x="8"
              y="8"
              width="104"
              height="104"
              rx="28"
              fill={bg}
              stroke={borderTone}
              strokeWidth="1.4"
            />
            <rect
              x="15"
              y="15"
              width="90"
              height="90"
              rx="22"
              fill="none"
              stroke={theme.accentColor}
              strokeOpacity="0.35"
              strokeWidth="0.8"
            />
          </>
        ) : (
          <>
            <circle cx="60" cy="60" r="54" fill={bg} stroke={borderTone} strokeWidth="1.4" />
            <circle
              cx="60"
              cy="60"
              r="47"
              fill="none"
              stroke={theme.accentColor}
              strokeOpacity="0.45"
              strokeWidth="0.9"
              strokeDasharray={theme.ornamentStyle === 'botanical' ? '3 3' : undefined}
            />
            <path
              d="M60 2 L63 8 L60 14 L57 8 Z M60 106 L63 112 L60 118 L57 112 Z M2 60 L8 57 L14 60 L8 63 Z M106 60 L112 57 L118 60 L112 63 Z"
              fill={theme.accentColor}
              fillOpacity="0.78"
            />
          </>
        )}
      </svg>
      <span
        className={`relative z-10 whitespace-nowrap font-semibold ${
          isCompactText ? 'tracking-[0.06em]' : 'tracking-[0.12em]'
        }`}
        style={{
          fontFamily: `"${theme.fontHeading}", Georgia, serif`,
          color: fg,
        }}
      >
        {monogram}
      </span>
    </div>
  );
}

/**
 * Divisor editorial con filigrana central en lugar de bordes pesados.
 */
export function SignatureEditorialDivider({
  accentColor,
  className = '',
}: {
  accentColor: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span
        className="h-px flex-1 max-w-[96px]"
        style={{
          background: `linear-gradient(90deg, transparent, ${accentColor}88)`,
        }}
      />
      <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0" fill="none">
        <path d="M8 1L15 8L8 15L1 8L8 1Z" stroke={accentColor} strokeWidth="1.3" />
        <circle cx="8" cy="8" r="1.8" fill={accentColor} />
      </svg>
      <span
        className="h-px flex-1 max-w-[96px]"
        style={{
          background: `linear-gradient(270deg, transparent, ${accentColor}88)`,
        }}
      />
    </div>
  );
}

/**
 * Emblema vectorial metálico para 1°, 2° y 3° puesto (sin emojis de sistema).
 */
export function SignaturePodiumMedallion({
  rank,
  size = 'md',
}: {
  rank: 1 | 2 | 3;
  size?: 'sm' | 'md' | 'lg';
}) {
  const palette =
    rank === 1
      ? { ring: '#DFC07A', core: '#B99246', glow: 'rgba(223,192,122,0.34)', numeral: 'I' }
      : rank === 2
        ? { ring: '#DCE1E7', core: '#8D96A3', glow: 'rgba(220,225,231,0.25)', numeral: 'II' }
        : { ring: '#D9A782', core: '#9C6644', glow: 'rgba(217,167,130,0.25)', numeral: 'III' };

  const cls =
    size === 'sm'
      ? 'h-9 w-9 text-xs'
      : size === 'md'
        ? 'h-14 w-14 text-base'
        : 'h-20 w-20 text-2xl';

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full select-none ${cls}`}
      style={{ boxShadow: `0 8px 26px ${palette.glow}` }}
    >
      <svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`aurevia-medal-${rank}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.ring} />
            <stop offset="55%" stopColor={palette.core} />
            <stop offset="100%" stopColor={palette.ring} />
          </linearGradient>
        </defs>
        <circle
          cx="40"
          cy="40"
          r="36"
          fill="rgba(12, 15, 14, 0.86)"
          stroke={`url(#aurevia-medal-${rank})`}
          strokeWidth="2.4"
        />
        <circle
          cx="40"
          cy="40"
          r="29"
          fill="none"
          stroke={palette.ring}
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />
        {rank === 1 && (
          <path
            d="M28 23 L34 30 L40 20 L46 30 L52 23 L50 33 L30 33 Z"
            fill={palette.ring}
            fillOpacity="0.9"
          />
        )}
      </svg>
      <span
        className={`relative z-10 font-serif font-semibold tracking-widest ${rank === 1 ? 'mt-2' : ''}`}
        style={{ color: palette.ring }}
      >
        {palette.numeral}
      </span>
    </div>
  );
}

/**
 * Atmósfera ligera de partículas doradas/luminosas aceleradas por GPU.
 * Respeta automáticamente prefers-reduced-motion mediante CSS.
 */
const AMBIENT_NODES = [
  { left: '12%', top: '18%', size: 3, delay: '0s' },
  { left: '28%', top: '68%', size: 2, delay: '1.1s' },
  { left: '46%', top: '26%', size: 3.5, delay: '2.3s' },
  { left: '66%', top: '74%', size: 2.5, delay: '0.7s' },
  { left: '82%', top: '22%', size: 3, delay: '1.9s' },
  { left: '75%', top: '52%', size: 2, delay: '3.1s' },
  { left: '19%', top: '44%', size: 2.5, delay: '2.7s' },
  { left: '54%', top: '84%', size: 3, delay: '1.5s' },
];

export function SignatureAmbientField({ accentColor }: { accentColor: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {AMBIENT_NODES.map((node, idx) => (
        <span
          key={idx}
          className="play-dust-particle absolute rounded-full"
          style={{
            left: node.left,
            top: node.top,
            width: node.size,
            height: node.size,
            backgroundColor: accentColor,
            boxShadow: `0 0 10px ${accentColor}`,
            animationDelay: node.delay,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Código QR real escaneable generado con `qrcode` (incluido en el proyecto).
 */
export function SignatureQrCode({
  url,
  size = 200,
  accentColor = '#B99A61',
}: {
  url: string;
  size?: number;
  accentColor?: string;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#101412',
        light: '#FAF8F3',
      },
      errorCorrectionLevel: 'M',
    })
      .then((res) => {
        if (active) setQrDataUrl(res);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [url, size]);

  return (
    <div
      className="relative inline-flex items-center justify-center rounded-2xl p-3 shadow-2xl"
      style={{
        width: size + 24,
        height: size + 24,
        backgroundColor: '#FAF8F3',
        border: `1.5px solid ${accentColor}`,
        boxShadow: `0 20px 50px rgba(0,0,0,0.45), 0 0 0 5px rgba(250,248,243,0.06)`,
      }}
    >
      {qrDataUrl ? (
        <img
          src={qrDataUrl}
          alt="Código QR para unirse a Aurevia Play"
          width={size}
          height={size}
          className="h-full w-full rounded-lg object-contain"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center rounded-lg text-xs text-stone-500"
          style={{ width: size, height: size }}
        >
          Generando acceso QR…
        </div>
      )}
    </div>
  );
}
