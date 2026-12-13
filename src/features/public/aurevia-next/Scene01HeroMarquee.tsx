import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ChevronDown } from 'lucide-react';
import { AureviaEmblemAnimated } from './AureviaEmblemAnimated';
import { scrollToScene } from './CinematicNavHeader';
import { EditorialPicture } from './EditorialPicture';

gsap.registerPlugin(ScrollTrigger);

interface Scene01HeroMarqueeProps {
  reducedMotion: boolean;
}

const COLUMNS: readonly { speedClass: string; reverse?: boolean; offset?: boolean; items: { src: string; alt: string }[] }[] = [
  {
    speedClass: 'an-vscroll-38',
    items: [
      { src: '/images/editorial/demo-wedding-cover.jpg', alt: 'Boda editorial Aurevia' },
      { src: '/images/editorial/baby-shower-cover.jpg', alt: 'Baby Shower Aurevia' },
      { src: '/images/editorial/corporate-cover.jpg', alt: 'Evento corporativo Aurevia' },
    ],
  },
  {
    speedClass: 'an-vscroll-54',
    reverse: true,
    offset: true,
    items: [
      { src: '/images/editorial/demo-xv-cover.jpg', alt: 'XV Años Aurevia' },
      { src: '/images/editorial/wedding-moment-1.jpg', alt: 'Recuerdos compartidos en vivo' },
      { src: '/images/editorial/graduation-cover.jpg', alt: 'Graduación Aurevia' },
    ],
  },
  {
    speedClass: 'an-vscroll-44',
    items: [
      { src: '/images/editorial/hero-celebration.jpg', alt: 'Gala de celebración Aurevia' },
      { src: '/images/editorial/demo-birthday-cover.jpg', alt: 'Cumpleaños Golden Night' },
      { src: '/images/demo/xv-glam-gala.jpg', alt: 'Recepción de gala XV' },
    ],
  },
  {
    speedClass: 'an-vscroll-64',
    reverse: true,
    offset: true,
    items: [
      { src: '/images/editorial/wedding-moment-2.jpg', alt: 'Brindis de boda' },
      { src: '/images/editorial/birthday-moment-1.jpg', alt: 'Celebración entre amigos' },
      { src: '/images/editorial/corporate-moment-1.jpg', alt: 'Networking empresarial' },
    ],
  },
  {
    speedClass: 'an-vscroll-48',
    items: [
      { src: '/images/demo/xv-glam-portrait.jpg', alt: 'Retrato XV Glam' },
      { src: '/images/editorial/baby-shower-moment-1.jpg', alt: 'Detalles Baby Shower' },
      { src: '/images/steps/step-4-disfruta.jpg', alt: 'Invitados disfrutando la fiesta' },
    ],
  },
];

/**
 * ESCENA 01 — AUREVIA
 * Mosaico fotográfico en movimiento con perspectiva 3D (5 columnas en escritorio,
 * 2 columnas contrapuestas en móvil), máscaras verticales de fundido, emblema oficial animado
 * y tipografía monumental que comunica al instante la propuesta comercial de Aurevia.
 */
