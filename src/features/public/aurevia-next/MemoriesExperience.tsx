import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { AureviaAmbient3D, AureviaScrollFade, AureviaTextReveal } from '@/animations';
import { EditorialPicture } from './EditorialPicture';
import { NOISE_MEMORY_SLIDES } from './memories-noise/memoriesNoiseData';

gsap.registerPlugin(ScrollTrigger);

const LazyMemoriesNoiseStage = lazy(
  () => import('./memories-noise/MemoriesNoiseStage'),
);

interface MemoriesExperienceProps {
  reducedMotion: boolean;
  galleryHref: string;
}

function hasWebglSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

/**
 * SECCIÓN 03 — DESPUÉS DE CELEBRAR (`MemoriesExperience`)
 * Narrativa visual inmersiva de tres fotografías (Boda -> XV Años -> Baby Shower)
 * conectadas por un shader WebGL/GLSL de noise-scale displacement controlado por
 * GSAP ScrollTrigger reversible, sobre el lienzo marfil original de Aurevia.
 */
export function MemoriesExperience({ reducedMotion, galleryHref }: MemoriesExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<number>(0);

  const [shouldMountStage, setShouldMountStage] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  const useStaticFallback = reducedMotion || webglUnsupported;

  const handleWebglError = useCallback(() => {
    setWebglUnsupported(true);
  }, []);

  // Lazy-mount WebGL canvas only when approaching #recuerdos
  useEffect(() => {
    if (reducedMotion) return;
    if (!hasWebglSupport()) {
      setWebglUnsupported(true);
      return;
    }

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldMountStage(true);
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShouldMountStage(true);
          io.disconnect();
        }
      },
      { rootMargin: '420px 0px', threshold: 0.01 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  // Reversible GSAP ScrollTrigger binding real scroll -> shader progress (0.0 -> 2.0)
  useEffect(() => {
    if (useStaticFallback) return;
    const trackEl = trackRef.current;
    if (!trackEl) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: trackEl,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress * 2;
          progressRef.current = p;
          const idx = p < 0.5 ? 0 : p < 1.5 ? 1 : 2;
          setActiveSlideIdx((prev) => (prev === idx ? prev : idx));
        },
      });
    }, trackEl);

    return () => ctx.revert();
  }, [useStaticFallback]);

  const scrollToSlide = useCallback((idx: number) => {
    const trackEl = trackRef.current;
    if (!trackEl) return;
    const rect = trackEl.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const scrollable = Math.max(1, trackEl.offsetHeight - window.innerHeight);
    const targetRatio = idx === 0 ? 0.02 : idx === 1 ? 0.5 : 0.98;
    window.scrollTo({
      top: top + scrollable * targetRatio,
      behavior: 'smooth',
    });
  }, []);

  const activeSlide = NOISE_MEMORY_SLIDES[activeSlideIdx] ?? NOISE_MEMORY_SLIDES[0];

  return (
    <section
      ref={sectionRef}
      id="recuerdos"
      aria-label="03 · Después de celebrar — Recuerdos"
      className="scroll-mt-16 relative bg-gradient-to-b from-[#FAF7F2] via-[#FFFDFA] to-[#FAF7F2] text-[#14261F]"
    >
      <AureviaAmbient3D section="recuerdos" reducedMotion={reducedMotion} />
      {/* ── Fallback accesible sin WebGL o con prefers-reduced-motion ── */}
      {useStaticFallback ? (
        <div className="mx-auto max-w-[1260px] px-4 py-14 sm:px-8 sm:py-20">
          <header className="mx-auto max-w-3xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#876637]">
              03 · Después de celebrar
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2.25rem,4.8vw,4.2rem)] font-light leading-[1.04] tracking-[-0.02em] text-[#0B2E1E]">
              Cuando las luces se apagan,
              <br />
              <span className="italic text-[#876637]">los recuerdos permanecen.</span>
            </h2>
            <p className="mx-auto mt-3.5 max-w-xl text-base font-medium leading-relaxed text-[#4C5751] sm:text-lg">
              La celebración termina. La historia continúa.
            </p>
          </header>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {NOISE_MEMORY_SLIDES.map((slide, idx) => (
              <figure
                key={slide.id}
                className="overflow-hidden rounded-2xl border border-[#D9C8B3] bg-[#FFFDFA] p-2 shadow-[0_20px_50px_-28px_rgba(11,46,30,0.22)]"
              >
                <div className="aspect-[4/5] overflow-hidden rounded-xl bg-[#EDE2D2]">
                  <EditorialPicture
                    src={slide.src}
                    alt={slide.alt}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    style={{ objectPosition: `${slide.focus[0] * 100}% ${slide.focus[1] * 100}%` }}
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="flex items-center justify-between px-2.5 pt-3 pb-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#876637]">
                  <span>{slide.num}</span>
                  <span className="text-[#0B2E1E]">{slide.category}</span>
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <Link
              to={galleryHref}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#876637]/45 bg-[#FFFDFA] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#0B2E1E] shadow-[0_12px_28px_-12px_rgba(11,46,30,0.2)] transition hover:border-[#0B2E1E] hover:bg-[#0B2E1E] hover:text-[#FAF7F2]"
            >
              <span>Ver galería de la celebración</span>
              <ArrowUpRight className="h-4 w-4 text-[#C5A059]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        /* ── Experiencia WebGL / GLSL Noise-Scale controlada por scroll ── */
        <div ref={trackRef} className="relative min-h-[260vh] md:min-h-[300vh]">
          <div className="sticky top-0 flex min-h-[100svh] flex-col justify-between px-4 pt-20 pb-7 sm:px-8 sm:pt-20 sm:pb-9">
            <div className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col justify-between gap-5">
              {/* Encabezado editorial limpio sobre marfil */}
              <header className="mx-auto max-w-3xl text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#876637]">
                  03 · Después de celebrar
                </p>
                <AureviaTextReveal
                  as="h2"
                  reducedMotion={reducedMotion}
                  className="mt-2 font-serif text-[clamp(2rem,4.4vw,3.9rem)] font-light leading-[1.03] tracking-[-0.02em] text-[#0B2E1E]"
                >
                  Cuando las luces se apagan,
                  <br />
                  <span className="italic text-[#876637]">los recuerdos permanecen.</span>
                </AureviaTextReveal>
                <AureviaScrollFade
                  reducedMotion={reducedMotion}
                  className="mx-auto mt-2.5 max-w-xl text-sm font-medium leading-relaxed text-[#4C5751] sm:text-base"
                >
                  La celebración termina. La historia continúa.
                </AureviaScrollFade>
              </header>

              {/* Lienzo editorial de gran formato con proporción armónica (WebGL Noise Displacement) */}
              <div className="relative mx-auto w-full max-w-[960px] flex-1">
                <div className="relative h-[50svh] min-h-[340px] max-h-[600px] w-full overflow-hidden rounded-[24px] border border-[#C5A059]/40 bg-[#EDE2D2] p-1.5 shadow-[0_32px_90px_-34px_rgba(11,46,30,0.34)] sm:h-[58svh] sm:min-h-[430px] sm:p-2">
                  {shouldMountStage ? (
                    <Suspense
                      fallback={
                        <div className="flex h-full w-full items-center justify-center rounded-[18px] bg-[#EDE2D2]">
                          <img
                            src={NOISE_MEMORY_SLIDES[0].src}
                            alt={NOISE_MEMORY_SLIDES[0].alt}
                            style={{ objectPosition: `${NOISE_MEMORY_SLIDES[0].focus[0] * 100}% ${NOISE_MEMORY_SLIDES[0].focus[1] * 100}%` }}
                            className="h-full w-full rounded-[18px] object-cover"
                          />
                        </div>
                      }
                    >
                      <LazyMemoriesNoiseStage
                        progressRef={progressRef}
                        onWebglError={handleWebglError}
                      />
                    </Suspense>
                  ) : (
                    <img
                      src={NOISE_MEMORY_SLIDES[0].src}
                      alt={NOISE_MEMORY_SLIDES[0].alt}
                      style={{ objectPosition: `${NOISE_MEMORY_SLIDES[0].focus[0] * 100}% ${NOISE_MEMORY_SLIDES[0].focus[1] * 100}%` }}
                      className="h-full w-full rounded-[18px] object-cover"
                    />
                  )}

                  {/* Etiqueta editorial mínima de la escena activa */}
                  <div className="pointer-events-none absolute bottom-4 left-4 z-10 inline-flex items-center gap-2.5 rounded-full border border-[#C5A059]/55 bg-[#0B2E1E]/82 px-3.5 py-1.5 backdrop-blur-md sm:bottom-5 sm:left-5">
                    <span className="text-[10px] font-bold tracking-[0.22em] text-[#E4C684]">
                      {activeSlide.num} / 03
                    </span>
                    <span className="h-3 w-px bg-[#C5A059]/45" aria-hidden="true" />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FAF7F2]">
                      {activeSlide.category}
                    </span>
                  </div>
                </div>
              </div>

              {/* Indicador interactivo de los 3 momentos + CTA discreto */}
              <div className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-3">
                <nav
                  aria-label="Secuencia de recuerdos"
                  className="flex flex-wrap items-center gap-2"
                >
                  {NOISE_MEMORY_SLIDES.map((slide, idx) => {
                    const isActive = idx === activeSlideIdx;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => scrollToSlide(idx)}
                        aria-current={isActive ? 'step' : undefined}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
                          isActive
                            ? 'border-[#0B2E1E] bg-[#0B2E1E] text-[#FAF7F2]'
                            : 'border-[#D9C8B3] bg-[#FFFDFA] text-[#4C5751] hover:border-[#C5A059] hover:text-[#0B2E1E]'
                        }`}
                      >
                        <span className={isActive ? 'text-[#E4C684]' : 'text-[#876637]'}>
                          {slide.num}
                        </span>
                        <span>{slide.category}</span>
                      </button>
                    );
                  })}
                </nav>

                <Link
                  to={galleryHref}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#876637]/45 bg-[#FFFDFA] px-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0B2E1E] shadow-[0_12px_28px_-14px_rgba(11,46,30,0.22)] transition hover:border-[#0B2E1E] hover:bg-[#0B2E1E] hover:text-[#FAF7F2]"
                >
                  <span>Ver galería de la celebración</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
