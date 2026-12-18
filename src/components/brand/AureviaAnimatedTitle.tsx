import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AUREVIA_OFFICIAL_PATHS,
  clamp01,
  createCubicBezier,
  resolveBrandColors,
  segmentProgress,
  type AureviaBrandTone,
} from './aureviaBrandGeometry';
import { AureviaDiamond } from './AureviaDiamond';

export interface AureviaAnimatedTitleProps {
  /** Texto del título monumental (ej. "INVITA", "RECUERDA", "CELEBRA") */
  text: string;
  tone?: AureviaBrandTone;
  /** Muestra el ornamento del rombo dorado con líneas simétricas debajo del título */
  showOrnament?: boolean;
  reducedMotion?: boolean;
  className?: string;
}

const EASE_SLIDE = createCubicBezier(0.24, 0.06, 0.16, 1.0);
const EASE_REVEAL = createCubicBezier(0.22, 0.04, 0.18, 1.0);
const EASE_GLINT = createCubicBezier(0.38, 0.0, 0.62, 1.0);

/**
 * AureviaAnimatedTitle — Títulos monumentales con la tipografía, la "A" simétrica oficial
 * (con rombo dorado #B99A61) y el gesto de apertura del logotipo animado de AUREVIA.
 */
export const AureviaAnimatedTitle = memo(function AureviaAnimatedTitle({
  text,
  tone = 'dark',
  showOrnament = true,
  reducedMotion = false,
  className = '',
}: AureviaAnimatedTitleProps) {
  const uid = useId().replace(/:/g, '');
  const colors = useMemo(() => resolveBrandColors(tone), [tone]);
  const rootRef = useRef<HTMLDivElement>(null);
  const leadRef = useRef<HTMLSpanElement>(null);
  const restRef = useRef<HTMLSpanElement>(null);
  const glintRefs = useRef<Array<SVGRectElement | null>>([]);
  const [ornamentKey, setOrnamentKey] = useState(0);

  const upper = text.trim().toUpperCase();
  const chars = useMemo(() => Array.from(upper), [upper]);
  const firstChar = chars[0] ?? '';
  const restChars = chars.slice(1);

  useEffect(() => {
    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const setFinal = () => {
      if (leadRef.current) {
        leadRef.current.style.transform = 'translate3d(0, 0, 0)';
        leadRef.current.style.opacity = '1';
      }
      if (restRef.current) {
        restRef.current.style.transform = 'translate3d(0, 0, 0)';
        restRef.current.style.clipPath = 'inset(-12% -4% -16% -2%)';
        restRef.current.style.opacity = '1';
      }
      glintRefs.current.forEach((el) => el?.setAttribute('opacity', '0'));
    };

    if (prefersReduced) {
      setFinal();
      return;
    }

    // Estado inicial antes de entrar en pantalla
    if (leadRef.current) {
      leadRef.current.style.transform = 'translate3d(1.15em, 0, 0)';
      leadRef.current.style.opacity = '0.01';
    }
    if (restRef.current) {
      restRef.current.style.transform = 'translate3d(0.75em, 0, 0)';
      restRef.current.style.clipPath = 'inset(-12% 100% -16% 0%)';
      restRef.current.style.opacity = '1';
    }

    let rafId: number | null = null;
    let started = false;
    let startTs: number | null = null;
    let ornamentTriggered = false;

    const totalDuration = 1.42;

    const tick = (ts: number) => {
      if (startTs === null) startTs = ts;
      const t = (ts - startTs) / 1000;

      // 0.00-0.18 s: aparece la letra inicial centrada
      const leadAppear = clamp01(t / 0.18);
      // 0.14-1.08 s: la letra inicial abre el bloque hacia la izquierda mientras se revela el resto
      const openP = segmentProgress(t, 0.14, 1.08);
      const slideE = EASE_SLIDE(openP);
      const revealE = EASE_REVEAL(segmentProgress(t, 0.16, 1.06));

      if (leadRef.current) {
        const tx = 1.15 * (1 - slideE);
        leadRef.current.style.transform = `translate3d(${tx.toFixed(4)}em, 0, 0)`;
        leadRef.current.style.opacity = leadAppear.toFixed(3);
      }

      if (restRef.current) {
        const rx = 0.75 * (1 - slideE);
        const rightInset = Math.max(-4, 100 * (1 - revealE));
        restRef.current.style.transform = `translate3d(${rx.toFixed(4)}em, 0, 0)`;
        restRef.current.style.clipPath = `inset(-12% ${rightInset.toFixed(2)}% -16% -2%)`;
      }

      // 0.96-1.30 s: destello diagonal sutil en el rombo dorado de cada "A" de AUREVIA
      if (t > 0.96 && t < 1.30) {
        const gp = EASE_GLINT(segmentProgress(t, 0.96, 1.30));
        const shift = -9.0 + 18.0 * gp;
        const env = Math.pow(Math.sin(gp * Math.PI), 0.5) * 0.92;
        glintRefs.current.forEach((el) => {
          if (!el) return;
          el.setAttribute('transform', `translate(${shift.toFixed(2)} ${(-shift).toFixed(2)})`);
          el.setAttribute('opacity', env.toFixed(3));
        });
      } else {
        glintRefs.current.forEach((el) => el?.setAttribute('opacity', '0'));
      }

      if (!ornamentTriggered && t >= 1.05) {
        ornamentTriggered = true;
        setOrnamentKey((k) => k + 1);
      }

      if (t < totalDuration) {
        rafId = requestAnimationFrame(tick);
      } else {
        setFinal();
      }
    };

    const startAnim = () => {
      if (started) return;
      started = true;
      rafId = requestAnimationFrame(tick);
    };

    const observer =
      typeof IntersectionObserver !== 'undefined' && rootRef.current
        ? new IntersectionObserver(
            (entries) => {
              if (entries[0]?.isIntersecting) {
                startAnim();
                observer?.disconnect();
              }
            },
            { threshold: 0.2 },
          )
        : null;

    if (observer && rootRef.current) {
      observer.observe(rootRef.current);
    } else {
      startAnim();
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [upper, reducedMotion]);

  let aIndex = 0;
  const renderGlyph = (ch: string, idx: number) => {
    if (ch === 'A') {
      const myIdx = aIndex++;
      const clipId = `${uid}-a-rombo-${myIdx}`;
      const gradId = `${uid}-a-glint-${myIdx}`;
      return (
        <span
          key={`${ch}-${idx}`}
          className="inline-flex items-baseline align-baseline"
          style={{ marginLeft: '-0.02em', marginRight: '-0.02em' }}
          aria-hidden="true"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="22 22 82 70"
            className="inline-block overflow-visible"
            style={{
              height: '0.705em',
              width: 'auto',
              verticalAlign: 'baseline',
              transform: 'translateY(0.015em)',
            }}
          >
            <defs>
              <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                <path d={AUREVIA_OFFICIAL_PATHS.romboInicial} />
              </clipPath>
              <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={colors.glintPeak} stopOpacity="0" />
                <stop offset="35%" stopColor={colors.glintStart} stopOpacity="0.28" />
                <stop offset="50%" stopColor={colors.glintPeak} stopOpacity="0.95" />
                <stop offset="65%" stopColor={colors.glintStart} stopOpacity="0.28" />
                <stop offset="100%" stopColor={colors.glintPeak} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path fill={colors.ink} fillRule="evenodd" d={AUREVIA_OFFICIAL_PATHS.estructuraInicial} />
            <path fill={colors.ink} fillRule="evenodd" d={AUREVIA_OFFICIAL_PATHS.trazoIzquierdoInicial} />
            <path fill={colors.ink} fillRule="evenodd" d={AUREVIA_OFFICIAL_PATHS.trazoDerechoInicial} />
            <path fill={colors.gold} fillRule="evenodd" d={AUREVIA_OFFICIAL_PATHS.romboInicial} />
            <g clipPath={`url(#${clipId})`}>
              <rect
                ref={(el) => {
                  glintRefs.current[myIdx] = el;
                }}
                x="55"
                y="59"
                width="16"
                height="16"
                fill={`url(#${gradId})`}
                opacity="0"
              />
            </g>
          </svg>
        </span>
      );
    }

    return (
      <span key={`${ch}-${idx}`} aria-hidden="true">
        {ch}
      </span>
    );
  };

  return (
    <div
      ref={rootRef}
      aria-label={upper}
      className={`inline-flex flex-col items-center select-none ${className}`}
    >
      <span
        style={{
          color: colors.ink,
          fontFamily: "'Cormorant Garamond', Georgia, serif",
        }}
        className="inline-flex items-baseline justify-center whitespace-nowrap text-[clamp(3.1rem,13.2vw,10.2rem)] font-normal uppercase leading-[0.88] tracking-[0.06em]"
      >
        <span ref={leadRef} className="inline-flex items-baseline will-change-transform">
          {renderGlyph(firstChar, 0)}
        </span>
        <span ref={restRef} className="inline-flex items-baseline will-change-transform">
          {restChars.map((ch, idx) => renderGlyph(ch, idx + 1))}
        </span>
      </span>

      {showOrnament && (
        <div className="mt-2 sm:mt-3">
          <AureviaDiamond
            behavior={ornamentKey > 0 ? 'expand-lines' : 'static'}
            size={15}
            color={colors.gold}
            withLines
            triggerKey={ornamentKey}
            reducedMotion={reducedMotion}
          />
        </div>
      )}
    </div>
  );
});
