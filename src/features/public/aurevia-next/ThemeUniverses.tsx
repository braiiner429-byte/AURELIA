import { memo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { EditorialPicture } from './EditorialPicture';
import { navigateToCinematicScene } from './motionDesignSystem';

interface ThemeUniversesProps {
  reducedMotion: boolean;
  onSelectAvailableCategory: (cat: CelebrationCategoryId) => void;
}

interface MotionUniverseItem {
  id:
    | 'luxury_wedding'
    | 'royal_xv'
    | 'magic_baby'
    | 'neon_party'
    | 'horror_cinematic'
    | 'superhero_universe'
    | 'racing_experience'
    | 'jurassic_adventure';
  name: string;
  availability: 'available' | 'upcoming_concept';
  badge: string;
  mappedCategory?: CelebrationCategoryId;
  accent: string;
  backdropGradient: string;
  atmosphereDesc: string;
  motionSignature: string;
  photoSrc: string;
  photoPos: string;
}

const MOTION_UNIVERSES: readonly MotionUniverseItem[] = [
  {
    id: 'luxury_wedding',
    name: 'Luxury Wedding',
    availability: 'available',
    badge: 'Disponible hoy · Bodas',
    mappedCategory: 'wedding',
    accent: '#D7BD91',
    backdropGradient: 'radial-gradient(ellipse at 50% 45%, rgba(215,189,145,0.22), rgba(8,8,8,0.96) 72%)',
    atmosphereDesc:
      'Pétalos orgánicos, velos de seda marfil, iluminación cálida de museo y fotografía protagonista.',
    motionSignature: 'Floating Petals · Silk Motion · Golden Dust',
    photoSrc: '/images/editorial/demo-wedding-cover.jpg',
    photoPos: '50% 26%',
  },
  {
    id: 'royal_xv',
    name: 'Royal XV',
    availability: 'available',
    badge: 'Disponible hoy · XV años',
    mappedCategory: 'quinceanera',
    accent: '#E2C799',
    backdropGradient: 'radial-gradient(ellipse at 50% 40%, rgba(185,154,101,0.26), rgba(8,8,8,0.96) 72%)',
    atmosphereDesc:
      'Cortinaje escénico, mariposas sutiles en contraluz, reflejos cristalinos y destellos de gala.',
    motionSignature: 'Crystal Glow · Pearl Reflections · Cortinas de Gala',
    photoSrc: '/images/demo/xv-glam-portrait.jpg',
    photoPos: '50% 20%',
  },
  {
    id: 'magic_baby',
    name: 'Magic Baby',
    availability: 'available',
    badge: 'Disponible hoy · Baby Shower',
    mappedCategory: 'baby_shower',
    accent: '#EDE2D2',
    backdropGradient: 'radial-gradient(ellipse at 50% 45%, rgba(237,226,210,0.2), rgba(14,12,10,0.96) 72%)',
    atmosphereDesc:
      'Nubes etéreas en desplazamiento lento, polvo estelar suave y calidez artesanal.',
    motionSignature: 'Floating Clouds · Celestial Dreams · Watercolor Veil',
    photoSrc: '/images/editorial/baby-shower-cover.jpg',
    photoPos: '66% 22%',
  },
  {
    id: 'neon_party',
    name: 'Neon Party',
    availability: 'available',
    badge: 'Disponible hoy · Cumpleaños',
    mappedCategory: 'birthday',
    accent: '#D7BD91',
    backdropGradient: 'radial-gradient(ellipse at 50% 45%, rgba(185,154,101,0.25), rgba(8,8,8,0.96) 72%)',
    atmosphereDesc:
      'Destellos nocturnos sofisticados, velos de aurora cálida e iluminación de club privado.',
    motionSignature: 'Aurora Light · Celebration Sparkle · Champagne Bokeh',
    photoSrc: '/images/editorial/demo-birthday-cover.jpg',
    photoPos: '50% 32%',
  },
  {
    id: 'horror_cinematic',
    name: 'Horror Cinematic',
    availability: 'upcoming_concept',
    badge: 'Próxima colección conceptual · En desarrollo',
    accent: '#A8896C',
    backdropGradient: 'radial-gradient(ellipse at 50% 50%, rgba(92,38,34,0.28), rgba(8,8,8,0.98) 74%)',
    atmosphereDesc:
      'Capas densas de niebla, claroscuro teatral y siluetas escultóricas que emergen desde los marcos.',
    motionSignature: 'Concepto I+D · Niebla volumétrica CSS & Profundidad de marco',
    photoSrc: '/images/demo/xv-glam-gala.jpg',
    photoPos: '50% 45%',
  },
  {
    id: 'superhero_universe',
    name: 'Superhero Universe',
    availability: 'upcoming_concept',
    badge: 'Próxima colección conceptual · En desarrollo',
    accent: '#D7BD91',
    backdropGradient: 'radial-gradient(ellipse at 50% 45%, rgba(68,94,138,0.26), rgba(8,8,8,0.98) 74%)',
    atmosphereDesc:
      'Emblemas y siluetas heroicas originales que cruzan en paralaje detrás de tipografía monumental.',
    motionSignature: 'Concepto I+D · Capas detrás del titular & Energía cinética',
    photoSrc: '/images/editorial/corporate-cover.jpg',
    photoPos: '50% 34%',
  },
  {
    id: 'racing_experience',
    name: 'Racing Experience',
    availability: 'upcoming_concept',
    badge: 'Próxima colección conceptual · En desarrollo',
    accent: '#D7BD91',
    backdropGradient: 'radial-gradient(ellipse at 50% 45%, rgba(168,78,50,0.24), rgba(8,8,8,0.98) 74%)',
    atmosphereDesc:
      'Estelas luminosas de velocidad, líneas aerodinámicas y telemetría editorial en movimiento.',
    motionSignature: 'Concepto I+D · Trazos de alta velocidad & Perspectiva de pista',
    photoSrc: '/images/editorial/corporate-moment-1.jpg',
    photoPos: '50% 34%',
  },
  {
    id: 'jurassic_adventure',
    name: 'Jurassic Adventure',
    availability: 'upcoming_concept',
    badge: 'Próxima colección conceptual · En desarrollo',
    accent: '#B99A65',
    backdropGradient: 'radial-gradient(ellipse at 50% 45%, rgba(74,98,64,0.26), rgba(8,8,8,0.98) 74%)',
    atmosphereDesc:
      'Follaje botánico en primeros planos desenfocados, bruma ámbar y expedición inmersiva.',
    motionSignature: 'Concepto I+D · Paralaje botánico profundo & Luz ámbar',
    photoSrc: '/images/editorial/graduation-cover.jpg',
    photoPos: '50% 22%',
  },
] as const;

/**
 * Capas vectoriales originales propias de Aurevia para ilustrar la dirección atmosférica de cada universo.
 */
function UniverseAtmosphericOverlay({
  id,
  reducedMotion,
}: {
  id: MotionUniverseItem['id'];
  reducedMotion: boolean;
}) {
  if (id === 'horror_cinematic') {
    return (
      <svg
        viewBox="0 0 600 400"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
      >
        <defs>
          <radialGradient id="mist-grad" cx="50%" cy="75%" r="60%">
            <stop offset="0%" stopColor="#EDE2D2" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#080808" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="300" cy="340" rx="290" ry="90" fill="url(#mist-grad)" />
        {/* Siluetas escultóricas emergiendo sutilmente de los bordes del marco */}
        <path
          d="M0 290 C38 278, 56 254, 72 238 C62 262, 78 266, 92 252 C74 276, 58 296, 0 326 Z"
          fill="#080808"
          stroke="#A8896C"
          strokeOpacity="0.35"
        />
        <path
          d="M600 270 C560 258, 542 236, 524 220 C534 246, 518 250, 504 238 C522 262, 540 282, 600 312 Z"
          fill="#080808"
          stroke="#A8896C"
          strokeOpacity="0.35"
        />
      </svg>
    );
  }

  if (id === 'superhero_universe') {
    return (
      <svg
        viewBox="0 0 600 400"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full opacity-45 ${
          reducedMotion ? '' : 'transition-transform duration-1000'
        }`}
      >
        {/* Silueta heroica geométrica original cruzando detrás del plano tipográfico */}
        <polygon points="110,360 255,70 320,115 210,360" fill="#D7BD91" fillOpacity="0.16" />
        <polygon points="280,55 460,340 390,340 255,110" fill="#FAF7F2" fillOpacity="0.1" />
      </svg>
    );
  }

  if (id === 'royal_xv') {
    return (
      <svg
        viewBox="0 0 600 400"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
      >
        {/* Cortinaje escénico lateral y mariposas doradas minimalistas */}
        <path d="M0 0 Q90 190 22 400 L0 400 Z" fill="#211C18" fillOpacity="0.7" />
        <path d="M600 0 Q510 190 578 400 L600 400 Z" fill="#211C18" fillOpacity="0.7" />
        <path
          d="M165 120 C150 98, 132 108, 148 128 C134 142, 152 150, 165 132 C178 150, 196 142, 182 128 C198 108, 180 98, 165 120 Z"
          fill="#D7BD91"
          fillOpacity="0.55"
        />
        <path
          d="M445 165 C434 148, 420 156, 432 171 C422 182, 435 188, 445 174 C455 188, 468 182, 458 171 C470 156, 456 148, 445 165 Z"
          fill="#D7BD91"
          fillOpacity="0.45"
        />
      </svg>
    );
  }

  if (id === 'racing_experience') {
    return (
      <svg
        viewBox="0 0 600 400"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
      >
        <line x1="20" y1="310" x2="580" y2="120" stroke="#D7BD91" strokeWidth="1.5" strokeOpacity="0.55" />
        <line x1="60" y1="340" x2="590" y2="160" stroke="#B99A65" strokeWidth="0.9" strokeOpacity="0.35" />
        <line x1="0" y1="270" x2="490" y2="105" stroke="#FAF7F2" strokeWidth="0.7" strokeOpacity="0.28" />
      </svg>
    );
  }

  return null;
}

/**
 * ESCENA 10 — UNIVERSOS TEMÁTICOS (`ThemeUniverses`)
 * Capacidades creativas de Aurevia Motion Studio diferenciando con claridad las colecciones
 * disponibles hoy frente a los conceptos temáticos en desarrollo.
 */
export const ThemeUniverses = memo(function ThemeUniverses({
  reducedMotion,
  onSelectAvailableCategory,
}: ThemeUniversesProps) {
  const [selectedId, setSelectedId] = useState<MotionUniverseItem['id']>('luxury_wedding');

  const active =
    MOTION_UNIVERSES.find((u) => u.id === selectedId) ?? MOTION_UNIVERSES[0];

  return (
    <section
      id="universos-tematicos"
      className="scroll-mt-16 relative overflow-hidden bg-[#080808] px-5 py-24 text-[#FAF7F2] sm:px-9 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{ background: active.backdropGradient }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px]">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.32em] text-[#D7BD91]">
              <Sparkles className="h-3.5 w-3.5 text-[#B99A65]" />
              <span>Aurevia Motion Studio · Dirección Atmosférica</span>
            </p>
            <h2 className="mt-3 font-serif text-4xl font-light leading-[0.96] tracking-[-0.02em] text-[#FAF7F2] sm:text-6xl">
              Universos temáticos con{' '}
              <span className="italic text-[#D7BD91]">atmósfera propia.</span>
            </h2>
          </div>

          <p className="max-w-md text-xs leading-relaxed text-[#EDE2D2]/78 sm:text-sm">
            Explora las colecciones disponibles y conoce los conceptos en desarrollo.
          </p>
        </div>

        <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-12">
          {/* Selector dividido entre Disponibles Hoy y Próxima Colección Conceptual */}
          <div className="space-y-6 lg:col-span-5">
            <div>
              <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D7BD91]">
                Colecciones disponibles en catálogo actual
              </p>
              <div className="grid grid-cols-2 gap-2">
                {MOTION_UNIVERSES.filter((u) => u.availability === 'available').map((u) => {
                  const isCurrent = u.id === active.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      aria-pressed={isCurrent}
                      onClick={() => setSelectedId(u.id)}
                      className={`border px-3.5 py-3 text-left transition ${
                        isCurrent
                          ? 'border-[#B99A65] bg-[#211C18] text-[#FAF7F2]'
                          : 'border-[#EDE2D2]/15 bg-[#141210]/75 text-[#EDE2D2]/78 hover:border-[#D7BD91]/55'
                      }`}
                    >
                      <span className="block font-serif text-lg font-medium">{u.name}</span>
                      <span className="text-[9.5px] uppercase tracking-[0.16em] text-[#B99A65]">
                        Disponible
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#EDE2D2]/60">
                Próxima colección conceptual · Laboratorio Motion Studio
              </p>
              <div className="grid grid-cols-2 gap-2">
                {MOTION_UNIVERSES.filter((u) => u.availability === 'upcoming_concept').map((u) => {
                  const isCurrent = u.id === active.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      aria-pressed={isCurrent}
                      onClick={() => setSelectedId(u.id)}
                      className={`border px-3.5 py-3 text-left transition ${
                        isCurrent
                          ? 'border-[#D7BD91] bg-[#211C18] text-[#FAF7F2]'
                          : 'border-[#EDE2D2]/12 bg-[#141210]/45 text-[#EDE2D2]/68 hover:border-[#EDE2D2]/35'
                      }`}
                    >
                      <span className="block font-serif text-lg font-medium">{u.name}</span>
                      <span className="text-[9.5px] uppercase tracking-[0.16em] text-[#EDE2D2]/55">
                        Próxima colección
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Escenario atmosférico del universo seleccionado */}
          <div className="relative min-h-[380px] overflow-hidden border border-[#B99A65]/35 bg-[#141210] lg:col-span-7">
            <EditorialPicture
              src={active.photoSrc}
              alt={active.name}
              style={{ objectPosition: active.photoPos }}
              className="absolute inset-0 h-full w-full rounded-none object-cover opacity-65 transition-opacity duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/55 to-[#080808]/35" />

            <UniverseAtmosphericOverlay id={active.id} reducedMotion={reducedMotion} />

            <div className="relative z-10 flex h-full min-h-[380px] flex-col justify-between p-6 sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] ${
                    active.availability === 'available'
                      ? 'bg-[#B99A65] text-[#080808]'
                      : 'border border-[#D7BD91]/55 bg-[#080808]/80 text-[#D7BD91]'
                  }`}
                >
                  {active.badge}
                </span>

                <span className="text-[10px] uppercase tracking-[0.2em] text-[#EDE2D2]/65">
                  {active.motionSignature}
                </span>
              </div>

              <div className="mt-12 max-w-xl">
                <h3 className="font-serif text-4xl font-light tracking-[-0.02em] text-[#FAF7F2] sm:text-6xl">
                  {active.name}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#EDE2D2]/88 sm:text-base">
                  {active.atmosphereDesc}
                </p>

                <div className="mt-6">
                  {active.availability === 'available' && active.mappedCategory ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectAvailableCategory(active.mappedCategory!);
                        navigateToCinematicScene('personaliza');
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 border border-[#B99A65] bg-[#B99A65] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#080808] transition hover:bg-[#D7BD91]"
                    >
                      <span>Personalizar esta atmósfera</span>
                    </button>
                  ) : (
                    <p className="text-xs italic text-[#D7BD91]">
                      Concepto visual en desarrollo dentro de Aurevia Motion Studio — reservado para
                      próximos lanzamientos temáticos.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
