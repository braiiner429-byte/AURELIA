import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import type { OpeningRuntimeContext } from './OpeningShell';

/* ============================================================================
   10 — AURORA (Ondas cromáticas orgánicas heredadas + reacción al tacto)
   ============================================================================ */
export function AuroraScene({ ctx }: { ctx: OpeningRuntimeContext }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const wave1Ref = useRef<HTMLDivElement | null>(null);
  const wave2Ref = useRef<HTMLDivElement | null>(null);
  const wave3Ref = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);

  // Reacción suave al puntero o tacto en estado inicial
  useEffect(() => {
    if (ctx.reducedMotion || ctx.phase !== 'idle') return;
    const onMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      gsap.to(wave1Ref.current, { x: nx * 36, y: ny * 28, duration: 0.9, ease: 'power2.out' });
      gsap.to(wave2Ref.current, { x: -nx * 30, y: -ny * 22, duration: 1.1, ease: 'power2.out' });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [ctx.reducedMotion, ctx.phase]);

  useEffect(() => {
    if (ctx.phase !== 'animating') return;
    const dur = ctx.durationMs / 1000;
    const g = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: ctx.finish });
      tl.to(wave1Ref.current, { xPercent: -35, yPercent: -25, scale: 1.4, opacity: 0, duration: dur * 0.72, ease: 'power2.inOut' }, 0)
        .to(wave2Ref.current, { xPercent: 35, yPercent: 20, scale: 1.35, opacity: 0, duration: dur * 0.72, ease: 'power2.inOut' }, 0.05)
        .to(wave3Ref.current, { scale: 1.6, opacity: 0, duration: dur * 0.7, ease: 'power2.out' }, 0.08)
        .to(textRef.current, { y: -18, opacity: 0, duration: dur * 0.48, ease: 'power2.inOut' }, dur * 0.2)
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
      <div
        ref={wave1Ref}
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-[520px] w-[520px] rounded-full blur-3xl"
        style={{
          background: `radial-gradient(circle, ${ctx.accent}70 0%, ${ctx.secondary}45 48%, transparent 74%)`,
        }}
      />
      <div
        ref={wave2Ref}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-[540px] w-[540px] rounded-full blur-3xl"
        style={{
          background: `radial-gradient(circle, ${ctx.secondary}80 0%, ${ctx.accent}42 52%, transparent 76%)`,
        }}
      />
      <div
        ref={wave3Ref}
        aria-hidden="true"
        className="pointer-events-none absolute h-[380px] w-[620px] rounded-full blur-3xl"
        style={{
          background: `radial-gradient(ellipse, ${ctx.accent}35 0%, transparent 72%)`,
        }}
      />

      <div ref={textRef} className="relative z-20 px-6 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.34em]" style={{ color: ctx.accent }}>
          {ctx.title}
        </p>
        <h2
          className="mt-3 font-serif text-5xl font-light tracking-wide sm:text-6xl"
          style={{ color: ctx.darkBg ? ctx.secondary : ctx.primary, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
        >
          {ctx.honorees}
        </h2>
      </div>
    </div>
  );
}

/* ============================================================================
   07 — SPATIAL MEMORIES (Planos fotográficos 3D que convergen en la portada)
   ============================================================================ */
export function SpatialMemoriesScene({ ctx }: { ctx: OpeningRuntimeContext }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const centerCardRef = useRef<HTMLDivElement | null>(null);
  const leftCardRef = useRef<HTMLDivElement | null>(null);
  const rightCardRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);

  const primaryPhoto = ctx.galleryUrls[0];
  const sideLeftPhoto = ctx.galleryUrls[1] ?? primaryPhoto;
  const sideRightPhoto = ctx.galleryUrls[2] ?? primaryPhoto;
  const hasMultiplePhotos = ctx.galleryUrls.length > 1;

  useEffect(() => {
    if (ctx.phase !== 'animating') return;
    const dur = ctx.durationMs / 1000;
    const g = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: ctx.finish });
      if (leftCardRef.current) {
        tl.to(leftCardRef.current, { x: 0, rotateY: 0, scale: 0.78, opacity: 0, duration: dur * 0.55, ease: 'power3.inOut' }, 0);
      }
      if (rightCardRef.current) {
        tl.to(rightCardRef.current, { x: 0, rotateY: 0, scale: 0.78, opacity: 0, duration: dur * 0.55, ease: 'power3.inOut' }, 0);
      }
      tl.to(centerCardRef.current, { scale: 1.15, opacity: 0.95, duration: dur * 0.58, ease: 'power3.inOut' }, dur * 0.08)
        .to(textRef.current, { y: -16, opacity: 0, duration: dur * 0.42 }, dur * 0.35)
        .to(rootRef.current, { opacity: 0, duration: dur * 0.34, ease: 'power2.out' }, dur * 0.66);
    }, rootRef);
    return () => g.revert();
  }, [ctx.phase, ctx.durationMs, ctx.finish]);

  return (
    <div
      ref={rootRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{ backgroundColor: ctx.bg, perspective: '1200px' }}
    >
      <div className="relative flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
        {hasMultiplePhotos && sideLeftPhoto && (
          <div
            ref={leftCardRef}
            className="hidden h-56 w-40 overflow-hidden border shadow-2xl sm:block"
            style={{
              borderColor: `${ctx.accent}55`,
              transform: 'translateX(-110px) translateZ(-90px) rotateY(22deg)',
            }}
          >
            <img src={sideLeftPhoto} alt="" className="h-full w-full object-cover opacity-85" />
          </div>
        )}

        <div
          ref={centerCardRef}
          className="relative z-10 h-64 w-48 overflow-hidden border shadow-2xl sm:h-72 sm:w-56"
          style={{ borderColor: `${ctx.accent}75`, backgroundColor: ctx.bg }}
        >
          {primaryPhoto ? (
            <img src={primaryPhoto} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <span
                className="font-serif text-5xl"
                style={{ color: ctx.accent, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
              >
                {ctx.monogram}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />
        </div>

        {hasMultiplePhotos && sideRightPhoto && (
          <div
            ref={rightCardRef}
            className="hidden h-56 w-40 overflow-hidden border shadow-2xl sm:block"
            style={{
              borderColor: `${ctx.accent}55`,
              transform: 'translateX(110px) translateZ(-90px) rotateY(-22deg)',
            }}
          >
            <img src={sideRightPhoto} alt="" className="h-full w-full object-cover opacity-85" />
          </div>
        )}
      </div>

      <div ref={textRef} className="pointer-events-none absolute top-14 z-20 px-6 text-center sm:top-16">
        <p className="text-[10px] font-semibold uppercase tracking-[0.34em]" style={{ color: ctx.accent }}>
          {ctx.title}
        </p>
        <h2
          className="mt-1.5 font-serif text-3xl font-light sm:text-5xl"
          style={{ color: ctx.darkBg ? ctx.secondary : ctx.primary, fontFamily: `"${ctx.fontHeading}", Georgia, serif` }}
        >
          {ctx.honorees}
        </h2>
      </div>
    </div>
  );
}
