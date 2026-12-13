import { memo, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Eye,
  MailOpen,
  MapPin,
  Music,
  Sparkles,
} from 'lucide-react';
import {
  STUDIO_SHOWROOM_STYLES,
  type CelebrationCategoryId,
  type ShowroomStyleEntry,
} from '@/features/demo/experiencesCatalog';
import { EditorialPicture } from './EditorialPicture';
import { MOTION_PERSPECTIVE, navigateToCinematicScene } from './motionDesignSystem';

gsap.registerPlugin(ScrollTrigger);

interface InvitationShowcaseProps {
  reducedMotion: boolean;
  activeCategory: CelebrationCategoryId;
  onSelectCategory: (cat: CelebrationCategoryId) => void;
  onPreviewStyle: (style: ShowroomStyleEntry) => void;
}

interface CuratedInvitationMeta {
  category: CelebrationCategoryId;
  categoryLabel: string;
  title: string;
  honorees: string;
  occasion: string;
  dateLabel: string;
  venueLabel: string;
  countdown: { d: string; h: string; m: string };
  coverSrc: string;
  coverPos: string;
  monogram: string;
  surfaceBg: string;
  cardBg: string;
  textInk: string;
  accent: string;
  demoPath: string;
  styleIdHint: string;
}

const CURATED_INVITATIONS: readonly CuratedInvitationMeta[] = [
  {
    category: 'wedding',
    categoryLabel: 'Bodas',
    title: 'Romantic Ivory',
    honorees: 'Valeria & Alejandro',
    occasion: 'NUESTRA BODA · CARTAGENA',
    dateLabel: '18 · Octubre · 5:00 PM',
    venueLabel: 'Claustro Santa Clara, Centro Histórico',
    countdown: { d: '48', h: '14', m: '32' },
    coverSrc: '/images/editorial/demo-wedding-cover.jpg',
    coverPos: '50% 26%',
    monogram: 'V&A',
    surfaceBg: '#FAF7F2',
    cardBg: '#FFFDFA',
    textInk: '#342D27',
    accent: '#B99A65',
    demoPath: '/boda',
    styleIdHint: 'romantic_ivory',
  },
  {
    category: 'quinceanera',
    categoryLabel: 'XV años',
    title: 'Royal XV Gala',
    honorees: 'Isabella Restrepo',
    occasion: 'MIS QUINCE AÑOS · NOCHE DE GALA',
    dateLabel: '22 · Noviembre · 7:30 PM',
    venueLabel: 'Club El Nogal · Salón Imperial',
    countdown: { d: '62', h: '09', m: '18' },
    coverSrc: '/images/demo/xv-glam-portrait.jpg',
    coverPos: '50% 20%',
    monogram: 'IR',
    surfaceBg: '#141210',
    cardBg: '#211C18',
    textInk: '#FAF7F2',
    accent: '#D7BD91',
    demoPath: '/xv',
    styleIdHint: 'xv_glam',
  },
  {
    category: 'birthday',
    categoryLabel: 'Cumpleaños',
    title: 'Golden Night',
    honorees: 'Celebración de Martín',
    occasion: 'GOLDEN NIGHT · ANIVERSARIO XL',
    dateLabel: '06 · Diciembre · 8:00 PM',
    venueLabel: 'Terraza Parque 93 · Bogotá',
    countdown: { d: '24', h: '21', m: '45' },
    coverSrc: '/images/editorial/demo-birthday-cover.jpg',
    coverPos: '50% 32%',
    monogram: 'GN',
    surfaceBg: '#191512',
    cardBg: '#241E19',
    textInk: '#FAF7F2',
    accent: '#B99A65',
    demoPath: '/cumpleanos',
    styleIdHint: 'golden_birthday',
  },
  {
    category: 'baby_shower',
    categoryLabel: 'Baby Shower',
    title: 'Sweet Bloom',
    honorees: 'Bienvenida Baby Emma',
    occasion: 'DULCE ESPERA · BRUNCH FAMILIAR',
    dateLabel: '14 · Septiembre · 10:30 AM',
    venueLabel: 'Jardín Botánico El Retiro',
    countdown: { d: '19', h: '08', m: '10' },
    coverSrc: '/images/editorial/baby-shower-cover.jpg',
    coverPos: '66% 22%',
    monogram: 'BE',
    surfaceBg: '#FAF7F2',
    cardBg: '#FFFDFA',
    textInk: '#342D27',
    accent: '#B99A65',
    demoPath: '/demo/baby-shower',
    styleIdHint: 'sweet_blossom',
  },
  {
    category: 'graduation',
    categoryLabel: 'Graduaciones',
    title: 'Golden Achievement',
    honorees: 'Grado de Valentina',
    occasion: 'CEREMONIA & CENA DE HONOR',
    dateLabel: '29 · Noviembre · 6:30 PM',
    venueLabel: 'Hacienda Santa Bárbara',
    countdown: { d: '33', h: '16', m: '05' },
    coverSrc: '/images/editorial/graduation-cover.jpg',
    coverPos: '50% 22%',
    monogram: 'VG',
    surfaceBg: '#FAF7F2',
    cardBg: '#EDE2D2',
    textInk: '#342D27',
    accent: '#876637',
    demoPath: '/demo/graduacion',
    styleIdHint: 'golden_achievement',
  },
  {
    category: 'corporate',
    categoryLabel: 'Corporativos',
    title: 'Executive Summit',
    honorees: 'Business Summit 2027',
    occasion: 'GALA ANUAL & RECONOCIMIENTOS',
    dateLabel: '12 · Marzo · 7:00 PM',
    venueLabel: ' Metropolitan Club · Salón Principal',
    countdown: { d: '75', h: '11', m: '50' },
    coverSrc: '/images/editorial/corporate-cover.jpg',
    coverPos: '50% 34%',
    monogram: 'BS',
    surfaceBg: '#141210',
    cardBg: '#211C18',
    textInk: '#FAF7F2',
    accent: '#D7BD91',
    demoPath: '/demo/corporativo',
    styleIdHint: 'modern_summit',
  },
] as const;