export function Scene01HeroMarquee({ reducedMotion }: Scene01HeroMarqueeProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current || !gridRef.current || !copyRef.current) return;

      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px)', () => {
        gsap.set(gridRef.current, {
          rotateX: 17,
          scale: 1.18,
          transformPerspective: 1050,
          transformOrigin: '50% 50%',
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 1,
          },
        });

        tl.to(
          gridRef.current,
          {
            rotateX: 2,
            scale: 1.03,
            yPercent: 8,
            ease: 'none',
          },
          0,
        ).to(
          copyRef.current,
          {
            scale: 0.94,
            opacity: 0.18,
            yPercent: -10,
            ease: 'none',
          },
          0,
        );
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  return (
    <section
      ref={sectionRef}
      id="inicio"
      className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#0B0907] text-[#FAF6EE]"
    >
      {/* Mosaico en movimiento (5 cols 3D en desktop, 2 cols planas en móvil) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden [perspective:1050px]">
        <div
          ref={gridRef}
          className={`grid h-[125%] -mt-[8%] grid-cols-2 gap-3 px-3 lg:grid-cols-5 lg:gap-4 lg:px-5 [transform-style:preserve-3d] ${
            reducedMotion ? 'opacity-30' : 'an-hero-grid-dim'
          }`}
        >
          {COLUMNS.map((col, colIdx) => {
            const visibility = colIdx >= 2 ? 'hidden lg:flex' : 'flex';
            const animClass = reducedMotion
              ? ''
              : `${col.speedClass} ${col.reverse ? 'an-vscroll-reverse' : ''}`;
            const repeated = [...col.items, ...col.items];

            return (
              <div
                key={colIdx}
                className={`${visibility} flex-col gap-3 lg:gap-4 ${
                  col.offset ? '-translate-y-12' : ''
                } ${animClass}`}
              >
                {repeated.map((img, imgIdx) => (
                  <div
                    key={`${img.src}-${imgIdx}`}
                    className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-[#18130F]"
                  >
                    <EditorialPicture
                      src={img.src}
                      alt={img.alt}
                      priority={colIdx < 2 && imgIdx < 2}
                      loading={colIdx < 2 && imgIdx < 2 ? 'eager' : 'lazy'}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Máscaras superior, inferior y radial para lectura impecable */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#0B0907] via-[#0B0907]/75 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-[#0B0907] via-[#0B0907]/85 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(11,9,7,0.78) 0%, rgba(11,9,7,0.46) 54%, rgba(11,9,7,0.82) 100%)',
        }}
      />

      {/* Identidad protagonista y propuesta comercial inmediata */}
      <div
        ref={copyRef}
        className="relative z-20 mx-auto flex max-w-5xl flex-col items-center px-5 pt-16 pb-20 text-center sm:px-8"
      >
        <div className={reducedMotion ? '' : 'an-cinematic-title-reveal'}>
          <AureviaEmblemAnimated tone="light" size="monument" animateEntry={!reducedMotion} />
        </div>

        <h1
          className={`mt-5 font-display text-[clamp(3.1rem,12.5vw,9.2rem)] font-semibold uppercase leading-[0.88] tracking-[0.06em] text-[#C6A56B] ${
            reducedMotion ? '' : 'an-cinematic-title-reveal [animation-delay:160ms]'
          }`}
        >
          AUREVIA
        </h1>

        <p
          className={`mt-3 text-xs font-semibold uppercase tracking-[0.34em] text-[#F6F1E8]/90 sm:text-sm ${
            reducedMotion ? '' : 'an-cinematic-title-reveal [animation-delay:320ms]'
          }`}
        >
          Invitaciones Digitales &amp; Experiencias Interactivas
        </p>

        <p
          className={`mt-5 max-w-xl font-serif text-xl font-light leading-relaxed text-[#E8DCC8] sm:text-2xl ${
            reducedMotion ? '' : 'an-cinematic-title-reveal [animation-delay:440ms]'
          }`}
        >
          Tu evento comienza con una invitación inolvidable y cobra vida con confirmaciones,
          red social privada, juegos y pantalla gigante. Todo desde un solo enlace.
        </p>

        <div
          className={`mt-8 flex flex-col items-center gap-3.5 sm:flex-row ${
            reducedMotion ? '' : 'an-cinematic-title-reveal [animation-delay:560ms]'
          }`}
        >
          <button
            type="button"
            onClick={() => scrollToScene('selector')}
            className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-[#C6A56B] px-8 text-xs font-bold uppercase tracking-[0.2em] text-[#0B0907] shadow-[0_18px_40px_-14px_rgba(198,165,107,0.55)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#DFC08A]"
          >
            Configurar mi celebración
          </button>

          <button
            type="button"
            onClick={() => scrollToScene('planes')}
            className="inline-flex min-h-[50px] items-center justify-center rounded-full border border-[#E8DCC8]/35 bg-[#14100D]/70 px-7 text-xs font-semibold uppercase tracking-[0.18em] text-[#FAF6EE] backdrop-blur-md transition duration-300 hover:border-[#C6A56B] hover:text-[#C6A56B]"
          >
            Planes desde $50.000 COP
          </button>
        </div>
      </div>

      {/* Flecha flotante hacia Escena 02 */}
      <button
        type="button"
        onClick={() => scrollToScene('universos')}
        aria-label="Avanzar a Universos de Celebración"
        className={`absolute bottom-6 left-1/2 z-20 -translate-x-1/2 rounded-full p-2 text-[#C6A56B] transition hover:text-[#FAF6EE] ${
          reducedMotion ? '' : 'an-arrow-float'
        }`}
      >
        <ChevronDown className="h-7 w-7 stroke-[1.5]" />
      </button>
    </section>
  );
}
