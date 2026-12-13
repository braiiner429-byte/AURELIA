import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * TRANSICIÓN TIPOGRÁFICA — ESCENA #recorrido
 * Promesa comercial minimalista optimizada Mobile First entre «El arte de Celebrar»
 * y «Aurevia Social», animada con GSAP SplitText (`chars, words`) y revertida al finalizar.
 */
export function Scene04BeforeDuringAfter({ reducedMotion }: { reducedMotion: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const promiseRef = useRef<HTMLHeadingElement>(null);
  const highlightRef = useRef<HTMLSpanElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const heading = promiseRef.current;
    if (reducedMotion || !section || !heading) return;

    let cancelled = false;
    let ctx: gsap.Context | null = null;
    let split: SplitText | null = null;

    const initAnimation = () => {
      if (cancelled) return;

      try {
        ctx = gsap.context(() => {
          split = SplitText.create(heading, { type: 'chars, words' });
          const isMobile = window.innerWidth < 768;

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              start: isMobile ? 'top 86%' : 'top 80%',
              once: true,
            },
            onComplete: () => {
              split?.revert();
              split = null;
            },
          });

          tl.from(split.chars, {
            duration: isMobile ? 0.72 : 0.88,
            opacity: 0,
            scale: 0.88,
            y: isMobile ? 28 : 42,
            rotationX: 90,
            transformOrigin: '0% 50% -30',
            ease: 'power3.out',
            stagger: isMobile ? 0.024 : 0.032,
          });

          if (glowRef.current) {
            tl.fromTo(
              glowRef.current,
              { opacity: 0.35, scale: 0.92 },
              { opacity: 1, scale: 1, duration: 0.9, ease: 'power2.out' },
              0,
            );
          }

          if (highlightRef.current) {
            tl.fromTo(
              highlightRef.current,
              { textShadow: '0 0 0px rgba(215, 189, 145, 0)' },
              {
                textShadow: '0 0 26px rgba(215, 189, 145, 0.28)',
                duration: 0.85,
                ease: 'power2.out',
              },
              '-=0.45',
            );
          }
        }, section);
      } catch {
        split?.revert();
        split = null;
      }
    };

    const fontsReady = document.fonts?.ready;
    if (fontsReady) {
      fontsReady.then(initAnimation).catch(initAnimation);
    } else {
      initAnimation();
    }

    return () => {
      cancelled = true;
      split?.revert();
      split = null;
      ctx?.revert();
      ctx = null;
    };
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="recorrido"
      aria-labelledby="recorrido-titulo"
      className="relative flex min-h-[46svh] w-full items-center justify-center overflow-x-clip bg-[#080808] px-4 py-14 text-center sm:min-h-[52svh] sm:px-8 sm:py-20 lg:min-h-[58svh] lg:py-28"
    >
      {/* Iluminación radial cálida extremadamente sutil detrás de la frase */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 54% at 50% 48%, rgba(215, 189, 145, 0.09) 0%, rgba(185, 154, 101, 0.03) 48%, transparent 76%)',
        }}
      />

      {/* Suavizado inferior hacia la siguiente sección */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-b from-transparent to-[#141210]/70 sm:h-16"
      />

      <div
        style={{ perspective: '600px' }}
        className="relative z-10 mx-auto w-[90%] max-w-[1160px]"
      >
        <h2
          id="recorrido-titulo"
          ref={promiseRef}
          className="font-serif text-[clamp(2rem,calc(1.35rem+4vw),5.15rem)] font-light leading-[1.1] tracking-[-0.022em] text-[#FAF7F2]"
        >
          <span className="block">Haremos única, fácil</span>
          <span
            ref={highlightRef}
            className="mt-1 block italic text-[#DFC69C]"
            style={{ textShadow: '0 0 22px rgba(215, 189, 145, 0.22)' }}
          >
            e inolvidable
          </span>
          <span className="mt-1 block">tu celebración.</span>
        </h2>
      </div>
    </section>
  );
}
