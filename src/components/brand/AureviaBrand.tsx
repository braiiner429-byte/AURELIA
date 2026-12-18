import { memo, useEffect, useId, useMemo, useRef } from 'react';
import {
  AUREVIA_MOTION_CONFIG,
  AUREVIA_OFFICIAL_PATHS,
  clamp01,
  createCubicBezier,
  cubicBezierPoint,
  resolveBrandColors,
  segmentProgress,
  type AureviaBrandTone,
} from './aureviaBrandGeometry';
import { AureviaDiamond } from './AureviaDiamond';

export type AureviaBrandVariant =
  | 'animated'
  | 'static'
  | 'monogram'
  | 'compact'
  | 'loader'
  | 'signature';

export type AureviaBrandSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero' | number;

export interface AureviaBrandProps {
  variant?: AureviaBrandVariant;
  tone?: AureviaBrandTone;
  size?: AureviaBrandSize;
  /** Solo para variant="animated": reproducción automática al entrar en pantalla */
  autoplay?: boolean;
  /** Solo para variant="animated": bucle continuo con repliegue */
  loop?: boolean;
  /** Factor de velocidad (1 = oficial 4,00 s; >1 para entradas breves Nivel 2) */
  speed?: number;
  /** Muestra el ornamento inferior en variantes static / signature */
  showOrnament?: boolean;
  /** Texto discreto opcional para loader o signature */
  caption?: string;
  /** Fuerza estado estático final sin movimiento */
  reducedMotion?: boolean;
  /** Activa transición a dorado #D9B66F y barrido metálico en hover (solo variante compact) */
  interactiveGoldHover?: boolean;
  /** Callback al completar los 4,00 s de la animación principal */
  onAnimationComplete?: () => void;
  className?: string;
  ariaLabel?: string;
}

const SIZE_MAP: Record<Exclude<AureviaBrandSize, number>, Record<AureviaBrandVariant, number>> = {
  xs: { animated: 160, static: 112, compact: 96, monogram: 24, loader: 20, signature: 108 },
  sm: { animated: 220, static: 148, compact: 122, monogram: 30, loader: 24, signature: 132 },
  md: { animated: 340, static: 200, compact: 152, monogram: 40, loader: 28, signature: 164 },
  lg: { animated: 480, static: 280, compact: 196, monogram: 52, loader: 34, signature: 210 },
  xl: { animated: 600, static: 380, compact: 240, monogram: 68, loader: 40, signature: 260 },
  hero: { animated: 680, static: 520, compact: 300, monogram: 84, loader: 44, signature: 320 },
};

function resolveWidth(size: AureviaBrandSize, variant: AureviaBrandVariant): number {
  if (typeof size === 'number') return size;
  return SIZE_MAP[size][variant];
}

const EASINGS = {
  legDraw: createCubicBezier(...AUREVIA_MOTION_CONFIG.curves.legDraw),
  barDraw: createCubicBezier(...AUREVIA_MOTION_CONFIG.curves.barDraw),
  glint: createCubicBezier(...AUREVIA_MOTION_CONFIG.curves.glint),
  aSlide: createCubicBezier(...AUREVIA_MOTION_CONFIG.curves.aSlide),
  ureviaSlide: createCubicBezier(...AUREVIA_MOTION_CONFIG.curves.ureviaSlide),
  ureviaReveal: createCubicBezier(...AUREVIA_MOTION_CONFIG.curves.ureviaReveal),
  arcPath: createCubicBezier(...AUREVIA_MOTION_CONFIG.curves.arcPath),
  arcScale: createCubicBezier(...AUREVIA_MOTION_CONFIG.curves.arcScale),
  linesOpen: createCubicBezier(...AUREVIA_MOTION_CONFIG.curves.linesOpen),
  loopRetract: createCubicBezier(...AUREVIA_MOTION_CONFIG.curves.loopRetract),
};

const LEFT_STROKE_LEN = Math.hypot(63 - 27, 19 - 96);
const RIGHT_STROKE_LEN = Math.hypot(99 - 63, 96 - 17);

function getATx(t: number): number {
  const { openStart, openEnd } = AUREVIA_MOTION_CONFIG.timing;
  const p = segmentProgress(t, openStart, openEnd);
  return AUREVIA_MOTION_CONFIG.geometry.aStartTx * (1 - EASINGS.aSlide(p));
}

