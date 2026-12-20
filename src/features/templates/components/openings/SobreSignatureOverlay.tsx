import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { AureviaLivingBackground } from '@/components/cinematic/AureviaLivingBackground';
import type { OpeningRuntimeContext } from './OpeningShell';

const PAPER_GRAIN_SVG =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E\")";

/**
 * Filtra globalmente los textos del sello del sobre:
 * - Elimina textos largos, con guiones o códigos con año (como "ABS - 27" / "ABS · 27")
 *   que provocan saltos de línea, descentrado o desbordamiento visual.
 * - Conserva únicamente monogramas cortos y simétricos que encajan en una sola línea.
 */
export function resolveSealMonogram(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const normalized = raw.trim().replace(/\s+/g, ' ');
  if (!normalized) return null;
  if (/[\r\n\-–—]/.test(normalized)) return null;
  if (normalized.length > 5) return null;
  if (normalized.length > 3 && /\d/.test(normalized)) return null;
  return normalized;
}

/**
 * 06 — SOBRE SIGNATURE
 * Evolución perfeccionada de la apertura oficial de sobre (`envelope_seal`):
 * Papel texturizado premium, solapa triangular 3D, sello metálico con monograma opcional,
 * carta interior con portada real y transición cinematográfica hacia el fondo aprobado.
 */