/**
 * ESCENA 03 — INVITACIONES QUE COBRAN VIDA (`InvitationShowcase`)
 * Transición desde la galería 3D: un dispositivo móvil emerge desde el conjunto fotográfico,
 * se aproxima al frente en perspectiva y demuestra en tiempo real personalización, música,
 * cuenta regresiva, mapa, confirmación y acceso a experiencias para las 6 categorías.
 */
export const InvitationShowcase = memo(function InvitationShowcase({
  reducedMotion,
  activeCategory,
  onSelectCategory,
  onPreviewStyle,
}: InvitationShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const centerPhoneRef = useRef<HTMLDivElement>(null);
  const leftPhoneRef = useRef<HTMLButtonElement>(null);
  const rightPhoneRef = useRef<HTMLButtonElement>(null);

  const [envelopeOpen, setEnvelopeOpen] = useState(true);
  const [musicVisualActive, setMusicVisualActive] = useState(true);

  const activeIndex = useMemo(() => {
    const idx = CURATED_INVITATIONS.findIndex((i) => i.category === activeCategory);
    return idx >= 0 ? idx : 0;
  }, [activeCategory]);

  const current = CURATED_INVITATIONS[activeIndex];
  const prevItem =
    CURATED_INVITATIONS[(activeIndex - 1 + CURATED_INVITATIONS.length) % CURATED_INVITATIONS.length];
  const nextItem = CURATED_INVITATIONS[(activeIndex + 1) % CURATED_INVITATIONS.length];

  const handleOpenLiveModal = () => {
    const matched =
      STUDIO_SHOWROOM_STYLES.find(
        (s) => s.id === current.styleIdHint || s.category === current.category,
      ) ?? STUDIO_SHOWROOM_STYLES[0];
    if (matched) {
      onPreviewStyle(matched);
    }
  };

  useGSAP(
    () => {
      const section = sectionRef.current;
      const center = centerPhoneRef.current;
      const left = leftPhoneRef.current;
      const right = rightPhoneRef.current;
      if (reducedMotion || !section || !center) return;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          end: 'center center',
          scrub: 0.95,
        },
      });

      // El dispositivo emerge desde la profundidad fotográfica anterior y se aproxima al centro
      tl.fromTo(
        center,
        {
          y: 88,
          z: -240,
          rotateX: 18,
          rotateY: -12,
          scale: 0.86,
          opacity: 0.4,
        },
        {
          y: 0,
          z: 0,
          rotateX: 2,
          rotateY: -4,
          scale: 1,
          opacity: 1,
          ease: 'power2.out',
        },
        0,
      );

      if (left && right) {
        tl.fromTo(
          left,
          { x: 64, z: -260, rotateY: 32, opacity: 0 },
          { x: -18, z: -90, rotateY: 20, opacity: 0.68, ease: 'power2.out' },
          0.08,
        ).fromTo(
          right,
          { x: -64, z: -260, rotateY: -32, opacity: 0 },
          { x: 18, z: -90, rotateY: -20, opacity: 0.68, ease: 'power2.out' },
          0.08,
        );
      }

      return () => {
        tl.scrollTrigger?.kill();
        tl.kill();
      };
    },
    { scope: sectionRef, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  return (
    <section
      ref={sectionRef}
      id="invitaciones"
      className="scroll-mt-16 relative overflow-hidden bg-gradient-to-b from-[#080808] via-[#141210] to-[#211C18] px-5 py-24 text-[#FAF7F2] sm:px-9 sm:py-32"
    >
      {/* Líneas arquitectónicas sutiles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 grid w-full max-w-[1440px] -translate-x-1/2 grid-cols-4 px-5 sm:px-9"
      >
        <div className="border-l border-[#EDE2D2]/[0.05]" />
        <div className="border-l border-[#EDE2D2]/[0.05]" />
        <div className="border-l border-[#EDE2D2]/[0.05]" />
        <div className="border-x border-[#EDE2D2]/[0.05]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1440px]">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Columna narrativa y selector instantáneo de categorías */}
          <div className="lg:col-span-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#D7BD91]">
              Escena 03 · Invitaciones que Cobran Vida
            </p>

            <h2 className="mt-3 font-serif text-4xl font-light leading-[0.98] tracking-[-0.02em] text-[#FAF7F2] sm:text-6xl">
              Una pieza editorial viva en las manos de cada{' '}
              <span className="italic text-[#D7BD91]">invitado.</span>
            </h2>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#EDE2D2]/82 sm:text-base">
              Sustituye los archivos estáticos por una apertura cinematográfica con sobre sellado,
              fotografía protagonista, música ambiental, cuenta regresiva en tiempo real, ubicación
              interactiva y acceso directo a todas las experiencias de tu celebración.
            </p>

            {/* Cambio progresivo entre las 6 categorías reales (O(1) instantáneo) */}
            <div className="mt-8">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B99A65]">
                Explora cada celebración ({STUDIO_SHOWROOM_STYLES.length} colecciones de estudio)
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {CURATED_INVITATIONS.map((item) => {
                  const selected = item.category === current.category;
                  return (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => onSelectCategory(item.category)}
                      className={`inline-flex min-h-[38px] items-center gap-2 border px-3.5 py-1.5 text-xs font-medium tracking-[0.12em] uppercase transition ${
                        selected
                          ? 'border-[#B99A65] bg-[#B99A65] text-[#080808]'
                          : 'border-[#EDE2D2]/18 bg-[#141210]/80 text-[#EDE2D2]/82 hover:border-[#D7BD91]/60 hover:text-[#FAF7F2]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 ${
                          selected ? 'bg-[#080808]' : 'bg-[#B99A65]'
                        }`}
                      />
                      <span>{item.categoryLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Capacidades demostradas de la invitación */}
            <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-2.5 border-y border-[#EDE2D2]/12 py-4 text-xs text-[#EDE2D2]/85 sm:grid-cols-4">
              <span className="inline-flex items-center gap-1.5">
                <Music className="h-3.5 w-3.5 text-[#B99A65]" /> Música opcional
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#B99A65]" /> Cuenta regresiva
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#B99A65]" /> Ubicación GPS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#B99A65]" /> Confirmación
              </span>
            </div>

            {/* Acciones funcionales y acceso a todas las demostraciones */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleOpenLiveModal}
                className="inline-flex min-h-[48px] items-center gap-2 border border-[#B99A65] bg-[#B99A65] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#080808] transition hover:border-[#D7BD91] hover:bg-[#D7BD91]"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Interactuar en vivo</span>
              </button>

              <button
                type="button"
                onClick={() => setEnvelopeOpen((v) => !v)}
                className="inline-flex min-h-[48px] items-center gap-2 border border-[#EDE2D2]/28 bg-[#141210]/85 px-5 text-xs font-medium uppercase tracking-[0.16em] text-[#FAF7F2] transition hover:border-[#D7BD91] hover:text-[#D7BD91]"
              >
                <MailOpen className="h-3.5 w-3.5 text-[#B99A65]" />
                <span>{envelopeOpen ? 'Ver sobre sellado' : 'Abrir sello'}</span>
              </button>

              <Link
                to={current.demoPath}
                className="inline-flex min-h-[48px] items-center gap-1.5 px-3 text-xs font-medium uppercase tracking-[0.18em] text-[#D7BD91] underline underline-offset-4 hover:text-[#FAF7F2]"
              >
                <span>Abrir demo {current.categoryLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Escenario 3D de dispositivos móviles con profundidad y orientación diferenciada */}
          <div
            style={{ perspective: `${MOTION_PERSPECTIVE.deviceStagePx}px` }}
            className="relative mx-auto flex w-full max-w-[560px] items-center justify-center py-4 lg:col-span-6 [transform-style:preserve-3d]"
          >
            {/* Dispositivo secundario izquierdo (categoría previa) */}
            <button
              ref={leftPhoneRef}
              type="button"
              onClick={() => onSelectCategory(prevItem.category)}
              aria-label={`Cambiar a invitación de ${prevItem.categoryLabel}`}
              style={{
                transform: reducedMotion
                  ? 'translateX(-16px) scale(0.9)'
                  : 'translateZ(-90px) translateX(-18px) rotateY(20deg)',
              }}
              className="absolute left-0 hidden h-[390px] w-[205px] overflow-hidden rounded-[2.1rem] border border-[#EDE2D2]/18 bg-[#141210] p-2 text-left opacity-65 shadow-2xl transition hover:opacity-90 sm:block"
            >
              <EditorialPicture
                src={prevItem.coverSrc}
                alt={prevItem.honorees}
                style={{ objectPosition: prevItem.coverPos }}
                className="h-full w-full rounded-[1.65rem] object-cover"
              />
              <div className="absolute inset-x-2 bottom-2 rounded-b-[1.65rem] bg-gradient-to-t from-[#080808]/90 to-transparent p-3">
                <span className="text-[9px] uppercase tracking-[0.2em] text-[#D7BD91]">
                  {prevItem.categoryLabel}
                </span>
                <p className="truncate font-serif text-sm text-[#FAF7F2]">{prevItem.honorees}</p>
              </div>
            </button>

            {/* Dispositivo secundario derecho (siguiente categoría) */}
            <button
              ref={rightPhoneRef}
              type="button"
              onClick={() => onSelectCategory(nextItem.category)}
              aria-label={`Cambiar a invitación de ${nextItem.categoryLabel}`}
              style={{
                transform: reducedMotion
                  ? 'translateX(16px) scale(0.9)'
                  : 'translateZ(-90px) translateX(18px) rotateY(-20deg)',
              }}
              className="absolute right-0 hidden h-[390px] w-[205px] overflow-hidden rounded-[2.1rem] border border-[#EDE2D2]/18 bg-[#141210] p-2 text-left opacity-65 shadow-2xl transition hover:opacity-90 sm:block"
            >
              <EditorialPicture
                src={nextItem.coverSrc}
                alt={nextItem.honorees}
                style={{ objectPosition: nextItem.coverPos }}
                className="h-full w-full rounded-[1.65rem] object-cover"
              />
              <div className="absolute inset-x-2 bottom-2 rounded-b-[1.65rem] bg-gradient-to-t from-[#080808]/90 to-transparent p-3">
                <span className="text-[9px] uppercase tracking-[0.2em] text-[#D7BD91]">
                  {nextItem.categoryLabel}
                </span>
                <p className="truncate font-serif text-sm text-[#FAF7F2]">{nextItem.honorees}</p>
              </div>
            </button>

            {/* Dispositivo móvil protagonista con invitación interactiva real */}
            <div
              ref={centerPhoneRef}
              className="relative z-20 w-[294px] rounded-[2.6rem] border border-[#B99A65]/55 bg-[#141210] p-3 shadow-[0_42px_95px_-28px_rgba(0,0,0,0.92)] sm:w-[320px]"
            >
              <div className="mx-auto mb-2 flex items-center justify-between px-4">
                <span className="text-[9px] tracking-[0.2em] text-[#EDE2D2]/45 uppercase">
                  Aurevia
                </span>
                <div className="h-1.5 w-14 rounded-full bg-[#EDE2D2]/18" />
                <button
                  type="button"
                  onClick={() => setMusicVisualActive((v) => !v)}
                  aria-label="Alternar indicador musical"
                  className="inline-flex items-center gap-1 text-[9px] text-[#D7BD91]"
                >
                  <Music className="h-2.5 w-2.5" />
                  <span>{musicVisualActive ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              <div
                className="relative aspect-[9/16] w-full overflow-hidden rounded-[2rem] transition-colors duration-500"
                style={{ backgroundColor: current.surfaceBg, color: current.textInk }}
              >
                {envelopeOpen ? (
                  <div className="flex h-full flex-col justify-between">
                    {/* Cabecera fotográfica protagonista */}
                    <div className="relative h-[48%] w-full overflow-hidden">
                      <EditorialPicture
                        src={current.coverSrc}
                        alt={current.honorees}
                        style={{ objectPosition: current.coverPos }}
                        className="h-full w-full object-cover transition-all duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 bg-[#080808]/65 px-2.5 py-1 text-[8.5px] font-semibold uppercase tracking-[0.2em] text-[#FAF7F2] backdrop-blur-sm">
                        <Sparkles className="h-2.5 w-2.5 text-[#D7BD91]" />
                        {current.title}
                      </span>
                      <div className="absolute inset-x-3.5 bottom-3 text-left text-[#FAF7F2]">
                        <p className="text-[8.5px] uppercase tracking-[0.24em] text-[#EDE2D2]/90">
                          {current.occasion}
                        </p>
                        <p className="mt-0.5 font-serif text-2xl font-medium leading-tight">
                          {current.honorees}
                        </p>
                      </div>
                    </div>

                    {/* Contenido vivo: cuenta regresiva, fecha/mapa y acceso a experiencias */}
                    <div
                      className="flex flex-1 flex-col justify-between p-3.5 text-center"
                      style={{ backgroundColor: current.cardBg }}
                    >
                      <div className="grid grid-cols-3 gap-1.5 border-b border-current/10 pb-2.5">
                        {[
                          { val: current.countdown.d, lbl: 'Días' },
                          { val: current.countdown.h, lbl: 'Horas' },
                          { val: current.countdown.m, lbl: 'Min' },
                        ].map((unit) => (
                          <div key={unit.lbl} className="py-0.5">
                            <span className="block font-serif text-lg font-semibold leading-none">
                              {unit.val}
                            </span>
                            <span className="text-[8px] uppercase tracking-[0.2em] opacity-65">
                              {unit.lbl}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1 text-[10.5px]">
                        <p className="font-medium">{current.dateLabel}</p>
                        <p className="inline-flex items-center justify-center gap-1 opacity-75">
                          <MapPin className="h-3 w-3 shrink-0" style={{ color: current.accent }} />
                          <span className="truncate">{current.venueLabel}</span>
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => navigateToCinematicScene('experiencias-recorrido')}
                          className="py-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] transition"
                          style={{
                            backgroundColor: current.accent,
                            color: '#080808',
                          }}
                        >
                          Confirmar
                        </button>
                        <Link
                          to={current.demoPath}
                          className="inline-flex items-center justify-center border border-current/25 py-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] transition hover:opacity-80"
                        >
                          Experiencias
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Estado de sobre digital sellado con lacre e iniciales */
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpen(true)}
                    className="flex h-full w-full flex-col items-center justify-center p-6 text-center transition"
                    style={{
                      background: `radial-gradient(circle at 50% 45%, ${current.cardBg}, ${current.surfaceBg})`,
                    }}
                  >
                    <div
                      className="flex h-20 w-20 items-center justify-center rounded-full border font-serif text-xl font-semibold shadow-xl transition-transform duration-300 hover:scale-105"
                      style={{
                        borderColor: current.accent,
                        backgroundColor: current.accent,
                        color: '#080808',
                      }}
                    >
                      {current.monogram}
                    </div>
                    <p className="mt-5 font-serif text-2xl font-medium">{current.honorees}</p>
                    <p className="mt-2 text-[9.5px] font-semibold uppercase tracking-[0.24em] opacity-70">
                      Toca el sello para abrir la invitación
                    </p>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
