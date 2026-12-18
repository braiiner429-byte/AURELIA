import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { AureviaLivingBackground } from '@/components/cinematic/AureviaLivingBackground';
import type { OpeningRuntimeContext } from './OpeningShell';

/* ============================================================================
   02 — KINETIC EDITORIAL (Tipografía monumental + ventanas fotográficas GSAP)
   ============================================================================ */
export function KineticEditorialScene({ ctx }: { ctx: OpeningRuntimeContext }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const topWordRef = useRef<HTMLDivElement | null>(null);
  const bottomWordRef = useRef<HTMLDivElement | null>(null);
  const windowRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);

  const words = ctx.honorees.split(/\s+/);
  const mid = Math.max(1, Math.ceil(words.length / 2));
  const line1 = words.slice(0, mid).join(' ');
  const line2 = words.slice(mid).join(' ') || ctx.monogram;

  useEffect(() => {
    if (ctx.phase !== 'animating') return;
    const dur = ctx.durationMs / 1000;
    const g = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: ctx.finish });
      tl.to(topWordRef.current, { xPercent: -14, y: -36, opacity: 0.2, duration: dur * 0.55, ease: 'power3.inOut' }, 0)
        .to(bottomWordRef.current, { xPercent: 14, y: 36, opacity: 0.2, duration: dur * 0.55, ease: 'power3.inOut' }, 0)
        .fromTo(
          windowRef.current,
          { clipPath: 'inset(42% 38% 42% 38% round 999px)', scale: 1.08, opacity: 0.85 },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', scale: 1, opacity: 1, duration: dur * 0.62, ease: 'power3.inOut' },
          dur * 0.1,
        )
        .to(backdropRef.current, { opacity: 0, duration: dur * 0.35, ease: 'power2.out' }, dur * 0.65);
    }, rootRef);
    return () => g.revert();
  }, [ctx.phase, ctx.durationMs, ctx.finish]);

  return (
    <div ref={rootRef} className="relative flex h-full w-full items-center justify-center">
      <div
        ref={backdropRef}
        className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
        style={{ backgroundColor: ctx.bg }}
      >
        <AureviaLivingBackground config={ctx.config} className="!absolute inset-0 z-0" />

        {ctx.heroUrl && (
          <div
            ref={windowRef}
            className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
            style={{ clipPath: 'inset(46% 42% 46% 42% round 999px)' }}
          >
            <img src={ctx.heroUrl} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-black/25" />
          </div>
        )}

        <div className="relative z-20 max-w-4xl">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.34em]" style={{ color: ctx.accent }}>
            {ctx.title}
          </p>
          <div
            ref={topWordRef}
            className="font-serif text-[clamp(2.6rem,9vw,6.8rem)] font-light leading-[0.95] tracking-[-0.02em]"
            style={{ color: ctx.darkBg ? ctx.secondary : ctx.primary, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
          >
            {line1}
          </div>
          <div
            ref={bottomWordRef}
            className="mt-1 font-serif text-[clamp(2.4rem,8.5vw,6.2rem)] italic font-light leading-[0.98]"
            style={{ color: ctx.accent, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
          >
            {line2}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   05 — CINEMATIC APERTURE (Línea luminosa + obturador expansivo SVG/CSS)
   ============================================================================ */
export function CinematicApertureScene({ ctx }: { ctx: OpeningRuntimeContext }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const topBladeRef = useRef<HTMLDivElement | null>(null);
  const bottomBladeRef = useRef<HTMLDivElement | null>(null);
  const slitLineRef = useRef<HTMLDivElement | null>(null);
  const photoRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ctx.phase !== 'animating') return;
    const dur = ctx.durationMs / 1000;
    const g = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: ctx.finish });
      tl.to(slitLineRef.current, { scaleX: 1, opacity: 1, duration: dur * 0.24, ease: 'power2.out' }, 0)
        .to(topBladeRef.current, { yPercent: -102, duration: dur * 0.56, ease: 'power3.inOut' }, dur * 0.2)
        .to(bottomBladeRef.current, { yPercent: 102, duration: dur * 0.56, ease: 'power3.inOut' }, dur * 0.2)
        .to(slitLineRef.current, { opacity: 0, duration: dur * 0.2 }, dur * 0.35)
        .fromTo(photoRef.current, { scale: 1.08, opacity: 0.7 }, { scale: 1, opacity: 1, duration: dur * 0.6, ease: 'power2.out' }, dur * 0.22)
        .to(titleRef.current, { opacity: 0, y: -16, duration: dur * 0.28 }, dur * 0.68)
        .to(rootRef.current, { opacity: 0, duration: dur * 0.26 }, dur * 0.74);
    }, rootRef);
    return () => g.revert();
  }, [ctx.phase, ctx.durationMs, ctx.finish]);

  return (
    <div ref={rootRef} className="relative flex h-full w-full items-center justify-center overflow-hidden">
      {/* Fotografía descubierta detrás del obturador */}
      <div ref={photoRef} className="absolute inset-0" style={{ backgroundColor: ctx.bg }}>
        {ctx.heroUrl && <img src={ctx.heroUrl} alt="" className="h-full w-full object-cover opacity-85" />}
      </div>

      {/* Hojas del obturador editorial */}
      <div ref={topBladeRef} className="absolute inset-x-0 top-0 z-10 h-1/2" style={{ backgroundColor: ctx.bg }} />
      <div ref={bottomBladeRef} className="absolute inset-x-0 bottom-0 z-10 h-1/2" style={{ backgroundColor: ctx.bg }} />

      {/* Línea luminosa central */}
      <div
        ref={slitLineRef}
        className="pointer-events-none absolute inset-x-8 top-1/2 z-20 h-[2px] -translate-y-1/2 scale-x-[0.22] opacity-85"
        style={{
          background: `linear-gradient(90deg, transparent, ${ctx.accent}, #FFF9EE, ${ctx.accent}, transparent)`,
          boxShadow: `0 0 22px ${ctx.accent}`,
        }}
      />

      <div ref={titleRef} className="relative z-20 px-6 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.34em]" style={{ color: ctx.accent }}>
          {ctx.monogram}
        </p>
        <h2
          className="mt-2 font-serif text-4xl font-light sm:text-6xl"
          style={{ color: ctx.darkBg ? ctx.secondary : ctx.primary, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
        >
          {ctx.honorees}
        </h2>
      </div>
    </div>
  );
}

/* ============================================================================
   08 — LIGHT SCULPTURE (Trazos SVG luminosos + expansión espacial)
   ============================================================================ */
export function LightSculptureScene({ ctx }: { ctx: OpeningRuntimeContext }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const ringRef = useRef<SVGEllipseElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const path = pathRef.current;
    if (path) {
      const len = path.getTotalLength();
      path.style.strokeDasharray = `${len}`;
      path.style.strokeDashoffset = `${len}`;
      gsap.to(path, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.out' });
    }
  }, []);

  useEffect(() => {
    if (ctx.phase !== 'animating') return;
    const dur = ctx.durationMs / 1000;
    const g = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: ctx.finish });
      tl.to([pathRef.current, ringRef.current], {
        scale: 2.3,
        transformOrigin: '50% 50%',
        opacity: 0,
        duration: dur * 0.72,
        ease: 'power3.inOut',
      }, 0)
        .to(contentRef.current, { scale: 1.06, opacity: 0, duration: dur * 0.5, ease: 'power2.out' }, dur * 0.18)
        .to(rootRef.current, { opacity: 0, duration: dur * 0.35, ease: 'power2.out' }, dur * 0.65);
    }, rootRef);
    return () => g.revert();
  }, [ctx.phase, ctx.durationMs, ctx.finish]);

  return (
    <div
      ref={rootRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{ backgroundColor: ctx.bg }}
    >
      <AureviaLivingBackground config={ctx.config} className="!absolute inset-0 z-0" />

      <svg
        viewBox="0 0 360 360"
        className="pointer-events-none relative z-10 h-[270px] w-[270px] sm:h-[340px] sm:w-[340px]"
        aria-hidden="true"
      >
        <defs>
          <filter id="aureviaLightGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <ellipse
          ref={ringRef}
          cx="180"
          cy="180"
          rx="142"
          ry="142"
          fill="none"
          stroke={ctx.accent}
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <path
          ref={pathRef}
          d="M 180 28 C 266 28, 332 94, 332 180 C 332 266, 266 332, 180 332 C 94 332, 28 266, 28 180 C 28 94, 94 28, 180 28 Z"
          fill="none"
          stroke={ctx.accent}
          strokeWidth="1.8"
          filter="url(#aureviaLightGlow)"
        />
      </svg>

      <div ref={contentRef} className="pointer-events-none absolute z-20 px-6 text-center">
        <span
          className="block font-serif text-5xl font-light tracking-[0.14em] sm:text-6xl"
          style={{ color: ctx.darkBg ? ctx.secondary : ctx.primary, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
        >
          {ctx.monogram}
        </span>
        <span className="mt-2 block text-[11px] font-medium uppercase tracking-[0.28em]" style={{ color: ctx.accent }}>
          {ctx.honorees}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
   09 — FOCUS REVEAL (Ultra ligero: desenfoque óptico -> nitidez editorial)
   ============================================================================ */
export function FocusRevealScene({ ctx }: { ctx: OpeningRuntimeContext }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ctx.phase !== 'animating') return;
    const dur = ctx.durationMs / 1000;
    const g = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: ctx.finish });
      tl.to(photoRef.current, { filter: 'blur(0px)', scale: 1, duration: dur * 0.68, ease: 'power2.out' }, 0)
        .to(veilRef.current, { opacity: 0.12, duration: dur * 0.55, ease: 'power2.out' }, 0)
        .to(textRef.current, { y: -12, opacity: 0, duration: dur * 0.42, ease: 'power2.inOut' }, dur * 0.35)
        .to(rootRef.current, { opacity: 0, duration: dur * 0.32, ease: 'power2.out' }, dur * 0.68);
    }, rootRef);
    return () => g.revert();
  }, [ctx.phase, ctx.durationMs, ctx.finish]);

  return (
    <div
      ref={rootRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{ backgroundColor: ctx.bg }}
    >
      {ctx.heroUrl && (
        <img
          ref={photoRef}
          src={ctx.heroUrl}
          alt=""
          className="absolute inset-0 h-full w-full scale-[1.12] object-cover"
          style={{ filter: 'blur(18px)' }}
        />
      )}
      <div
        ref={veilRef}
        className="absolute inset-0"
        style={{ backgroundColor: ctx.bg, opacity: ctx.heroUrl ? 0.62 : 1 }}
      />
      <div ref={textRef} className="relative z-20 px-6 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.32em]" style={{ color: ctx.accent }}>
          {ctx.title}
        </p>
        <h2
          className="mt-3 font-serif text-4xl font-light sm:text-6xl"
          style={{ color: ctx.darkBg ? ctx.secondary : ctx.primary, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
        >
          {ctx.honorees}
        </h2>
      </div>
    </div>
  );
}
