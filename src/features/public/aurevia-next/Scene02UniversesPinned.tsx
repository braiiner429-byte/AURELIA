import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import {
  CELEBRATION_SHOWROOM_CATEGORIES,
  type CelebrationCategoryId,
} from '@/features/demo/experiencesCatalog';
import { CATEGORY_LIGHT_IDENTITIES } from '@/lib/luxuryLightTheme';
import { scrollToScene } from './CinematicNavHeader';
import { EditorialPicture } from './EditorialPicture';
import { buildCleanDemoHref } from '@/lib/demoReturnNavigation';
import { CATEGORY_TO_DEMO_SLUG } from './useCommercialExperienceJourney';

gsap.registerPlugin(ScrollTrigger);

interface Scene02UniversesPinnedProps {
  reducedMotion: boolean;
  onSelectCategoryForConfigurator: (cat: CelebrationCategoryId) => void;
}

const UNIVERSE_MEDIA: Record<
  CelebrationCategoryId,
  {
    src: string;
    honoree: string;
    atmosphere: string;
    defaultPlan: 'memories' | 'experience';
  }
> = {
  wedding: {
    src: '/images/editorial/demo-wedding-cover.jpg',
    honoree: 'Valeria & Alejandro',
    atmosphere: 'Papelería digital marfil, confirmación sencilla, álbum colaborativo y gala 16:9.',
    defaultPlan: 'experience',
  },
  quinceanera: {
    src: '/images/demo/xv-glam-gala.jpg',
    honoree: 'Los XV de Isabella',
    atmosphere: 'Apertura cinematográfica de gala, historias en vivo, marcos de autor y juegos por mesas.',
    defaultPlan: 'experience',
  },
  birthday: {
    src: '/images/editorial/demo-birthday-cover.jpg',
    honoree: 'Celebración Golden Night',
    atmosphere: 'Estética nocturna cálida con retos fotográficos, brindis compartidos y premiación.',
    defaultPlan: 'experience',
  },
  baby_shower: {
    src: '/images/editorial/baby-shower-cover.jpg',
    honoree: 'Bienvenida Baby Emma',
    atmosphere: 'Delicadeza editorial en crema y rosa empolvado con libro de dedicatorias familiares.',
    defaultPlan: 'memories',
  },
  graduation: {
    src: '/images/editorial/graduation-cover.jpg',
    honoree: 'Graduación de Valentina',
    atmosphere: 'Ceremonia y recepción con itinerario claro, memorias familiares y pantalla en vivo.',
    defaultPlan: 'memories',
  },
  corporate: {
    src: '/images/editorial/corporate-cover.jpg',
    honoree: 'Aurevia Business Summit 2027',
    atmosphere: 'Acreditación ágil, agenda ejecutiva, networking fotográfico y proyección institucional.',
    defaultPlan: 'experience',
  },
};

/**
 * ESCENA 02 — UNIVERSOS DE CELEBRACIÓN
 * Escenario de gran formato fijado temporalmente (`ScrollTrigger pin + scrub`) en escritorio,
 * con máscaras verticales de fundido y revelación por filas CSS Grid (`0fr -> 1fr`) para las 6 categorías.
 */
