import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { AureviaAmbient3D, AureviaTextReveal } from '@/animations';
import { EditorialPicture } from './EditorialPicture';
import { getMediaById } from './media/celebrationMediaLibrary';
import type { ClothSlideMedia } from './PlayClothStage';
import type { SequentialPlayStep } from './SequentialPlayStage';

const LazyPlayClothStage = lazy(() => import('./PlayClothStage'));
const SequentialPlayStage = lazy(() => import('./SequentialPlayStage'));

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
 * ESCENA — AUREVIA PLAY (Reproducción fiel de Codrops 3DClothSlideshow)
 * Composición diagonal integrada con telas 3D en perspectiva, tipografía monumental escalonada
 * («AUREVIA» / «PLAY») y un único botón minimalista estable que inicia el recorrido secuencial.
 */
export function PlayExperience({ reducedMotion }: { reducedMotion: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);

  const [started, setStarted] = useState(false);
  const [step, setStep] = useState<SequentialPlayStep>('trivia');
  const [roundKey, setRoundKey] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [shouldMountStage, setShouldMountStage] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);

  useEffect(() => {
    if (reducedMotion || started) return;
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
      { rootMargin: '320px 0px', threshold: 0.01 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion, started]);

  const clothSlides = useMemo<readonly ClothSlideMedia[]>(() => {
    const guestPhone = getMediaById('shared-step-4');
    const celebration = getMediaById('shared-hero-celebration');
    const gala = getMediaById('xv-glam-gala');
    const toast = getMediaById('bday-moment-dance');

    return [
      {
        id: 'play-protagonist-guests',
        kind: 'photo',
        src: guestPhone?.webpSrc ?? '/images/steps/step-4-disfruta.webp',
        fallbackSrc: guestPhone?.src ?? '/images/steps/step-4-disfruta.jpg',
        alt: 'Invitados participando e interactuando desde su celular',
        objectPosition: guestPhone?.objectPosition ?? '50% 34%',
        title: 'Invitados en acción',
        subtitle: 'Participación desde cada celular',
      },
      {
        id: 'play-trivia-mockup',
        kind: 'trivia',
        src: celebration?.webpSrc ?? '/images/editorial/hero-celebration.webp',
        fallbackSrc: celebration?.src ?? '/images/editorial/hero-celebration.jpg',
        alt: 'Trivia en vivo de Aurevia Play',
        objectPosition: celebration?.objectPosition ?? '50% 35%',
        title: '¿Cuánto me conoces?',
        subtitle: 'Trivia en vivo desde cada mesa',
      },
      {
        id: 'play-dilemma-mockup',
        kind: 'dilemma',
        src: toast?.webpSrc ?? '/images/editorial/birthday-moment-2.webp',
        fallbackSrc: toast?.src ?? '/images/editorial/birthday-moment-2.jpg',
        alt: 'El gran dilema y duelo de votos en vivo',
        objectPosition: toast?.objectPosition ?? '50% 34%',
        title: 'El gran dilema',
        subtitle: 'Votación y resultados del salón',
      },
      {
        id: 'play-four-moments-mockup',
        kind: 'four_moments',
        src: celebration?.webpSrc ?? '/images/editorial/hero-celebration.webp',
        fallbackSrc: celebration?.src ?? '/images/editorial/hero-celebration.jpg',
        alt: 'Cuatro momentos y collage compartido',
        objectPosition: '50% 35%',
        title: 'Cuatro momentos',
        subtitle: 'Retos fotográficos compartidos',
      },
      {
        id: 'play-live-podium-mockup',
        kind: 'live_podium',
        src: gala?.webpSrc ?? '/images/demo/xv-glam-gala.webp',
        fallbackSrc: gala?.src ?? '/images/demo/xv-glam-gala.jpg',
        alt: 'Ranking y podio de participantes integrado con Aurevia Live',
        objectPosition: gala?.objectPosition ?? '50% 42%',
        title: 'Podio en vivo',
        subtitle: 'Integración con pantalla Aurevia Live',
      },
    ];
  }, []);

  const handleStart = useCallback(() => {
    setStarted(true);
    setStep('trivia');
    setRoundKey(0);
    window.requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({
        behavior: reducedMotion ? 'instant' : 'smooth',
        block: 'start',
      });
    });
  }, [reducedMotion]);

  const handleResetCurrent = useCallback(() => {
    setRoundKey((k) => k + 1);
  }, []);

  const handleRestartAll = useCallback(() => {
    setStep('trivia');
    setRoundKey((k) => k + 1);
  }, []);

  const handleExit = useCallback(() => {
    setStarted(false);
  }, []);

  const useStaticFallback = reducedMotion || webglUnsupported;

  return (
    <section
      ref={sectionRef}
      id="play"
      aria-labelledby="play-section-heading"
      className="scroll-mt-16 relative overflow-hidden bg-gradient-to-b from-[#141210] via-[#1C1713] to-[#080808] text-[#FAF7F2]"
    >
      {!started ? (
        /* ESCENA ÚNICA INTEGRADA: 3D CLOTH SLIDESHOW + AUREVIA / PLAY ESCALONADO + BOTÓN MINIMALISTA */
        <div className="relative flex min-h-[76svh] w-full items-center justify-center px-4 py-14 sm:min-h-[86svh] sm:px-8 sm:py-16">
          <AureviaAmbient3D section="play" reducedMotion={reducedMotion} className="z-[15]" />
          {/* Escenario WebGL 3D Cloth en diagonal (o equivalente CSS 3D cuando no hay WebGL/reducedMotion) */}
          <div className="pointer-events-auto absolute inset-0 overflow-hidden">
            {useStaticFallback ? (
              <div
                aria-hidden="true"
                className="relative flex h-full w-full items-center justify-center overflow-hidden"
              >
                {/* Planos decorativos detrás de la foto central */}
                <div
                  className="absolute h-[230px] w-[200px] bg-[#B99A65]/15 sm:h-[340px] sm:w-[300px]"
                  style={{ transform: 'translate(26%, -22%) rotate(-32deg)' }}
                />
                <div
                  className="absolute h-[230px] w-[200px] bg-[#EDE2D2]/12 sm:h-[340px] sm:w-[300px]"
                  style={{ transform: 'translate(-26%, 22%) rotate(-32deg)' }}
                />

                {/* Foto periférica superior-izquierda */}
                {clothSlides[1] && (
                  <div
                    className="absolute left-[-8%] top-[-8%] w-[200px] opacity-35 sm:left-[12%] sm:top-[-12%] sm:w-[310px]"
                    style={{ transform: 'rotate(-32deg) scale(0.84)' }}
                  >
                    <div className="aspect-[1/1.1] overflow-hidden">
                      <EditorialPicture
                        src={clothSlides[1].fallbackSrc}
                        alt=""
                        loading="lazy"
                        style={{ objectPosition: clothSlides[1].objectPosition }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                )}

                {/* Foto central protagonista diagonal */}
                {clothSlides[0] && (
                  <div
                    className="relative z-10 w-[235px] shadow-[0_32px_90px_rgba(0,0,0,0.65)] sm:w-[340px]"
                    style={{ transform: 'rotate(-32deg)' }}
                  >
                    <div className="aspect-[1/1.1] overflow-hidden">
                      <EditorialPicture
                        src={clothSlides[0].fallbackSrc}
                        alt={clothSlides[0].alt}
                        loading="eager"
                        style={{ objectPosition: clothSlides[0].objectPosition }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                )}

                {/* Foto periférica inferior-derecha */}
                {clothSlides[2] && (
                  <div
                    className="absolute bottom-[-8%] right-[-8%] w-[200px] opacity-35 sm:bottom-[-12%] sm:right-[12%] sm:w-[310px]"
                    style={{ transform: 'rotate(-32deg) scale(0.84)' }}
                  >
                    <div className="aspect-[1/1.1] overflow-hidden">
                      <EditorialPicture
                        src={clothSlides[2].fallbackSrc}
                        alt=""
                        loading="lazy"
                        style={{ objectPosition: clothSlides[2].objectPosition }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : shouldMountStage ? (
              <Suspense fallback={null}>
                <LazyPlayClothStage
                  slides={clothSlides}
                  reducedMotion={reducedMotion}
                  onFallback={() => setWebglUnsupported(true)}
                />
              </Suspense>
            ) : null}

            {/* Viñeta sutil para garantizar legibilidad de la tipografía superpuesta */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(20,18,16,0.22)_0%,rgba(8,8,8,0.58)_100%)]"
            />
          </div>

          {/* TIPOGRAFÍA PROTAGONISTA ESCALONADA («AUREVIA» / «PLAY») + ÚNICO BOTÓN MINIMALISTA */}
          <div className="pointer-events-none relative z-20 mx-auto flex w-full max-w-[1160px] flex-col items-center">
            <AureviaTextReveal
              as="h2"
              id="play-section-heading"
              reducedMotion={reducedMotion}
              className="w-full select-none font-serif font-light uppercase leading-[0.86] tracking-[-0.03em] text-[#FAF7F2] drop-shadow-[0_10px_36px_rgba(0,0,0,0.72)]"
            >
              <span className="block text-left text-[clamp(3.3rem,14vw,9.4rem)] sm:pl-[6%] md:pl-[10%]">
                AUREVIA
              </span>
              <span className="mt-1 block text-right text-[clamp(3.3rem,14vw,9.4rem)] italic text-[#DFC69C] sm:pr-[8%] md:pr-[12%]">
                PLAY
              </span>
            </AureviaTextReveal>

            {/* Bloque comercial minimalista estable sobre la escena */}
            <div className="pointer-events-auto mt-7 flex flex-col items-center text-center sm:mt-9">
              <AureviaTextReveal
                as="p"
                variant="subtitle"
                reducedMotion={reducedMotion}
                delay={0.12}
                className="font-serif text-xl font-light tracking-wide text-[#FAF7F2] drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)] sm:text-2xl"
              >
                No solo asisten. También juegan.
              </AureviaTextReveal>

              <button
                type="button"
                onClick={handleStart}
                className="group mt-5 inline-flex min-h-[52px] items-center justify-center gap-2.5 border border-[#DFC69C] bg-[#DFC69C] px-8 text-xs font-bold uppercase tracking-[0.2em] text-[#080808] shadow-[0_18px_45px_rgba(0,0,0,0.55)] transition hover:bg-[#EDE2D2] active:scale-[0.98]"
              >
                <Play
                  className="h-3.5 w-3.5 fill-current transition-transform duration-300 group-hover:scale-110"
                  aria-hidden="true"
                />
                <span>VIVE AUREVIA PLAY</span>
              </button>

              <p className="mt-3 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#EDE2D2]/80 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                SIN REGISTRO · DEMOSTRACIÓN INTERACTIVA
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* RECORRIDO INTERACTIVO SECUENCIAL (CARGA DIFERIDA AL PULSAR VIVE AUREVIA PLAY) */
        <div className="relative z-10 mx-auto max-w-[1200px] px-4 py-14 sm:px-8 sm:py-20 lg:px-10">
          <Suspense
            fallback={
              <div
                role="status"
                className="mx-auto flex min-h-[340px] max-w-3xl items-center justify-center border border-[#B99A65]/35 bg-[#141210] p-6 font-serif text-lg text-[#DFC69C]"
              >
                Preparando experiencia interactiva…
              </div>
            }
          >
            <SequentialPlayStage
              step={step}
              roundKey={roundKey}
              soundEnabled={soundEnabled}
              reducedMotion={reducedMotion}
              onToggleSound={() => setSoundEnabled((s) => !s)}
              onStepChange={(next) => {
                setStep(next);
                setRoundKey(0);
              }}
              onResetCurrent={handleResetCurrent}
              onRestartAll={handleRestartAll}
              onExit={handleExit}
            />
          </Suspense>
        </div>
      )}
    </section>
  );
}

export default PlayExperience;
