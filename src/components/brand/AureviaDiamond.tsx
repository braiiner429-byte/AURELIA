import { memo, useEffect, useId, useRef } from 'react';
import {
  AUREVIA_BRAND_COLORS,
  AUREVIA_OFFICIAL_PATHS,
  clamp01,
  createCubicBezier,
} from './aureviaBrandGeometry';

export type AureviaDiamondBehavior =
  | 'static'
  | 'glint'
  | 'confirm'
  | 'expand-lines'
  | 'loader'
  | 'divider';

export interface AureviaDiamondProps {
  /** Comportamiento discreto y ligado a un momento concreto */
  behavior?: AureviaDiamondBehavior;
  /** Altura del rombo en píxeles (mantiene la proporción exacta 10:15 del original) */
  size?: number;
  /** Color oficial por defecto #B99A61; admite adaptación puntual a eventos */
  color?: string;
  /** Muestra las dos líneas laterales oficiales (#linea-izquierda y #linea-derecha) */
  withLines?: boolean;
  /** Cambia este valor para disparar un nuevo destello o confirmación */
  triggerKey?: string | number;
  /** Fuerza modo sin movimiento */
  reducedMotion?: boolean;
  /** Etiqueta accesible opcional (por defecto decorativo aria-hidden) */
  label?: string;
  className?: string;
}

const EASE_GLINT = createCubicBezier(0.38, 0.0, 0.62, 1.0);
const EASE_LINES = createCubicBezier(0.16, 1.0, 0.3, 1.0);
const EASE_SETTLE = createCubicBezier(0.22, 1.0, 0.36, 1.0);

/**
 * AureviaDiamond — Firma visual oficial del rombo dorado de AUREVIA.
 * Conserva exactamente las proporciones (10 × 15) y coordenadas del ornamento aprobado
 * en AUREVIA-A-Recta.svg (#rombo-central, #linea-izquierda, #linea-derecha) y el dorado champaña #B99A61.
 */