export function Scene02UniversesPinned({
  reducedMotion,
  onSelectCategoryForConfigurator,
}: Scene02UniversesPinnedProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current) return;

      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px)', () => {
        const total = CELEBRATION_SHOWROOM_CATEGORIES.length;
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: 'top top',
          end: `+=${total * 52}%`,
          pin: true,
          scrub: 1.1,
          onUpdate: (self) => {
            const idx = Math.min(total - 1, Math.floor(self.progress * total));
            setActiveIndex((prev) => (prev === idx ? prev : idx));
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  const activeCategory = CELEBRATION_SHOWROOM_CATEGORIES[activeIndex] ?? CELEBRATION_SHOWROOM_CATEGORIES[0];
  const activeMeta = UNIVERSE_MEDIA[activeCategory.id];
  const activeSlug = CATEGORY_TO_DEMO_SLUG[activeCategory.id];
  const demoHref = buildCleanDemoHref(activeSlug, activeMeta.defaultPlan);

  return (
    <section
      ref={sectionRef}
      id="universos"
      className="an-vertical-feather relative min-h-[100svh] w-full overflow-hidden bg-[#0B0907] text-[#FAF6EE]"
    >
      {/* Capas fotográficas de gran formato para los 6 universos */}
      <div className="absolute inset-0">
        {CELEBRATION_SHOWROOM_CATEGORIES.map((cat, idx) => {
          const media = UNIVERSE_MEDIA[cat.id];
          const isCurrent = idx === activeIndex;
          return (
            <div
              key={cat.id}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 transition-all duration-700 ease-out ${
                isCurrent ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
              }`}
            >
              <EditorialPicture
                src={media.src}
                alt={`${cat.label} — ${media.honoree}`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                style={{ objectPosition: cat.objectPosition ?? 'center' }}
                className="h-full w-full object-cover"
              />
            </div>
          );
        })}

        {/* Viñeta lateral y vertical cinematográfica */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(11,9,7,0.9) 0%, rgba(11,9,7,0.48) 48%, rgba(11,9,7,0.86) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0907] via-transparent to-[#0B0907]/75"
        />
      </div>

      {/* Contenido superpuesto */}
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1440px] flex-col justify-between px-5 py-24 sm:px-9 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
        {/* Columna protagonista izquierda */}
        <div className="lg:col-span-7">
          <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.3em] text-[#C6A56B]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Escena 02 · Universos de Celebración</span>
          </p>

          <p className="mt-4 font-serif text-lg italic text-[#E8DCC8]/85 sm:text-xl">
            0{activeIndex + 1} / 06 — {CATEGORY_LIGHT_IDENTITIES[activeCategory.id].identityName}
          </p>

          <h2 className="mt-2 font-display text-4xl font-semibold uppercase leading-[0.95] tracking-[0.02em] text-[#FAF6EE] sm:text-6xl lg:text-7xl">
            {activeCategory.label}
          </h2>

          <p className="mt-3 font-serif text-2xl italic text-[#C6A56B] sm:text-3xl">
            {activeMeta.honoree}
          </p>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#E8DCC8]/90 sm:text-base">
            {activeCategory.shortDescription} {activeMeta.atmosphere}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              to={demoHref}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#C6A56B] px-6 text-xs font-bold uppercase tracking-[0.18em] text-[#0B0907] transition hover:bg-[#DFC08A]"
            >
              <span>Abrir demostración {activeCategory.label}</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => {
                onSelectCategoryForConfigurator(activeCategory.id);
                scrollToScene('selector');
              }}
              className="inline-flex min-h-[48px] items-center rounded-full border border-[#E8DCC8]/35 bg-[#14100D]/75 px-6 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF6EE] backdrop-blur-md transition hover:border-[#C6A56B] hover:text-[#C6A56B]"
            >
              Ver planes para {activeCategory.label}
            </button>
          </div>
        </div>

        {/* Riel interactivo de las 6 categorías con expansión CSS Grid 0fr -> 1fr */}
        <div className="mt-10 lg:col-span-5 lg:mt-0">
          {/* Selector táctil compacto en móvil */}
          <div className="grid grid-cols-3 gap-2 lg:hidden">
            {CELEBRATION_SHOWROOM_CATEGORIES.map((cat, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                    isCurrent
                      ? 'border-[#C6A56B] bg-[#C6A56B] text-[#0B0907]'
                      : 'border-[#E8DCC8]/20 bg-[#14100D]/75 text-[#E8DCC8]/85'
                  }`}
                >
                  <span className="block text-[9px] opacity-75">0{idx + 1}</span>
                  <span className="truncate block">{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Lista editorial con revelación `grid-template-rows` en escritorio */}
          <div className="hidden space-y-2 rounded-3xl border border-[#E8DCC8]/15 bg-[#0B0907]/65 p-5 backdrop-blur-xl lg:block">
            {CELEBRATION_SHOWROOM_CATEGORIES.map((cat, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`w-full rounded-2xl border px-4 py-3 text-left transition-all duration-300 ${
                    isCurrent
                      ? 'border-[#C6A56B]/70 bg-[#1A1410]'
                      : 'border-transparent hover:border-[#E8DCC8]/15 hover:bg-[#14100D]/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm uppercase tracking-[0.18em] text-[#FAF6EE]">
                      <span className="mr-2.5 font-serif italic text-[#C6A56B]">0{idx + 1}</span>
                      {cat.label}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full transition ${
                        isCurrent ? 'bg-[#C6A56B]' : 'bg-[#E8DCC8]/20'
                      }`}
                    />
                  </div>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-500 ${
                      isCurrent ? 'mt-2 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden text-xs leading-relaxed text-[#E8DCC8]/75">
                      {UNIVERSE_MEDIA[cat.id].honoree} — {cat.shortDescription}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
