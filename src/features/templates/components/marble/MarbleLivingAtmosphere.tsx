import { useMemo } from 'react';
import { AureviaLivingBackground } from '@/components/cinematic/AureviaLivingBackground';
import { useMotionPreferences } from '@/components/cinematic/MotionContext';
import type { InvitationConfig } from '@/types/template.types';

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

/**
 * MarbleLivingAtmosphere — Fondo continuo de mármol orgánico vivo.
 * Combina vetas minerales SVG no repetitivas con destellos metálicos que recorren
 * determinadas vetas + el motor ambiental aprobado AureviaLivingBackground.
 */
export function MarbleLivingAtmosphere({
  config,
  contained = false,
}: {
  config: InvitationConfig;
  contained?: boolean;
}) {
  const { reducedMotion } = useMotionPreferences();
  const bg = config.theme.backgroundColor || '#FAF6EE';
  const accent = config.theme.accentColor || '#B89146';
  const secondary = config.theme.secondaryColor || '#E5D3B3';
  const darkBg = useMemo(() => isDarkHex(bg), [bg]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${contained ? 'absolute' : 'fixed'} inset-0 z-0 overflow-hidden`}
      style={{ backgroundColor: bg }}
    >
      {/* Profundidad mineral de mármol (nubes cromáticas suaves no repetitivas) */}
      <div
        className="absolute inset-0"
        style={{
          background: darkBg
            ? `radial-gradient(ellipse 90% 60% at 15% 18%, ${accent}1A 0%, transparent 62%), radial-gradient(ellipse 80% 70% at 88% 72%, ${secondary}16 0%, transparent 65%)`
            : `radial-gradient(ellipse 95% 65% at 18% 15%, ${secondary}55 0%, transparent 64%), radial-gradient(ellipse 85% 75% at 86% 78%, ${accent}1F 0%, transparent 66%)`,
        }}
      />

      {/* Vetas orgánicas de mármol en SVG ligero + pulso de luz metálica en vetas seleccionadas */}
      <svg
        viewBox="0 0 1200 1800"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="aureviaMarbleVeinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.06" />
            <stop offset="48%" stopColor={accent} stopOpacity={darkBg ? '0.42' : '0.32'} />
            <stop offset="100%" stopColor={secondary} stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="aureviaMarbleSheen" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={accent} stopOpacity="0" />
            <stop offset="50%" stopColor="#FFF7E2" stopOpacity={darkBg ? '0.65' : '0.78'} />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Vetas principales irregulares */}
        <g fill="none" stroke="url(#aureviaMarbleVeinGrad)" strokeLinecap="round">
          <path
            d="M -60 220 C 160 290, 320 140, 560 270 C 780 390, 960 210, 1260 360"
            strokeWidth="2.4"
          />
          <path
            d="M -40 245 C 180 310, 355 170, 595 292 C 815 405, 985 245, 1260 382"
            strokeWidth="0.9"
            strokeOpacity="0.65"
          />
          <path
            d="M 1260 640 C 980 710, 820 560, 590 710 C 370 850, 180 740, -60 880"
            strokeWidth="2.1"
          />
          <path
            d="M -50 1180 C 210 1090, 440 1290, 680 1160 C 890 1040, 1040 1190, 1260 1110"
            strokeWidth="2.2"
          />
          <path
            d="M 1240 1520 C 950 1450, 720 1620, 470 1490 C 260 1380, 110 1540, -60 1460"
            strokeWidth="1.8"
          />
        </g>

        {/* Iluminación metálica delicada recorriendo dos vetas clave */}
        {!reducedMotion && (
          <g fill="none" stroke="url(#aureviaMarbleSheen)" strokeLinecap="round">
            <path
              d="M -60 220 C 160 290, 320 140, 560 270 C 780 390, 960 210, 1260 360"
              strokeWidth="2.6"
              strokeDasharray="190 1600"
            >
              <animate
                attributeName="stroke-dashoffset"
                from="1790"
                to="0"
                dur="11s"
                repeatCount="indefinite"
              />
            </path>
            <path
              d="M 1260 640 C 980 710, 820 560, 590 710 C 370 850, 180 740, -60 880"
              strokeWidth="2.2"
              strokeDasharray="170 1650"
            >
              <animate
                attributeName="stroke-dashoffset"
                from="0"
                to="1820"
                dur="14s"
                repeatCount="indefinite"
              />
            </path>
          </g>
        )}
      </svg>

      {/* Integración con el fondo luminoso aprobado de Aurevia */}
      {config.motion?.ambientPrimaryEffect === undefined && <AureviaLivingBackground config={config} className="!absolute inset-0 z-10" />}
    </div>
  );
}
