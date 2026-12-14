import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { EditorialPicture } from './EditorialPicture';
import { CURVED_MEMORIES } from './memories-curved/memoriesCurvedData';
import { MemoriesDetailDialog } from './memories-curved/MemoriesDetailDialog';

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
 * ESCENA 08 — DESPUÉS DE CELEBRAR (`MemoriesExperience`)
 * Exposición fotográfica curva 3D con estética Luxury Light Editorial (#FAF7F2 / #FFFDFA / #EDE2D2).
 */
export function MemoriesExperience({ reducedMotion, galleryHref }: MemoriesExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [shouldMountStage, setShouldMountStage] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const [fallbackSelectedIdx, setFallbackSelectedIdx] = useState<number | null>(null);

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
      { rootMargin: '360px 0px', threshold: 0.01 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  const useStaticFallback = reducedMotion || webglUnsupported;

  return (
    <section
      ref={sectionRef}
      id="recuerdos"
      className="scroll-mt-16 relative overflow-x-clip bg-gradient-to-b from-[#FAF7F2] via-[#FFFDFA] to-[#EDE2D2]/55 px-3 py-12 text-[#342D27] sm:px-8 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1520px]">
        <div className="mx-auto max-w-3xl px-2 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#876637] sm:text-[11px]">
            03 · Después de celebrar · El legado emocional
          </p>
          <h2 className="mt-2.5 font-serif text-[clamp(2rem,4.6vw,4rem)] font-light leading-[1.03] tracking-[-0.02em] text-[#342D27]">
            Cuando las luces se apagan,
            <br />
            <span className="italic text-[#876637]">los recuerdos permanecen.</span>
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm font-medium leading-relaxed text-[#57483D] sm:text-base">
            La celebración termina. La historia continúa.
          </p>
        </div>

        {/* Escenario curvo interactivo (carga diferida al aproximarse a la sección) */}
        <div className="mt-5 sm:mt-7">
          {useStaticFallback ? (
            <>
              <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
                {CURVED_MEMORIES.map((item, idx) => (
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
          ) : shouldMountStage ? (
            <Suspense
              fallback={
                <div
                  aria-hidden="true"
                  className="mx-auto flex h-[370px] w-full items-center justify-center min-[390px]:h-[410px] sm:h-[460px] lg:h-[520px] xl:h-[560px]"
                >
                  <span className="font-serif text-sm tracking-[0.2em] text-[#876637] uppercase">
                    Preparando exposición…
                  </span>
                </div>
              }
            >
              <LazyMemoriesCurvedStage
                reducedMotion={reducedMotion}
                onFallback={() => setWebglUnsupported(true)}
              />
            </Suspense>
          ) : (
            <div
              aria-hidden="true"
              className="mx-auto h-[370px] w-full min-[390px]:h-[410px] sm:h-[460px] lg:h-[520px] xl:h-[560px]"
            />
          )}
        </div>

        {/* Enlace protagonista hacia la galería completa */}
        <div className="mt-5 flex justify-center sm:mt-6">
          <Link
            to={galleryHref}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#876637]/45 bg-[#FFFDFA] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#342D27] shadow-[0_12px_28px_-12px_rgba(52,45,39,0.22)] transition hover:border-[#342D27] hover:bg-[#342D27] hover:text-[#FAF7F2]"
          >
            <span>Ver galería de la celebración</span>
            <ArrowUpRight className="h-4 w-4 text-[#876637]" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