export function SobreSignatureScene({
  ctx,
  onEnvelopeClick,
}: {
  ctx: OpeningRuntimeContext;
  onEnvelopeClick?: () => void;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const envelopeGroupRef = useRef<HTMLDivElement | null>(null);
  const flapRef = useRef<HTMLDivElement | null>(null);
  const sealRef = useRef<HTMLDivElement | null>(null);
  const sealGlowRef = useRef<HTMLDivElement | null>(null);
  const sealRingRef = useRef<HTMLDivElement | null>(null);
  const sealTextRef = useRef<HTMLSpanElement | null>(null);
  const letterCardRef = useRef<HTMLDivElement | null>(null);
  const pocketFrontRef = useRef<HTMLDivElement | null>(null);
  const captionRef = useRef<HTMLDivElement | null>(null);

  const candidateMonogram = useMemo(() => resolveSealMonogram(ctx.monogram), [ctx.monogram]);
  const [hideSealText, setHideSealText] = useState(false);

  useLayoutEffect(() => {
    setHideSealText(false);
    if (!candidateMonogram) return;
    const measureFit = () => {
      const ring = sealRingRef.current;
      const text = sealTextRef.current;
      if (!ring || !text) return;
      const maxInnerWidth = ring.clientWidth - 10;
      const maxInnerHeight = ring.clientHeight - 10;
      const overflows =
        text.scrollWidth > maxInnerWidth ||
        text.scrollHeight > maxInnerHeight ||
        text.getClientRects().length > 1;
      setHideSealText(overflows);
    };
    measureFit();
    window.addEventListener('resize', measureFit, { passive: true });
    return () => window.removeEventListener('resize', measureFit);
  }, [candidateMonogram]);

  const displaySealMonogram = candidateMonogram && !hideSealText ? candidateMonogram : null;

  const paperSurface = ctx.config.theme.surfaceColor || (ctx.darkBg ? '#1D2420' : '#FAF6EE');
  const paperDeep = ctx.darkBg ? ctx.bg : '#EFE6D7';
  const sealText = ctx.darkBg ? '#141210' : '#FFFDFA';

  useEffect(() => {
    if (ctx.phase !== 'animating') return;
    const dur = Math.max(2.0, Math.min(3.2, ctx.durationMs / 1000));

    const g = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: ctx.finish });

      // 1. Respuesta táctil + iluminación del sello metálico
      tl.to(envelopeGroupRef.current, { scale: 0.975, duration: dur * 0.08, ease: 'power2.out' }, 0)
        .to(envelopeGroupRef.current, { scale: 1, duration: dur * 0.1, ease: 'power2.out' }, dur * 0.08)
        .to(sealGlowRef.current, { opacity: 1, scale: 1.55, duration: dur * 0.2, ease: 'power2.out' }, 0.04)
        .to(captionRef.current, { opacity: 0, y: 10, duration: dur * 0.18, ease: 'power2.in' }, 0.04)

        // 2. El sello se desprende suavemente
        .to(sealRef.current, { scale: 1.12, opacity: 0, y: -8, duration: dur * 0.2, ease: 'power2.inOut' }, dur * 0.14)

        // 3. Apertura tridimensional natural de la solapa superior
        .to(
          flapRef.current,
          {
            rotateX: -176,
            duration: dur * 0.36,
            ease: 'power3.inOut',
          },
          dur * 0.2,
        )
        .set(flapRef.current, { zIndex: 5 }, dur * 0.38)

        // 4. La invitación interior emerge progresivamente del sobre
        .to(
          letterCardRef.current,
          {
            y: -96,
            scale: 1.03,
            opacity: 1,
            duration: dur * 0.36,
            ease: 'power3.out',
          },
          dur * 0.38,
        )

        // 5. El sobre desciende y se desvanece mientras la tarjeta se expande hacia la portada
        .to(
          pocketFrontRef.current,
          { y: 110, opacity: 0, duration: dur * 0.34, ease: 'power2.in' },
          dur * 0.56,
        )
        .to(
          flapRef.current,
          { y: 110, opacity: 0, duration: dur * 0.34, ease: 'power2.in' },
          dur * 0.56,
        )
        .to(
          letterCardRef.current,
          {
            y: 0,
            scale: 1.18,
            opacity: 0,
            duration: dur * 0.38,
            ease: 'power2.inOut',
          },
          dur * 0.62,
        )

        // 6. Disolución fluida del fondo de apertura hacia la portada real
        .to(
          rootRef.current,
          { opacity: 0, duration: dur * 0.34, ease: 'power2.out' },
          dur * 0.66,
        );
    }, rootRef);

    return () => g.revert();
  }, [ctx.phase, ctx.durationMs, ctx.finish]);

  return (
    <div
      ref={rootRef}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-4 pb-20 pt-8"
      style={{ backgroundColor: ctx.bg }}
    >
      {/* Fondo ambiental aprobado de Aurevia */}
      <AureviaLivingBackground config={ctx.config} className="!absolute inset-0 z-0" />

      {/* Encabezado discreto superior */}
      <div
        ref={captionRef}
        className="relative z-20 mb-7 text-center transition-opacity duration-300"
      >
        <p
          className="text-[10px] font-semibold uppercase tracking-[0.34em]"
          style={{ color: ctx.accent }}
        >
          {ctx.title}
        </p>
        <p
          className="mt-1.5 font-serif text-2xl font-light tracking-wide sm:text-3xl"
          style={{
            color: ctx.darkBg ? ctx.secondary : ctx.primary,
            fontFamily: `"${ctx.fontHeading}", Georgia, serif`,
          }}
        >
          {ctx.honorees}
        </p>
      </div>

      {/* Objeto físico 3D: Sobre Signature */}
      <div
        ref={envelopeGroupRef}
        onClick={
          ctx.phase === 'idle'
            ? (e) => {
                e.stopPropagation();
                onEnvelopeClick?.();
              }
            : undefined
        }
        role={ctx.phase === 'idle' ? 'button' : undefined}
        tabIndex={ctx.phase === 'idle' ? 0 : -1}
        aria-label={`Abrir sobre de ${ctx.honorees}`}
        onKeyDown={(e) => {
          if (ctx.phase === 'idle' && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onEnvelopeClick?.();
          }
        }}
        className={`relative z-20 h-[230px] w-[320px] sm:h-[270px] sm:w-[410px] ${
          ctx.phase === 'idle' ? 'cursor-pointer' : 'pointer-events-none'
        }`}
        style={{ perspective: '1400px' }}
      >
        {/* Sombra realista debajo del sobre */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-4 -bottom-6 h-12 rounded-full blur-2xl"
          style={{
            background: ctx.darkBg ? 'rgba(0,0,0,0.68)' : 'rgba(52,45,39,0.22)',
          }}
        />

        {/* Interior del sobre */}
        <div
          className="absolute inset-0 overflow-hidden rounded-[14px] border"
          style={{
            backgroundColor: paperDeep,
            backgroundImage: PAPER_GRAIN_SVG,
            borderColor: `${ctx.accent}45`,
          }}
        />

        {/* Carta interior de la invitación (emerge al abrir) */}
        <div
          ref={letterCardRef}
          className="absolute inset-x-4 bottom-4 top-5 z-10 flex flex-col items-center justify-center overflow-hidden rounded-[10px] border p-4 text-center shadow-xl"
          style={{
            backgroundColor: ctx.bg,
            borderColor: `${ctx.accent}55`,
          }}
        >
          {ctx.heroUrl && (
            <img
              src={ctx.heroUrl}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
            />
          )}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: ctx.darkBg
                ? 'linear-gradient(180deg, rgba(16,14,12,0.55), rgba(16,14,12,0.82))'
                : 'linear-gradient(180deg, rgba(255,253,250,0.68), rgba(250,247,242,0.88))',
            }}
          />
          <div className="relative z-10">
            <span
              className="block text-[9px] font-semibold uppercase tracking-[0.3em]"
              style={{ color: ctx.accent }}
            >
              Estás invitado
            </span>
            <p
              className="mt-1 font-serif text-2xl font-medium sm:text-3xl"
              style={{
                color: ctx.darkBg ? ctx.secondary : ctx.primary,
                fontFamily: `"${ctx.fontHeading}", Georgia, serif`,
              }}
            >
              {ctx.honorees}
            </p>
          </div>
        </div>

        {/* Bolsillo frontal con pliegues geométricos de papel */}
        <div
          ref={pocketFrontRef}
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[14px] border shadow-[0_24px_54px_-18px_rgba(0,0,0,0.34)]"
          style={{
            borderColor: `${ctx.accent}58`,
            backgroundColor: paperSurface,
            backgroundImage: PAPER_GRAIN_SVG,
          }}
        >
          {/* Pliegue lateral izquierdo */}
          <div
            className="absolute inset-0"
            style={{
              clipPath: 'polygon(0 0, 50% 54%, 0 100%)',
              background: ctx.darkBg
                ? 'linear-gradient(115deg, rgba(255,255,255,0.06), rgba(0,0,0,0.18))'
                : 'linear-gradient(115deg, rgba(255,255,255,0.55), rgba(135,102,55,0.08))',
            }}
          />
          {/* Pliegue lateral derecho */}
          <div
            className="absolute inset-0"
            style={{
              clipPath: 'polygon(100% 0, 50% 54%, 100% 100%)',
              background: ctx.darkBg
                ? 'linear-gradient(245deg, rgba(255,255,255,0.05), rgba(0,0,0,0.22))'
                : 'linear-gradient(245deg, rgba(255,255,255,0.48), rgba(135,102,55,0.10))',
            }}
          />
          {/* Pliegue inferior */}
          <div
            className="absolute inset-0"
            style={{
              clipPath: 'polygon(0 100%, 50% 46%, 100% 100%)',
              background: ctx.darkBg
                ? 'linear-gradient(0deg, rgba(0,0,0,0.28), rgba(255,255,255,0.05))'
                : 'linear-gradient(0deg, rgba(135,102,55,0.12), rgba(255,255,255,0.62))',
            }}
          />
          {/* Filo metálico sutil */}
          <div
            className="absolute inset-[1px] rounded-[13px] border"
            style={{ borderColor: `${ctx.accent}28` }}
          />
        </div>

        {/* Solapa superior 3D */}
        <div
          ref={flapRef}
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[58%] origin-top will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <div
            className="h-full w-full rounded-t-[14px]"
            style={{
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              backgroundColor: paperSurface,
              backgroundImage: `${PAPER_GRAIN_SVG}, linear-gradient(180deg, rgba(255,255,255,${ctx.darkBg ? '0.09' : '0.68'}) 0%, rgba(0,0,0,${ctx.darkBg ? '0.26' : '0.06'}) 100%)`,
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35)',
            }}
          />
        </div>

        {/* Sello metálico/lacre decorativo (con monograma solo si encaja con simetría perfecta) */}
        <div
          ref={sealRef}
          className="pointer-events-none absolute left-1/2 top-[53%] z-40 flex h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-[0_12px_28px_rgba(0,0,0,0.35)] transition-transform duration-300 hover:scale-105 sm:h-[82px] sm:w-[82px]"
          style={{
            background: `radial-gradient(circle at 32% 28%, ${ctx.secondary} 0%, ${ctx.accent} 58%, ${ctx.primary} 100%)`,
            border: `2px solid ${ctx.secondary}99`,
          }}
        >
          <div
            ref={sealGlowRef}
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 rounded-full opacity-0 blur-xl"
            style={{ backgroundColor: `${ctx.accent}88` }}
          />
          <div
            ref={sealRingRef}
            className="relative flex h-[58px] w-[58px] items-center justify-center overflow-hidden rounded-full border sm:h-[66px] sm:w-[66px]"
            style={{
              borderColor: `${sealText}55`,
              boxShadow: `inset 0 1px 4px rgba(255,255,255,0.28), inset 0 -2px 5px rgba(0,0,0,0.24)`,
            }}
          >
            {displaySealMonogram ? (
              <span
                ref={sealTextRef}
                className="whitespace-nowrap pl-[0.08em] text-center font-serif text-sm font-semibold leading-none tracking-[0.08em] sm:text-base"
                style={{
                  color: sealText,
                  fontFamily: `"${ctx.fontHeading}", Georgia, serif`,
                }}
              >
                {displaySealMonogram}
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="h-[38px] w-[38px] rounded-full border sm:h-[44px] sm:w-[44px]"
                style={{
                  borderColor: `${sealText}38`,
                  background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.24) 0%, transparent 65%)`,
                }}
              />
            )}
          </div>
        </div>
      </div>

      {ctx.phase === 'idle' && (
        <p
          className="relative z-20 mt-6 text-[11px] font-medium uppercase tracking-[0.24em] opacity-75"
          style={{ color: ctx.darkBg ? ctx.secondary : ctx.primary }}
        >
          Toca el sello para abrir tu invitación
        </p>
      )}
    </div>
  );
}
