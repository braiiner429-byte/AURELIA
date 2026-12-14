import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { GoldenDust } from '@/components/cinematic/LightingEffects';
import { EditorialPicture } from './EditorialPicture';
import { AureviaFilmPlayer } from './memories-curved/AureviaFilmPlayer';
import { AUREVIA_FILM_DELIVERABLES } from './memories-curved/aureviaFilmMedia';
import { CURVED_MEMORIES } from './memories-curved/memoriesCurvedData';
import { MemoriesDetailDialog } from './memories-curved/MemoriesDetailDialog';

gsap.registerPlugin(ScrollTrigger);

const LazyMemoriesCurvedStage = lazy(
  () => import('./memories-curved/MemoriesCurvedStage'),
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
 * ESCENA 08 — DESPUÉS DE CELEBRAR · AUREVIA FILM
 * Transforma el carrusel curvo 3D en una secuencia cinematográfica de 4 fases vinculada al scroll.
 */
export function MemoriesExperience({ reducedMotion, galleryHref }: MemoriesExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const darkBackdropRef = useRef<HTMLDivElement>(null);
  const champagneWashRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const sparklesWrapRef = useRef<HTMLDivElement>(null);
  const carouselLayerRef = useRef<HTMLDivElement>(null);
  const gatherLeftRef = useRef<HTMLDivElement>(null);
  const gatherRightRef = useRef<HTMLDivElement>(null);
  const filmStageRef = useRef<HTMLDivElement>(null);
  const filmTitleRef = useRef<HTMLDivElement>(null);
  const mainPlayerWrapRef = useRef<HTMLDivElement>(null);
  const reelPlayerWrapRef = useRef<HTMLDivElement>(null);

  const [shouldMountStage, setShouldMountStage] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const [fallbackSelectedIdx, setFallbackSelectedIdx] = useState<number | null>(null);

  const [memoriesFilm, experienceReel] = AUREVIA_FILM_DELIVERABLES;

  useEffect(() => {
    if (reducedMotion) return;
    if (!hasWebglSupport()) {
      setWebglUnsupported(true);
    }

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldMountStage(true);
      setIsInView(true);
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        setIsInView(visible);
        if (visible) {
          setShouldMountStage(true);
        }
      },
      { rootMargin: '320px 0px', threshold: 0.01 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  // Coreografía de 4 fases vinculada al scroll en escritorio (>= 1024px)
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    const track = trackRef.current;
    if (!track) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const ctx = gsap.context(() => {
        gsap.set(darkBackdropRef.current, { opacity: 0 });
        gsap.set(champagneWashRef.current, { opacity: 0 });
        gsap.set(spotlightRef.current, { opacity: 0, scale: 0.85 });
        gsap.set(sparklesWrapRef.current, { opacity: 0.12 });
        gsap.set([gatherLeftRef.current, gatherRightRef.current], {
          opacity: 0,
          scale: 0.9,
        });
        gsap.set(gatherLeftRef.current, { x: -110, rotateY: 16 });
        gsap.set(gatherRightRef.current, { x: 110, rotateY: -16 });
        gsap.set(filmStageRef.current, { opacity: 0, scale: 0.84, y: 24 });
        gsap.set(filmTitleRef.current, { opacity: 0, y: 18 });
        gsap.set(mainPlayerWrapRef.current, { xPercent: 18 });
        gsap.set(reelPlayerWrapRef.current, { opacity: 0, x: 56, scale: 0.94 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: track,
            start: 'top top+=56',
            end: 'bottom bottom',
            scrub: 0.65,
            invalidateOnRefresh: true,
          },
        });

        // FASE 01 (0–25%): Recuerdos en carrusel 3D + entrada sutil de luz champaña
        tl.to(champagneWashRef.current, { opacity: 0.85, duration: 0.25, ease: 'none' }, 0);

        // FASE 02 (25–50%): Transformación — recuerdos laterales convergen hacia el centro
        tl.to(
          [gatherLeftRef.current, gatherRightRef.current],
          { opacity: 0.92, x: 0, rotateY: 0, scale: 0.96, duration: 0.16, ease: 'power2.out' },
          0.24,
        )
          .to(
            carouselLayerRef.current,
            { opacity: 0, scale: 0.86, y: -12, duration: 0.2, ease: 'power2.inOut' },
            0.3,
          )
          .to(
            [gatherLeftRef.current, gatherRightRef.current],
            { opacity: 0, scale: 0.72, duration: 0.14, ease: 'power2.in' },
            0.4,
          );

        // FASE 03 (50–75%): Revelación cinematográfica — fondo oscuro, destellos y reproductor 16:9
        tl.to(darkBackdropRef.current, { opacity: 1, duration: 0.24, ease: 'power1.inOut' }, 0.44)
          .to(sparklesWrapRef.current, { opacity: 0.88, duration: 0.25, ease: 'none' }, 0.48)
          .to(spotlightRef.current, { opacity: 1, scale: 1, duration: 0.24, ease: 'power2.out' }, 0.5)
          .to(
            filmStageRef.current,
            { opacity: 1, scale: 1, y: 0, duration: 0.22, ease: 'power3.out' },
            0.48,
          )
          .to(filmTitleRef.current, { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 0.54);

        // FASE 04 (75–100%): Entrega — 16:9 y 9:16 conviven en escena editorial
        tl.to(
          mainPlayerWrapRef.current,
          { xPercent: 0, duration: 0.22, ease: 'power2.out' },
          0.74,
        ).to(
          reelPlayerWrapRef.current,
          { opacity: 1, x: 0, scale: 1, duration: 0.22, ease: 'power2.out' },
          0.75,
        );
      }, track);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [reducedMotion]);

  const useStaticFallback = reducedMotion || webglUnsupported;

  const renderCarouselContent = () => {
    if (useStaticFallback) {
      return (
        <>
          <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
            {CURVED_MEMORIES.slice(0, 4).map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFallbackSelectedIdx(idx)}
                className="group overflow-hidden border border-[#D9C8B3] bg-[#FFFDFA] p-1.5 text-left shadow-[0_18px_40px_-24px_rgba(52,45,39,0.18)] transition hover:border-[#B99A65]"
              >
                <div className="aspect-[3/4] overflow-hidden bg-[#EDE2D2] sm:aspect-[4/3]">
                  <EditorialPicture
                    src={item.src}
                    alt={item.alt}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    style={{ objectPosition: `${item.focus[0] * 100}% ${item.focus[1] * 100}%` }}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              </button>
            ))}
          </div>
          <MemoriesDetailDialog
            items={CURVED_MEMORIES}
            activeIndex={fallbackSelectedIdx}
            onSelectIndex={setFallbackSelectedIdx}
            onClose={() => setFallbackSelectedIdx(null)}
          />
        </>
      );
    }

    if (!shouldMountStage) {
      return (
        <div
          aria-hidden="true"
          className="mx-auto h-[350px] w-full min-[390px]:h-[390px] sm:h-[440px] lg:h-[480px]"
        />
      );
    }

    return (
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="mx-auto flex h-[350px] w-full items-center justify-center min-[390px]:h-[390px] sm:h-[440px] lg:h-[480px]"
          >
            <span className="font-serif text-sm uppercase tracking-[0.2em] text-[#876637]">
              Preparando recuerdos…
            </span>
          </div>
        }
      >
        <LazyMemoriesCurvedStage
          reducedMotion={reducedMotion}
          onFallback={() => setWebglUnsupported(true)}
        />
      </Suspense>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="recuerdos"
      className="scroll-mt-16 relative overflow-x-clip bg-gradient-to-b from-[#FAF7F2] via-[#FFFDFA] to-[#EDE2D2]/55 text-[#342D27]"
    >
      {/* Capas progresivas de transición cromática: claro → luz champaña → atmósfera oscura */}
      <div
        ref={champagneWashRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_35%,rgba(232,209,170,0.45)_0%,rgba(237,226,210,0.22)_55%,transparent_100%)] opacity-0"
      />
      <div
        ref={darkBackdropRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2A211A] via-[#14110F] to-[#0E0C0A] opacity-0 max-lg:top-[38%] max-lg:opacity-100"
      />

      {/* Destellos ambientales finos (activos solo en viewport) */}
      {isInView && !reducedMotion && (
        <div
          ref={sparklesWrapRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20 max-lg:opacity-55"
        >
          <GoldenDust density={28} color="214, 182, 126" />
        </div>
      )}

      {/* Encabezado narrativo comercial */}
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-14 text-center sm:px-8 sm:pt-20">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#876637] sm:text-[11px]">
          DESPUÉS DE CELEBRAR
        </p>
        <h2 className="mt-3 font-serif text-[clamp(2.1rem,4.8vw,4.35rem)] font-light leading-[1.03] tracking-[-0.02em] text-[#342D27]">
          La fiesta termina.
          <br />
          <span className="italic text-[#876637]">Tu historia se convierte en película.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#57483D] sm:text-base">
          Después de tu celebración, transformamos las fotografías, las risas y los momentos
          compartidos por tus invitados en una película personalizada para recordar siempre.
        </p>
      </div>

      {/* Pista coreográfica (sticky en desktop, secuencial fluida en móvil) */}
      <div
        ref={trackRef}
        className="relative z-10 mx-auto mt-6 max-w-[1440px] px-4 sm:px-8 lg:mt-8 lg:min-h-[235vh]"
      >
        <div className="lg:sticky lg:top-16 lg:flex lg:min-h-[calc(100vh-4rem)] lg:items-center lg:py-8">
          <div className="relative w-full">
            {/* FASE 01–02: Carrusel 3D + Fotografías que convergen */}
            <div ref={carouselLayerRef} className="relative z-10">
              {renderCarouselContent()}
            </div>

            {/* Fragmentos visuales laterales que se reúnen en Fase 02 (solo escritorio animado) */}
            {!reducedMotion && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden items-center justify-center lg:flex"
              >
                <div
                  ref={gatherLeftRef}
                  className="mr-6 w-56 overflow-hidden border border-[#C5A572]/45 bg-[#1B1612] p-1 shadow-2xl"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <EditorialPicture
                      src={CURVED_MEMORIES[1].src}
                      alt={CURVED_MEMORIES[1].alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <div
                  ref={gatherRightRef}
                  className="ml-6 w-56 overflow-hidden border border-[#C5A572]/45 bg-[#1B1612] p-1 shadow-2xl"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <EditorialPicture
                      src={CURVED_MEMORIES[4].src}
                      alt={CURVED_MEMORIES[4].alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* FASE 03–04: Escena Aurevia Film (16:9 + 9:16) */}
            <div
              ref={filmStageRef}
              className="relative z-20 mt-10 rounded-2xl border border-[#C5A572]/20 bg-[#14110F]/92 p-5 text-[#FAF7F2] shadow-[0_32px_90px_-28px_rgba(0,0,0,0.68)] sm:p-8 lg:absolute lg:inset-0 lg:mt-0 lg:flex lg:flex-col lg:justify-center lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
            >
              {/* Foco de iluminación concentrado detrás del reproductor */}
              <div
                ref={spotlightRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 hidden h-[520px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(197,165,114,0.24)_0%,rgba(197,165,114,0.08)_45%,transparent_72%)] blur-2xl lg:block"
              />

              <div ref={filmTitleRef} className="relative mb-6 text-center lg:mb-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-[#DFBF86]">
                  AUREVIA FILM
                </p>
                <p className="mt-1.5 font-serif text-xl font-light text-[#FAF7F2] sm:text-2xl">
                  Dos formatos diseñados para sentir y compartir tu historia
                </p>
              </div>

              <div className="relative mx-auto grid w-full max-w-[1160px] items-start gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.68fr)] lg:items-center lg:gap-10">
                <div ref={mainPlayerWrapRef}>
                  <AureviaFilmPlayer
                    deliverable={memoriesFilm}
                    reducedMotion={reducedMotion}
                  />
                </div>

                <div
                  ref={reelPlayerWrapRef}
                  className="mx-auto w-full max-w-[270px] sm:max-w-[300px] lg:max-w-[280px]"
                >
                  <AureviaFilmPlayer
                    deliverable={experienceReel}
                    reducedMotion={reducedMotion}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cierre emocional sobre atmósfera oscura */}
      <div className="relative z-10 bg-gradient-to-b from-[#14110F] via-[#0F0D0B] to-[#0C0A08] px-4 py-14 text-center text-[#FAF7F2] sm:px-8 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto mb-6 h-px w-28 bg-gradient-to-r from-transparent via-[#C5A572] to-transparent"
        />
        <h3 className="mx-auto max-w-2xl font-serif text-[clamp(1.75rem,3.6vw,3rem)] font-light leading-[1.12] tracking-[-0.015em] text-[#FAF7F2]">
          Cuando las luces se apagan,
          <br />
          <span className="italic text-[#DFBF86]">los recuerdos permanecen.</span>
        </h3>
        <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#E5D8C5]/85 sm:text-base">
          Aurevia convierte lo vivido en una historia que podrás volver a sentir.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#planes"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#DFBF86]/70 bg-[#C5A572] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#14110F] shadow-[0_14px_30px_-14px_rgba(197,165,114,0.55)] transition hover:bg-[#DFBF86]"
          >
            <span>Explorar planes</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <Link
            to={galleryHref}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#C5A572]/40 bg-transparent px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#FAF7F2] transition hover:border-[#DFBF86] hover:text-[#DFBF86]"
          >
            <span>Ver galería de la celebración</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
