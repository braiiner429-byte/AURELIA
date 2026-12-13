import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight, Eye, MailOpen, Sparkles } from 'lucide-react';
import {
  STUDIO_SHOWROOM_STYLES,
  type ShowroomStyleEntry,
} from '@/features/demo/experiencesCatalog';
import { EditorialPicture } from './EditorialPicture';

gsap.registerPlugin(ScrollTrigger);

interface Scene03LivingInvitationsProps {
  reducedMotion: boolean;
  onPreviewStyle: (style: ShowroomStyleEntry) => void;
}

const FEATURED_STYLE_IDS = [
  'romantic_ivory',
  'xv_glam',
  'golden_birthday',
  'sweet_blossom',
  'golden_achievement',
  'modern_summit',
] as const;

/**
 * ESCENA 03 — INVITACIONES QUE COBRAN VIDA
 * Dispositivos móviles en perspectiva tridimensional sobre retícula arquitectónica de 4 líneas,
 * apertura interactiva de sobre sellado, cambio de plantilla en vivo y vista previa real embebida.
 */
export function Scene03LivingInvitations({
  reducedMotion,
  onPreviewStyle,
}: Scene03LivingInvitationsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const curatedStyles = STUDIO_SHOWROOM_STYLES.filter((s) =>
    (FEATURED_STYLE_IDS as readonly string[]).includes(s.id),
  );
  const stylesList = curatedStyles.length > 0 ? curatedStyles : STUDIO_SHOWROOM_STYLES.slice(0, 6);

  const [selectedStyleId, setSelectedStyleId] = useState<string>(stylesList[0]?.id ?? 'romantic_ivory');
  const [envelopeOpen, setEnvelopeOpen] = useState<boolean>(true);

  const activeStyle =
    stylesList.find((s) => s.id === selectedStyleId) ?? stylesList[0];

  const activeTheme = useMemo(
    () => activeStyle?.buildPreviewConfig().theme,
    [activeStyle],
  );

  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current || !stageRef.current) return;

      gsap.fromTo(
        stageRef.current,
        { y: 48, opacity: 0.55 },
        {
          y: 0,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            end: 'top 25%',
            scrub: 1,
          },
        },
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  if (!activeStyle || !activeTheme) return null;

  return (
    <section
      ref={sectionRef}
      id="invitaciones"
      className="relative overflow-hidden bg-[#0E0B09] px-5 py-24 text-[#FAF6EE] sm:px-9 sm:py-32"
    >
      {/* Retícula arquitectónica de 4 líneas verticales (1px sutil) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 grid w-full max-w-[1440px] -translate-x-1/2 grid-cols-4 px-5 sm:px-9"
      >
        <div className="border-l border-[#E8DCC8]/[0.07]" />
        <div className="border-l border-[#E8DCC8]/[0.07]" />
        <div className="border-l border-[#E8DCC8]/[0.07]" />
        <div className="border-x border-[#E8DCC8]/[0.07]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1440px]">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Narrativa y selector de diseños originales */}
          <div className="lg:col-span-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#C6A56B]">
              Escena 03 · Invitaciones que Cobran Vida
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold uppercase leading-[0.98] text-[#FAF6EE] sm:text-5xl">
              Diseño de autor que se abre en la palma de la mano.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#E8DCC8]/85 sm:text-base">
              Olvida las imágenes estáticas o archivos PDF. Cada invitación Aurevia tiene sobre
              interactivo, música opcional, cuenta regresiva, mapas inteligentes y confirmación
              instantánea sin instalar aplicaciones.
            </p>

            {/* Cambio en vivo entre plantillas originales */}
            <div className="mt-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C6A56B]/90">
                Cambia la colección en tiempo real ({STUDIO_SHOWROOM_STYLES.length} estilos de estudio)
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {stylesList.map((style) => {
                  const isSelected = style.id === activeStyle.id;
                  const swatch = style.paletteSwatches[style.paletteSwatches.length - 1]?.color ?? '#C6A56B';
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setSelectedStyleId(style.id)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                        isSelected
                          ? 'border-[#C6A56B] bg-[#C6A56B] text-[#0B0907]'
                          : 'border-[#E8DCC8]/20 bg-[#17120E] text-[#E8DCC8]/85 hover:border-[#C6A56B]/60'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/40"
                        style={{ backgroundColor: swatch }}
                      />
                      <span>{style.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Acciones interactivas reales */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setEnvelopeOpen((v) => !v)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#C6A56B]/60 bg-[#1A1410] px-5 text-xs font-bold uppercase tracking-[0.16em] text-[#C6A56B] transition hover:bg-[#C6A56B] hover:text-[#0B0907]"
              >
                <MailOpen className="h-3.5 w-3.5" />
                <span>{envelopeOpen ? 'Ver sobre sellado' : 'Abrir sello de invitación'}</span>
              </button>

              <button
                type="button"
                onClick={() => onPreviewStyle(activeStyle)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#FAF6EE] px-6 text-xs font-bold uppercase tracking-[0.16em] text-[#0B0907] transition hover:bg-[#DFC08A]"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Interactuar con plantilla en vivo</span>
              </button>

              <Link
                to={activeStyle.demoPath ?? '/demo/invita'}
                className="inline-flex min-h-[46px] items-center gap-1.5 px-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#E8DCC8]/80 underline underline-offset-4 hover:text-[#C6A56B]"
              >
                <span>Abrir demo real</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Escenario 3D de dispositivos móviles */}
          <div
            ref={stageRef}
            className="relative mx-auto flex w-full max-w-[520px] items-center justify-center py-6 lg:col-span-6 [perspective:1300px]"
          >
            {/* Dispositivo lateral izquierdo en profundidad */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 hidden h-[360px] w-[195px] overflow-hidden rounded-[2rem] border border-[#E8DCC8]/20 bg-[#17120E] p-2 opacity-65 shadow-2xl sm:block"
              style={{ transform: 'translateZ(-80px) translateX(-18px) rotateY(18deg)' }}
            >
              <EditorialPicture
                src="/images/editorial/wedding-moment-1.jpg"
                alt=""
                className="h-full w-full rounded-[1.55rem] object-cover"
              />
            </div>

            {/* Dispositivo lateral derecho en profundidad */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 hidden h-[360px] w-[195px] overflow-hidden rounded-[2rem] border border-[#E8DCC8]/20 bg-[#17120E] p-2 opacity-65 shadow-2xl sm:block"
              style={{ transform: 'translateZ(-80px) translateX(18px) rotateY(-18deg)' }}
            >
              <EditorialPicture
                src="/images/demo/xv-glam-portrait.jpg"
                alt=""
                className="h-full w-full rounded-[1.55rem] object-cover"
              />
            </div>

            {/* Teléfono protagonista central con sobre interactivo */}
            <div
              className="relative z-20 w-[285px] rounded-[2.6rem] border-2 border-[#C6A56B]/55 bg-[#16120E] p-3 shadow-[0_38px_90px_-24px_rgba(0,0,0,0.85)] transition-transform duration-500 sm:w-[310px]"
              style={{
                transform: reducedMotion ? undefined : 'rotateY(-6deg) rotateX(4deg)',
              }}
            >
              {/* Isla superior sutil */}
              <div className="mx-auto mb-2 h-1.5 w-16 rounded-full bg-[#E8DCC8]/20" />

              <div
                className="relative aspect-[9/16] w-full overflow-hidden rounded-[2rem]"
                style={{ backgroundColor: activeTheme.backgroundColor }}
              >
                {envelopeOpen ? (
                  <div className="relative flex h-full flex-col justify-between">
                    <div className="relative h-[62%] w-full overflow-hidden">
                      <EditorialPicture
                        src={activeStyle.portraitUrl}
                        alt={activeStyle.sampleHonorees}
                        style={{ objectPosition: activeStyle.portraitPosition ?? 'center' }}
                        className="h-full w-full object-cover transition-all duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#FAF6EE] backdrop-blur-md">
                        <Sparkles className="h-2.5 w-2.5 text-[#C6A56B]" />
                        {activeStyle.name}
                      </span>
                    </div>

                    <div
                      className="flex flex-1 flex-col justify-between p-4 text-center"
                      style={{
                        backgroundColor: activeTheme.surfaceColor,
                        color: activeTheme.textColor,
                      }}
                    >
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-[0.24em] opacity-70">
                          {activeStyle.sampleOccasionLine}
                        </p>
                        <p className="mt-1 font-serif text-xl font-semibold leading-tight">
                          {activeStyle.sampleHonorees}
                        </p>
                        <p className="mt-1 text-[11px] opacity-80">{activeStyle.sampleDateVenue}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onPreviewStyle(activeStyle)}
                        className="w-full rounded-full py-2 text-[10px] font-bold uppercase tracking-[0.18em] transition hover:opacity-90"
                        style={{
                          backgroundColor: activeTheme.accentColor,
                          color: '#FFFDFA',
                        }}
                      >
                        Abrir invitación real
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Estado sobre digital cerrado con sello de lacre */
                  <button
                    type="button"
                    onClick={() => setEnvelopeOpen(true)}
                    className="flex h-full w-full flex-col items-center justify-center p-6 text-center transition"
                    style={{
                      background: `radial-gradient(circle at 50% 45%, ${activeTheme.surfaceColor}, ${activeTheme.backgroundColor})`,
                      color: activeTheme.textColor,
                    }}
                  >
                    <div
                      className="flex h-20 w-20 items-center justify-center rounded-full border-2 font-serif text-lg font-bold shadow-lg transition-transform duration-300 hover:scale-105"
                      style={{
                        borderColor: activeTheme.accentColor,
                        backgroundColor: activeTheme.accentColor,
                        color: '#FFFDFA',
                      }}
                    >
                      {activeStyle.sampleMonogram}
                    </div>
                    <p className="mt-5 font-serif text-xl font-semibold">
                      {activeStyle.sampleHonorees}
                    </p>
                    <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.24em] opacity-75">
                      Toca el sello para abrir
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
}