export const AureviaDiamond = memo(function AureviaDiamond({
  behavior = 'static',
  size = 18,
  color = AUREVIA_BRAND_COLORS.champagne,
  withLines,
  triggerKey,
  reducedMotion = false,
  label,
  className = '',
}: AureviaDiamondProps) {
  const uid = useId().replace(/:/g, '');
  const rootRef = useRef<SVGSVGElement>(null);
  const diamondGroupRef = useRef<SVGGElement>(null);
  const glintRef = useRef<SVGRectElement>(null);
  const leftClipRef = useRef<SVGRectElement>(null);
  const rightClipRef = useRef<SVGRectElement>(null);

  const showLines =
    withLines ??
    (behavior === 'expand-lines' || behavior === 'confirm' || behavior === 'divider');

  useEffect(() => {
    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const setLines = (progress: number) => {
      const len = 15 * clamp01(progress);
      if (leftClipRef.current) {
        leftClipRef.current.setAttribute('x', (314 - len).toFixed(3));
        leftClipRef.current.setAttribute('width', len.toFixed(3));
      }
      if (rightClipRef.current) {
        rightClipRef.current.setAttribute('x', '338');
        rightClipRef.current.setAttribute('width', len.toFixed(3));
      }
    };

    const setGlint = (progress: number, intensity = 0.85) => {
      if (!glintRef.current) return;
      if (progress <= 0 || progress >= 1) {
        glintRef.current.setAttribute('opacity', '0');
        return;
      }
      const gp = EASE_GLINT(progress);
      const shift = -11.5 + 23 * gp;
      const env = Math.pow(Math.sin(gp * Math.PI), 0.5) * intensity;
      glintRef.current.setAttribute('transform', `translate(${shift.toFixed(2)} ${(-shift).toFixed(2)})`);
      glintRef.current.setAttribute('opacity', env.toFixed(3));
    };

    const setDiamondTransform = (opacity: number, scale = 1, dy = 0) => {
      if (!diamondGroupRef.current) return;
      diamondGroupRef.current.setAttribute('opacity', opacity.toFixed(3));
      if (Math.abs(scale - 1) < 0.001 && Math.abs(dy) < 0.01) {
        diamondGroupRef.current.removeAttribute('transform');
      } else {
        diamondGroupRef.current.setAttribute(
          'transform',
          `translate(326 ${(123.5 + dy).toFixed(2)}) scale(${scale.toFixed(4)}) translate(-326 -123.5)`,
        );
      }
    };

    if (prefersReduced || behavior === 'static' || behavior === 'divider') {
      setDiamondTransform(1, 1, 0);
      setGlint(0);
      setLines(showLines ? 1 : 0);
      return;
    }

    let rafId: number | null = null;
    let isVisible = true;
    let startTs: number | null = null;

    const observer =
      typeof IntersectionObserver !== 'undefined' && rootRef.current
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 },
          )
        : null;

    if (observer && rootRef.current) {
      observer.observe(rootRef.current);
    }

    const tick = (ts: number) => {
      if (startTs === null) startTs = ts;
      const elapsed = (ts - startTs) / 1000;

      if (!isVisible && behavior === 'loader') {
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (behavior === 'glint') {
        // Destello diagonal sutil (0.00 -> 0.42 s)
        const dur = 0.42;
        const p = clamp01(elapsed / dur);
        setDiamondTransform(1, 1, 0);
        setLines(showLines ? 1 : 0);
        setGlint(p, 0.82);
        if (p < 1) {
          rafId = requestAnimationFrame(tick);
        }
        return;
      }

      if (behavior === 'expand-lines') {
        // Aparición progresiva + pico de luz + apertura simétrica de líneas (0.00 -> 0.68 s)
        const appear = EASE_SETTLE(clamp01(elapsed / 0.22));
        setDiamondTransform(appear, 0.86 + 0.14 * appear, (1 - appear) * 2.5);
        const gp = clamp01((elapsed - 0.18) / 0.24);
        setGlint(gp > 0 && gp < 1 ? gp : 0, 0.88);
        const lp = EASE_LINES(clamp01((elapsed - 0.3) / 0.34));
        setLines(lp);
        if (elapsed < 0.7) {
          rafId = requestAnimationFrame(tick);
        } else {
          setDiamondTransform(1, 1, 0);
          setGlint(0);
          setLines(1);
        }
        return;
      }

      if (behavior === 'confirm') {
        // Confirmación exitosa: iluminación breve + expansión simétrica de líneas (0.00 -> 0.72 s)
        const settle = EASE_SETTLE(clamp01(elapsed / 0.2));
        setDiamondTransform(1, 0.9 + 0.1 * settle, 0);
        const gp = clamp01((elapsed - 0.08) / 0.28);
        setGlint(gp > 0 && gp < 1 ? gp : 0, 0.95);
        const lp = EASE_LINES(clamp01((elapsed - 0.22) / 0.38));
        setLines(lp);
        if (elapsed < 0.75) {
          rafId = requestAnimationFrame(tick);
        } else {
          setDiamondTransform(1, 1, 0);
          setGlint(0);
          setLines(1);
        }
        return;
      }

      if (behavior === 'loader') {
        // Indicador de carga real: cadencia pausada (1.9 s) con respiración y destello discreto
        const cycle = (elapsed % 1.9) / 1.9;
        const breath = 0.92 + 0.08 * Math.sin(cycle * Math.PI * 2 - Math.PI / 2);
        const alpha = 0.76 + 0.24 * Math.sin(cycle * Math.PI * 2 - Math.PI / 2);
        setDiamondTransform(alpha, breath, 0);

        // Destello breve en la cresta de cada ciclo (0.35 -> 0.60)
        const gp = cycle > 0.35 && cycle < 0.6 ? (cycle - 0.35) / 0.25 : 0;
        setGlint(gp, 0.72);

        if (showLines) {
          const lineWave = Math.sin(clamp01(cycle) * Math.PI);
          setLines(0.35 + 0.65 * EASE_LINES(lineWave));
        } else {
          setLines(0);
        }
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [behavior, reducedMotion, showLines, triggerKey]);

  const viewBox = showLines ? '297 114 58 19' : '319 114 14 19';
  const aspectRatio = showLines ? 58 / 19 : 14 / 19;
  const widthPx = Math.round(size * aspectRatio * 10) / 10;

  return (
    <svg
      ref={rootRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      width={widthPx}
      height={size}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block shrink-0 overflow-visible select-none ${className}`}
    >
      <defs>
        <clipPath id={`${uid}-clip-rombo`} clipPathUnits="userSpaceOnUse">
          <path d={AUREVIA_OFFICIAL_PATHS.romboCentral} />
        </clipPath>
        <linearGradient id={`${uid}-grad-glint`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="30%" stopColor="#FFF9EB" stopOpacity="0.3" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#FFF9EB" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        {showLines && (
          <>
            <clipPath id={`${uid}-clip-izq`} clipPathUnits="userSpaceOnUse">
              <rect ref={leftClipRef} x="299" y="120" width="15" height="7" />
            </clipPath>
            <clipPath id={`${uid}-clip-der`} clipPathUnits="userSpaceOnUse">
              <rect ref={rightClipRef} x="338" y="120" width="15" height="7" />
            </clipPath>
          </>
        )}
      </defs>

      <g ref={diamondGroupRef}>
        <path fill={color} d={AUREVIA_OFFICIAL_PATHS.romboCentral} />
        <g clipPath={`url(#${uid}-clip-rombo)`}>
          <rect
            ref={glintRef}
            x="315"
            y="112.5"
            width="22"
            height="22"
            fill={`url(#${uid}-grad-glint)`}
            opacity="0"
          />
        </g>
      </g>

      {showLines && (
        <>
          <path
            fill={color}
            clipPath={`url(#${uid}-clip-izq)`}
            d={AUREVIA_OFFICIAL_PATHS.lineaIzquierda}
          />
          <path
            fill={color}
            clipPath={`url(#${uid}-clip-der)`}
            d={AUREVIA_OFFICIAL_PATHS.lineaDerecha}
          />
        </>
      )}
    </svg>
  );
});