/**
 * AureviaBrand — Sistema centralizado de identidad visual y motion branding de AUREVIA.
 * Implementa la geometría oficial aprobada (ambas A simétricas del mismo grosor y rombo #B99A61)
 * y la secuencia de animación oficial en 4,00 s sin dependencias externas.
 */
export const AureviaBrand = memo(function AureviaBrand({
  variant = 'static',
  tone = 'light',
  size = 'md',
  autoplay = true,
  loop = false,
  speed = 1,
  showOrnament = true,
  caption,
  reducedMotion = false,
  interactiveGoldHover = false,
  onAnimationComplete,
  className = '',
  ariaLabel = 'AUREVIA',
}: AureviaBrandProps) {
  const uid = useId().replace(/:/g, '');
  const colors = useMemo(() => resolveBrandColors(tone), [tone]);
  const targetWidth = resolveWidth(size, variant);

  // Refs para animación oficial (variant === 'animated')
  const svgRef = useRef<SVGSVGElement>(null);
  const aInicialRef = useRef<SVGGElement>(null);
  const aLeftStrokeRef = useRef<SVGPathElement>(null);
  const aRightStrokeRef = useRef<SVGPathElement>(null);
  const aFullOpenRef = useRef<SVGRectElement>(null);
  const trazoIzqRectRef = useRef<SVGRectElement>(null);
  const trazoDerRectRef = useRef<SVGRectElement>(null);
  const glintOpenRef = useRef<SVGRectElement>(null);

  const bloqueUreviaRef = useRef<SVGGElement>(null);
  const ureviaLeftEdgeRef = useRef<SVGPathElement>(null);
  const ureviaRightEdgeRef = useRef<SVGPathElement>(null);

  const romboCentralWrapRef = useRef<SVGGElement>(null);
  const glintCloseRef = useRef<SVGRectElement>(null);
  const lineaIzqRectRef = useRef<SVGRectElement>(null);
  const lineaDerRectRef = useRef<SVGRectElement>(null);

  useEffect(() => {
    if (variant !== 'animated') return;

    const T = AUREVIA_MOTION_CONFIG.timing;
    const G = AUREVIA_MOTION_CONFIG.geometry;
    const E = EASINGS;
    const duration = AUREVIA_MOTION_CONFIG.duration;

    const setAFormation = (
      leftLegP: number,
      rightLegP: number,
      leftBarP: number,
      rightBarP: number,
      isFull: boolean,
    ) => {
      aLeftStrokeRef.current?.setAttribute(
        'stroke-dashoffset',
        (LEFT_STROKE_LEN * (1 - leftLegP)).toFixed(2),
      );
      aRightStrokeRef.current?.setAttribute(
        'stroke-dashoffset',
        (RIGHT_STROKE_LEN * (1 - rightLegP)).toFixed(2),
      );
      aFullOpenRef.current?.setAttribute('opacity', isFull ? '1' : '0');

      trazoIzqRectRef.current?.setAttribute('x', '49');
      trazoIzqRectRef.current?.setAttribute('width', (7.5 * leftBarP).toFixed(3));

      const wDer = 7.5 * rightBarP;
      trazoDerRectRef.current?.setAttribute('x', (77 - wDer).toFixed(3));
      trazoDerRectRef.current?.setAttribute('width', wDer.toFixed(3));
    };

    const setAAndUrevia = (
      aTx: number,
      uTx: number,
      xRightTop: number,
      showUrevia: boolean,
    ) => {
      const dx = G.revealSlopeDx;
      if (Math.abs(aTx) < 0.001) {
        aInicialRef.current?.removeAttribute('transform');
      } else {
        aInicialRef.current?.setAttribute('transform', `translate(${aTx.toFixed(3)} 0)`);
      }

      if (Math.abs(uTx) < 0.001) {
        bloqueUreviaRef.current?.removeAttribute('transform');
      } else {
        bloqueUreviaRef.current?.setAttribute('transform', `translate(${uTx.toFixed(3)} 0)`);
      }

      const xLTop = 57.94 + aTx;
      const xLBot = xLTop + dx;
      ureviaLeftEdgeRef.current?.setAttribute(
        'd',
        `M ${xLTop.toFixed(2)} 10 L 680 10 L 680 108 L ${xLBot.toFixed(2)} 108 Z`,
      );

      if (!showUrevia || xRightTop <= 100) {
        ureviaRightEdgeRef.current?.setAttribute(
          'd',
          'M 100 10 L 100 10 L 100 108 L 100 108 Z',
        );
      } else {
        const xRTop = xRightTop;
        const xRBot = xRightTop + dx;
        ureviaRightEdgeRef.current?.setAttribute(
          'd',
          `M 100 10 L ${xRTop.toFixed(2)} 10 L ${xRBot.toFixed(2)} 108 L 100 108 Z`,
        );
      }
    };

    const setLines = (p: number) => {
      const len = 15 * clamp01(p);
      lineaIzqRectRef.current?.setAttribute('x', (314 - len).toFixed(3));
      lineaIzqRectRef.current?.setAttribute('width', len.toFixed(3));
      lineaDerRectRef.current?.setAttribute('x', '338');
      lineaDerRectRef.current?.setAttribute('width', len.toFixed(3));
    };

    const applyFrame = (t: number) => {
      if (loop && t > T.loopRetractStart) {
        const rp = clamp01(segmentProgress(t, T.loopRetractStart, T.loopRetractEnd));
        const lineP = 1 - E.linesOpen(clamp01(rp / 0.24));
        setLines(lineP);

        const arcRevP = clamp01((rp - 0.08) / 0.62);
        const aTx60 = getATx(T.arcStart);
        const p0 = { x: G.romboInitCenter.x + aTx60, y: G.romboInitCenter.y };
        const c1 = { x: p0.x + G.arcC1Dx, y: G.arcC1Y };
        const c2 = { x: G.arcC2X, y: G.arcC2Y };
        const p3 = G.romboCentralCenter;

        if (arcRevP >= 1) {
          romboCentralWrapRef.current?.setAttribute('opacity', '0');
        } else {
          const u = 1 - E.arcPath(arcRevP);
          const pt = cubicBezierPoint(p0, c1, c2, p3, u);
          const sc = G.romboStartScale + (1 - G.romboStartScale) * E.arcScale(u);
          romboCentralWrapRef.current?.setAttribute('opacity', '1');
          romboCentralWrapRef.current?.setAttribute(
            'transform',
            `translate(${pt.x.toFixed(3)} ${pt.y.toFixed(3)}) scale(${sc.toFixed(4)}) translate(${-p3.x} ${-p3.y})`,
          );
        }

        const foldP = E.aSlide(clamp01((rp - 0.12) / 0.66));
        const aTx = G.aStartTx * foldP;
        const uTx = G.ureviaStartTx * foldP;
        const xRightTop =
          G.ureviaRightTopEnd -
          (G.ureviaRightTopEnd - G.ureviaRightTopStart) *
            E.ureviaReveal(clamp01((rp - 0.1) / 0.62));
        setAAndUrevia(aTx, uTx, xRightTop, foldP < 0.995);

        const legRev = clamp01((rp - 0.72) / 0.26);
        const rightP = 1 - E.legDraw(clamp01(legRev / 0.75));
        const leftP = 1 - E.legDraw(clamp01((legRev - 0.22) / 0.78));
        const barRightP = 1 - E.barDraw(clamp01(legRev / 0.55));
        const barLeftP = 1 - E.barDraw(clamp01((legRev - 0.28) / 0.55));
        setAFormation(leftP, rightP, barLeftP, barRightP, legRev === 0);

        glintOpenRef.current?.setAttribute('opacity', '0');
        glintCloseRef.current?.setAttribute('opacity', '0');
        return;
      }

      // Fase 1: 0.00-0.32 s | La A se forma
      const leftLegP = E.legDraw(segmentProgress(t, T.leftLegStart, T.leftLegEnd));
      const rightLegP = E.legDraw(segmentProgress(t, T.rightLegStart, T.rightLegEnd));
      const leftBarP = E.barDraw(segmentProgress(t, T.leftBarStart, T.leftBarEnd));
      const rightBarP = E.barDraw(segmentProgress(t, T.rightBarStart, T.rightBarEnd));
      const isAFull = t >= T.rightLegEnd + 0.005;
      setAFormation(leftLegP, rightLegP, leftBarP, rightBarP, isAFull);

      if (t > T.glintOpenStart && t < T.glintOpenEnd) {
        const gp = E.glint(segmentProgress(t, T.glintOpenStart, T.glintOpenEnd));
        const shift = -9.0 + 18.0 * gp;
        const env = Math.pow(Math.sin(gp * Math.PI), 0.5);
        glintOpenRef.current?.setAttribute(
          'transform',
          `translate(${shift.toFixed(2)} ${(-shift).toFixed(2)})`,
        );
        glintOpenRef.current?.setAttribute('opacity', env.toFixed(3));
      } else {
        glintOpenRef.current?.setAttribute('opacity', '0');
      }

      // Fase 2: 0.32-1.30 s | La A abre el nombre
      const openP = segmentProgress(t, T.openStart, T.openEnd);
      const aTx = G.aStartTx * (1 - E.aSlide(openP));
      const uTx = G.ureviaStartTx * (1 - E.ureviaSlide(openP));
      const revP = segmentProgress(t, T.openStart, T.revealRightEnd);
      const xRightTop =
        t <= T.openStart
          ? 100
          : G.ureviaRightTopStart +
            (G.ureviaRightTopEnd - G.ureviaRightTopStart) * E.ureviaReveal(revP);
      setAAndUrevia(aTx, uTx, xRightTop, t > T.openStart);

      // Fase 3: 0.60-1.72 s | El oro conduce la mirada
      const aTx60 = getATx(T.arcStart);
      const p0 = { x: G.romboInitCenter.x + aTx60, y: G.romboInitCenter.y };
      const c1 = { x: p0.x + G.arcC1Dx, y: G.arcC1Y };
      const c2 = { x: G.arcC2X, y: G.arcC2Y };
      const p3 = G.romboCentralCenter;

      if (t < T.arcStart) {
        romboCentralWrapRef.current?.setAttribute('opacity', '0');
        romboCentralWrapRef.current?.setAttribute(
          'transform',
          `translate(${p0.x.toFixed(3)} ${p0.y.toFixed(3)}) scale(${G.romboStartScale}) translate(${-p3.x} ${-p3.y})`,
        );
      } else if (t < T.arcEnd) {
        const rawArcP = segmentProgress(t, T.arcStart, T.arcEnd);
        const u = E.arcPath(rawArcP);
        const pt = cubicBezierPoint(p0, c1, c2, p3, u);
        const sc = G.romboStartScale + (1 - G.romboStartScale) * E.arcScale(rawArcP);
        romboCentralWrapRef.current?.setAttribute('opacity', '1');
        romboCentralWrapRef.current?.setAttribute(
          'transform',
          `translate(${pt.x.toFixed(3)} ${pt.y.toFixed(3)}) scale(${sc.toFixed(4)}) translate(${-p3.x} ${-p3.y})`,
        );
      } else {
        romboCentralWrapRef.current?.setAttribute('opacity', '1');
        romboCentralWrapRef.current?.removeAttribute('transform');
      }

      if (t > T.glintCloseStart && t < T.glintCloseEnd) {
        const gp = E.glint(segmentProgress(t, T.glintCloseStart, T.glintCloseEnd));
        const shift = -11.5 + 23.0 * gp;
        const env = Math.pow(Math.sin(gp * Math.PI), 0.45);
        glintCloseRef.current?.setAttribute(
          'transform',
          `translate(${shift.toFixed(2)} ${(-shift).toFixed(2)})`,
        );
        glintCloseRef.current?.setAttribute('opacity', env.toFixed(3));
      } else {
        glintCloseRef.current?.setAttribute('opacity', '0');
      }

      const linesP = E.linesOpen(segmentProgress(t, T.linesStart, T.linesEnd));
      setLines(linesP);
    };

    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (prefersReduced || !autoplay) {
      applyFrame(duration);
      return;
    }

    let rafId: number | null = null;
    let time = 0;
    let lastTs: number | null = null;
    let started = false;
    let isVisible = true;
    const rate = speed > 0 ? speed : 1;

    applyFrame(0);

    const tick = (ts: number) => {
      if (!isVisible) {
        lastTs = null;
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000) * rate;
      lastTs = ts;
      time += dt;

      if (time >= duration) {
        if (loop) {
          time = time % duration;
        } else {
          applyFrame(duration);
          onAnimationComplete?.();
          return;
        }
      }

      applyFrame(time);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (started) return;
      started = true;
      rafId = requestAnimationFrame(tick);
    };

    const observer =
      typeof IntersectionObserver !== 'undefined' && svgRef.current
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              isVisible = Boolean(entry?.isIntersecting);
              if (isVisible && !started) {
                startLoop();
              }
            },
            { threshold: 0.1 },
          )
        : null;

    if (observer && svgRef.current) {
      observer.observe(svgRef.current);
    } else {
      startLoop();
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [variant, autoplay, loop, speed, reducedMotion, onAnimationComplete]);

  // ------------------------------------------------------------------
  // VARIANTE: LOADER (indicador real basado en AureviaDiamond)
  // ------------------------------------------------------------------
  if (variant === 'loader') {
    return (
      <div
        role="status"
        aria-label={caption || 'Cargando AUREVIA'}
        className={`inline-flex flex-col items-center justify-center gap-3 select-none ${className}`}
      >
        <AureviaDiamond
          behavior="loader"
          size={targetWidth}
          color={colors.gold}
          withLines
          reducedMotion={reducedMotion}
        />
        {caption && (
          <span
            className="text-[10px] font-medium uppercase tracking-[0.28em] opacity-75"
            style={{ color: colors.ink }}
          >
            {caption}
          </span>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // VARIANTE: MONOGRAM (únicamente la A simétrica oficial + rombo dorado)
  // ------------------------------------------------------------------
  if (variant === 'monogram') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={AUREVIA_MOTION_CONFIG.monogramViewBox}
        width={targetWidth}
        height={Math.round((targetWidth * 78) / 94)}
        role="img"
        aria-label={ariaLabel}
        className={`inline-block shrink-0 select-none ${className}`}
      >
        <path fill={colors.ink} fillRule="evenodd" d={AUREVIA_OFFICIAL_PATHS.estructuraInicial} />
        <path
          fill={colors.ink}
          fillRule="evenodd"
          d={AUREVIA_OFFICIAL_PATHS.trazoIzquierdoInicial}
        />
        <path
          fill={colors.ink}
          fillRule="evenodd"
          d={AUREVIA_OFFICIAL_PATHS.trazoDerechoInicial}
        />
        <path fill={colors.gold} fillRule="evenodd" d={AUREVIA_OFFICIAL_PATHS.romboInicial} />
      </svg>
    );
  }

  // ------------------------------------------------------------------
  // VARIANTE: COMPACT (wordmark horizontal sin ornamento inferior)
  // ------------------------------------------------------------------
  if (variant === 'compact') {
    const heightPx = Math.round((targetWidth * 72) / 608);
    const letterPaths = (
      <>
        <path d={AUREVIA_OFFICIAL_PATHS.estructuraInicial} />
        <path d={AUREVIA_OFFICIAL_PATHS.trazoIzquierdoInicial} />
        <path d={AUREVIA_OFFICIAL_PATHS.trazoDerechoInicial} />
        <path d={AUREVIA_OFFICIAL_PATHS.letraU} />
        <path d={AUREVIA_OFFICIAL_PATHS.letraR} />
        <path d={AUREVIA_OFFICIAL_PATHS.letraE} />
        <path d={AUREVIA_OFFICIAL_PATHS.letraV} />
        <path d={AUREVIA_OFFICIAL_PATHS.letraI} />
        <path d={AUREVIA_OFFICIAL_PATHS.estructuraFinal} />
        <path d={AUREVIA_OFFICIAL_PATHS.trazoIzquierdoFinal} />
        <path d={AUREVIA_OFFICIAL_PATHS.trazoDerechoFinal} />
      </>
    );

    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={AUREVIA_MOTION_CONFIG.compactViewBox}
        width={targetWidth}
        height={heightPx}
        role="img"
        aria-label={ariaLabel}
        className={`inline-block shrink-0 select-none ${interactiveGoldHover ? 'aurevia-nav-logo-svg' : ''} ${className}`}
      >
        {interactiveGoldHover && (
          <defs>
            <clipPath id={`${uid}-compact-letters`} clipPathUnits="userSpaceOnUse">
              {letterPaths}
            </clipPath>
            <linearGradient id={`${uid}-compact-sheen`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFF7E2" stopOpacity="0" />
              <stop offset="28%" stopColor="#E6C987" stopOpacity="0.28" />
              <stop offset="50%" stopColor="#FFFBF0" stopOpacity="0.92" />
              <stop offset="72%" stopColor="#D9B66F" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#FFF7E2" stopOpacity="0" />
            </linearGradient>
          </defs>
        )}
        <g
          fill={colors.ink}
          fillRule="evenodd"
          className={interactiveGoldHover ? 'aurevia-nav-logo-letters' : undefined}
        >
          {letterPaths}
        </g>
        {interactiveGoldHover && (
          <g clipPath={`url(#${uid}-compact-letters)`} aria-hidden="true" className="pointer-events-none">
            <rect
              className="aurevia-nav-logo-sheen"
              x="-240"
              y="10"
              width="210"
              height="96"
              fill={`url(#${uid}-compact-sheen)`}
            />
          </g>
        )}
        <g
          fill={colors.gold}
          fillRule="evenodd"
          className={interactiveGoldHover ? 'aurevia-nav-logo-diamonds' : undefined}
        >
          <path d={AUREVIA_OFFICIAL_PATHS.romboInicial} />
          <path d={AUREVIA_OFFICIAL_PATHS.romboFinal} />
        </g>
      </svg>
    );
  }

  // ------------------------------------------------------------------
  // VARIANTE: SIGNATURE (firma discreta de marca con ornamento y leyenda opcional)
  // ------------------------------------------------------------------
  if (variant === 'signature') {
    const heightPx = Math.round((targetWidth * 109) / 608);
    return (
      <div className={`inline-flex flex-col items-center gap-1.5 select-none ${className}`}>
        {caption && (
          <span
            className="text-[9px] font-medium uppercase tracking-[0.28em] opacity-65"
            style={{ color: colors.ink }}
          >
            {caption}
          </span>
        )}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={AUREVIA_MOTION_CONFIG.staticViewBox}
          width={targetWidth}
          height={heightPx}
          role="img"
          aria-label={ariaLabel}
          className="inline-block shrink-0"
        >
          <g fill={colors.ink} fillRule="evenodd">
            <path d={AUREVIA_OFFICIAL_PATHS.estructuraInicial} />
            <path d={AUREVIA_OFFICIAL_PATHS.trazoIzquierdoInicial} />
            <path d={AUREVIA_OFFICIAL_PATHS.trazoDerechoInicial} />
            <path d={AUREVIA_OFFICIAL_PATHS.letraU} />
            <path d={AUREVIA_OFFICIAL_PATHS.letraR} />
            <path d={AUREVIA_OFFICIAL_PATHS.letraE} />
            <path d={AUREVIA_OFFICIAL_PATHS.letraV} />
            <path d={AUREVIA_OFFICIAL_PATHS.letraI} />
            <path d={AUREVIA_OFFICIAL_PATHS.estructuraFinal} />
            <path d={AUREVIA_OFFICIAL_PATHS.trazoIzquierdoFinal} />
            <path d={AUREVIA_OFFICIAL_PATHS.trazoDerechoFinal} />
          </g>
          <g fill={colors.gold} fillRule="evenodd">
            <path d={AUREVIA_OFFICIAL_PATHS.romboInicial} />
            <path d={AUREVIA_OFFICIAL_PATHS.romboFinal} />
            {showOrnament && (
              <>
                <path d={AUREVIA_OFFICIAL_PATHS.romboCentral} />
                <path d={AUREVIA_OFFICIAL_PATHS.lineaIzquierda} />
                <path d={AUREVIA_OFFICIAL_PATHS.lineaDerecha} />
              </>
            )}
          </g>
        </svg>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // VARIANTE: STATIC (logo completo estático oficial)
  // ------------------------------------------------------------------
  if (variant === 'static') {
    const vb = showOrnament
      ? AUREVIA_MOTION_CONFIG.staticViewBox
      : AUREVIA_MOTION_CONFIG.compactViewBox;
    const hRatio = showOrnament ? 109 / 608 : 72 / 608;
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={vb}
        width={targetWidth}
        height={Math.round(targetWidth * hRatio)}
        role="img"
        aria-label={ariaLabel}
        className={`inline-block max-w-full h-auto shrink-0 select-none ${className}`}
      >
        <g fill={colors.ink} fillRule="evenodd">
          <path d={AUREVIA_OFFICIAL_PATHS.estructuraInicial} />
          <path d={AUREVIA_OFFICIAL_PATHS.trazoIzquierdoInicial} />
          <path d={AUREVIA_OFFICIAL_PATHS.trazoDerechoInicial} />
          <path d={AUREVIA_OFFICIAL_PATHS.letraU} />
          <path d={AUREVIA_OFFICIAL_PATHS.letraR} />
          <path d={AUREVIA_OFFICIAL_PATHS.letraE} />
          <path d={AUREVIA_OFFICIAL_PATHS.letraV} />
          <path d={AUREVIA_OFFICIAL_PATHS.letraI} />
          <path d={AUREVIA_OFFICIAL_PATHS.estructuraFinal} />
          <path d={AUREVIA_OFFICIAL_PATHS.trazoIzquierdoFinal} />
          <path d={AUREVIA_OFFICIAL_PATHS.trazoDerechoFinal} />
        </g>
        <g fill={colors.gold} fillRule="evenodd">
          <path d={AUREVIA_OFFICIAL_PATHS.romboInicial} />
          <path d={AUREVIA_OFFICIAL_PATHS.romboFinal} />
          {showOrnament && (
            <>
              <path d={AUREVIA_OFFICIAL_PATHS.romboCentral} />
              <path d={AUREVIA_OFFICIAL_PATHS.lineaIzquierda} />
              <path d={AUREVIA_OFFICIAL_PATHS.lineaDerecha} />
            </>
          )}
        </g>
      </svg>
    );
  }

  // ------------------------------------------------------------------
  // VARIANTE: ANIMATED (firma animada oficial aprobada de 4,00 s)
  // ------------------------------------------------------------------
  const lLen = LEFT_STROKE_LEN.toFixed(2);
  const rLen = RIGHT_STROKE_LEN.toFixed(2);
  const P = AUREVIA_OFFICIAL_PATHS;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={AUREVIA_MOTION_CONFIG.outerViewBox}
      style={{ width: '100%', maxWidth: `${targetWidth}px`, height: 'auto' }}
      role="img"
      aria-label={ariaLabel}
      className={`block overflow-visible bg-transparent select-none ${className}`}
    >
      <title>AUREVIA · Ceremonia</title>
      <defs>
        <clipPath id={`${uid}-clip-a-izq`} clipPathUnits="userSpaceOnUse">
          <path d="M 14 14 L 63.4 14 L 63.4 33 L 63.0 98 L 14 98 Z" />
        </clipPath>
        <clipPath id={`${uid}-clip-a-der`} clipPathUnits="userSpaceOnUse">
          <path d="M 62.6 14 L 112 14 L 112 98 L 63.0 98 L 62.6 33 Z" />
        </clipPath>

        <mask id={`${uid}-mask-a-estructura`} maskUnits="userSpaceOnUse" x="14" y="14" width="98" height="86">
          <rect x="14" y="14" width="98" height="86" fill="#000000" />
          <g clipPath={`url(#${uid}-clip-a-izq)`}>
            <path
              ref={aLeftStrokeRef}
              d="M 27 96 L 63 19"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="44"
              strokeLinecap="butt"
              strokeDasharray={lLen}
              strokeDashoffset={lLen}
            />
          </g>
          <g clipPath={`url(#${uid}-clip-a-der)`}>
            <path
              ref={aRightStrokeRef}
              d="M 63 17 L 99 96"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="44"
              strokeLinecap="butt"
              strokeDasharray={rLen}
              strokeDashoffset={rLen}
            />
          </g>
          <rect ref={aFullOpenRef} x="14" y="14" width="98" height="86" fill="#FFFFFF" opacity="0" />
        </mask>

        <clipPath id={`${uid}-clip-trazo-izq`} clipPathUnits="userSpaceOnUse">
          <rect ref={trazoIzqRectRef} x="49" y="64" width="0" height="6" />
        </clipPath>
        <clipPath id={`${uid}-clip-trazo-der`} clipPathUnits="userSpaceOnUse">
          <rect ref={trazoDerRectRef} x="77" y="64" width="0" height="6" />
        </clipPath>

        <clipPath id={`${uid}-clip-urevia-izq`} clipPathUnits="userSpaceOnUse">
          <path ref={ureviaLeftEdgeRef} d="M 320.94 10 L 680 10 L 680 108 L 362.24 108 Z" />
        </clipPath>
        <clipPath id={`${uid}-clip-urevia-der`} clipPathUnits="userSpaceOnUse">
          <path ref={ureviaRightEdgeRef} d="M 100 10 L 100 10 L 100 108 L 100 108 Z" />
        </clipPath>

        <clipPath id={`${uid}-clip-rombo-inicial`} clipPathUnits="userSpaceOnUse">
          <path d={P.romboInicial} />
        </clipPath>
        <clipPath id={`${uid}-clip-rombo-central`} clipPathUnits="userSpaceOnUse">
          <path d={P.romboCentral} />
        </clipPath>

        <linearGradient id={`${uid}-grad-glint-open`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={colors.glintPeak} stopOpacity="0" />
          <stop offset="32%" stopColor={colors.glintStart} stopOpacity="0.22" />
          <stop offset="50%" stopColor={colors.glintPeak} stopOpacity="0.78" />
          <stop offset="68%" stopColor={colors.glintStart} stopOpacity="0.22" />
          <stop offset="100%" stopColor={colors.glintPeak} stopOpacity="0" />
        </linearGradient>

        <linearGradient id={`${uid}-grad-glint-close`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={colors.glintPeak} stopOpacity="0" />
          <stop offset="28%" stopColor={colors.glintStart} stopOpacity="0.34" />
          <stop offset="44%" stopColor={colors.glintPeak} stopOpacity="0.96" />
          <stop offset="50%" stopColor={colors.glintPeak} stopOpacity="1" />
          <stop offset="56%" stopColor={colors.glintPeak} stopOpacity="0.96" />
          <stop offset="72%" stopColor={colors.glintStart} stopOpacity="0.34" />
          <stop offset="100%" stopColor={colors.glintPeak} stopOpacity="0" />
        </linearGradient>

        <clipPath id={`${uid}-clip-linea-izq`} clipPathUnits="userSpaceOnUse">
          <rect ref={lineaIzqRectRef} x="314" y="120" width="0" height="7" />
        </clipPath>
        <clipPath id={`${uid}-clip-linea-der`} clipPathUnits="userSpaceOnUse">
          <rect ref={lineaDerRectRef} x="338" y="120" width="0" height="7" />
        </clipPath>
      </defs>

      {/* CAPA 1 (FONDO): Ornamento inferior y rombo móvil */}
      <g>
        <g ref={romboCentralWrapRef} opacity="0">
          <path fill={colors.gold} d={P.romboCentral} />
          <g clipPath={`url(#${uid}-clip-rombo-central)`}>
            <rect
              ref={glintCloseRef}
              x="315"
              y="112.5"
              width="22"
              height="22"
              fill={`url(#${uid}-grad-glint-close)`}
              opacity="0"
            />
          </g>
        </g>
        <path fill={colors.gold} clipPath={`url(#${uid}-clip-linea-izq)`} d={P.lineaIzquierda} />
        <path fill={colors.gold} clipPath={`url(#${uid}-clip-linea-der)`} d={P.lineaDerecha} />
      </g>

      {/* CAPA 2 (INTERMEDIA): Bloque UREVIA */}
      <g clipPath={`url(#${uid}-clip-urevia-izq)`}>
        <g ref={bloqueUreviaRef} clipPath={`url(#${uid}-clip-urevia-der)`} transform="translate(208 0)">
          <path fill={colors.ink} fillRule="evenodd" d={P.letraU} />
          <path fill={colors.ink} fillRule="evenodd" d={P.letraR} />
          <path fill={colors.ink} fillRule="evenodd" d={P.letraE} />
          <path fill={colors.ink} fillRule="evenodd" d={P.letraV} />
          <path fill={colors.ink} fillRule="evenodd" d={P.letraI} />
          <g>
            <path fill={colors.ink} fillRule="evenodd" d={P.estructuraFinal} />
            <path fill={colors.ink} fillRule="evenodd" d={P.trazoIzquierdoFinal} />
            <path fill={colors.ink} fillRule="evenodd" d={P.trazoDerechoFinal} />
            <path fill={colors.gold} fillRule="evenodd" d={P.romboFinal} />
          </g>
        </g>
      </g>

      {/* CAPA 3 (PRIMER PLANO): Primera A simétrica */}
      <g ref={aInicialRef} transform="translate(263 0)">
        <path
          fill={colors.ink}
          fillRule="evenodd"
          mask={`url(#${uid}-mask-a-estructura)`}
          d={P.estructuraInicial}
        />
        <path
          fill={colors.ink}
          fillRule="evenodd"
          clipPath={`url(#${uid}-clip-trazo-izq)`}
          d={P.trazoIzquierdoInicial}
        />
        <path
          fill={colors.ink}
          fillRule="evenodd"
          clipPath={`url(#${uid}-clip-trazo-der)`}
          d={P.trazoDerechoInicial}
        />
        <path fill={colors.gold} fillRule="evenodd" d={P.romboInicial} />
        <g clipPath={`url(#${uid}-clip-rombo-inicial)`}>
          <rect
            ref={glintOpenRef}
            x="55"
            y="59"
            width="16"
            height="16"
            fill={`url(#${uid}-grad-glint-open)`}
            opacity="0"
          />
        </g>
      </g>
    </svg>
  );
});
