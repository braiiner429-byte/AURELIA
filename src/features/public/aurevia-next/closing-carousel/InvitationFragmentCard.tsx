import { memo, type CSSProperties } from 'react';
import { Calendar, Camera, CheckCircle2, Heart, Sparkles, Trophy } from 'lucide-react';
import { AmbientSceneLayer } from '@/components/cinematic/AmbientSceneLayer';
import { EventCountdown } from '@/features/templates/components/EventCountdown';
import { EventMessage } from '@/features/templates/components/EventMessage';
import { EventSchedule } from '@/features/templates/components/EventSchedule';
import { TemplateOrnament } from '@/features/templates/components/TemplateOrnament';
import { resolveSealMonogram } from '@/features/templates/components/openings/SobreSignatureOverlay';
import { EditorialPicture } from '../EditorialPicture';
import type { InvitationFragmentItem } from './liveFragmentDeck';

interface InvitationFragmentCardProps {
  fragment: InvitationFragmentItem;
  photoIndex: number;
  isActive: boolean;
  reducedMotion: boolean;
}

/**
 * Renderiza un fragmento auténtico de una sección estratégica de una invitación real de Aurevia.
 * - Conserva sus variables cromáticas, tipografías, ornamentos y fotografías reales.
 * - Activa el motor ambiental de Codex (`AmbientSceneLayer`) únicamente en la tarjeta central activa
 *   para mantener alto rendimiento y bajo consumo gráfico.
 */
export const InvitationFragmentCard = memo(function InvitationFragmentCard({
  fragment,
  photoIndex,
  isActive,
  reducedMotion,
}: InvitationFragmentCardProps) {
  const { config, sectionKind } = fragment;
  const photo = fragment.photos[photoIndex] ?? fragment.photos[0];
  const secondaryPhoto = fragment.photos[(photoIndex + 1) % fragment.photos.length] ?? photo;

  const themeVars: CSSProperties = {
    ['--ev-primary' as string]: config.theme.primaryColor,
    ['--ev-secondary' as string]: config.theme.secondaryColor,
    ['--ev-accent' as string]: config.theme.accentColor,
    ['--ev-accent-ink' as string]: config.theme.accentColor,
    ['--ev-bg' as string]: config.theme.backgroundColor,
    ['--ev-surface' as string]: config.theme.surfaceColor,
    ['--ev-text' as string]: config.theme.textColor,
    ['--ev-font-heading' as string]: `"${config.theme.fontHeading}", Georgia, serif`,
    ['--ev-font-body' as string]: `"${config.theme.fontBody}", system-ui, sans-serif`,
    backgroundColor: config.theme.backgroundColor,
    color: config.theme.textColor,
    fontFamily: `"${config.theme.fontBody}", system-ui, sans-serif`,
  };

  return (
    <div
      style={themeVars}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden select-none"
    >
      {/* Motor ambiental compartido de Codex: activo SOLO en la tarjeta central */}
      {isActive && !reducedMotion && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          <AmbientSceneLayer config={config} />
        </div>
      )}

      {/* Encabezado discreto del fragmento (categoría + sección) */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-3 pt-3">
        <span
          className="rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.18em] backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(10, 9, 8, 0.72)',
            borderColor: 'rgba(215, 189, 145, 0.45)',
            color: '#DFC69C',
          }}
        >
          {fragment.categoryLabel}
        </span>
        <span
          className="truncate rounded-full border px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.14em] backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(10, 9, 8, 0.62)',
            borderColor: 'rgba(255, 255, 255, 0.16)',
            color: '#FAF7F2',
          }}
        >
          {fragment.sectionLabel}
        </span>
      </div>

      {/* CONTENIDO AUTÉNTICO DEL FRAGMENTO */}
      <div className="relative z-20 flex flex-1 flex-col justify-center overflow-hidden px-3.5 py-2">
        {/* 1. PORTADA EDITORIAL INCLINADA (MARBLE SIGNATURE) */}
        {sectionKind === 'marble_cover' && (
          <div className="flex flex-col items-center text-center">
            <p
              className="text-[9px] font-semibold uppercase tracking-[0.28em]"
              style={{ color: 'var(--ev-accent)' }}
            >
              {config.title}
            </p>
            <h3
              className="mt-1 text-2xl font-light italic leading-tight sm:text-[26px]"
              style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
            >
              {config.honorees}
            </h3>
            <div
              className={`mt-3 w-[74%] overflow-hidden rounded-2xl border-2 bg-white p-1.5 shadow-[0_18px_36px_rgba(33,28,24,0.22)] transition-transform duration-700 ${
                isActive && !reducedMotion ? '-rotate-2 scale-[1.02]' : '-rotate-2'
              }`}
              style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)' }}
            >
              <div className="aspect-[4/4.6] overflow-hidden rounded-xl">
                <EditorialPicture
                  src={photo.src}
                  alt={photo.alt}
                  loading="eager"
                  style={{ objectPosition: photo.pos }}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <p className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.22em] opacity-75">
              19 · Diciembre · Medellín
            </p>
          </div>
        )}

        {/* 2. APERTURA DE SOBRE SIGNATURE */}
        {sectionKind === 'envelope' && (
          <div className="flex flex-col items-center text-center">
            <div className="relative w-[86%] overflow-hidden rounded-2xl border border-[#D7BD91]/45 bg-gradient-to-b from-[#FAF5EB] to-[#EDE2CF] p-4 text-[#342D27] shadow-[0_22px_44px_rgba(0,0,0,0.5)]">
              {/* Solapa triangular superior del sobre */}
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-14 w-full border-b border-[#B99A65]/40"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                  background: 'linear-gradient(180deg, #F3E9D8 0%, #E5D4B7 100%)',
                }}
              />
              {/* Sello lacrado metálico (sin texto si el monograma no encaja con simetría) */}
              <div
                className={`mx-auto -mt-9 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-[#E6CA95] bg-gradient-to-br from-[#C9A462] to-[#8C6830] font-serif text-xs font-bold leading-none tracking-wider text-[#FAF7F2] shadow-lg transition-transform duration-700 ${
                  isActive && !reducedMotion ? 'scale-105' : 'scale-100'
                }`}
              >
                {resolveSealMonogram(config.monogram) ? (
                  <span className="whitespace-nowrap text-center">
                    {resolveSealMonogram(config.monogram)}
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="h-7 w-7 rounded-full border border-[#FAF7F2]/45"
                  />
                )}
              </div>
              <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.24em] text-[#876637]">
                Invitación exclusiva
              </p>
              <p
                className="mt-1 text-xl font-semibold leading-tight text-[#2A221C]"
                style={{ fontFamily: 'var(--ev-font-heading)' }}
              >
                {config.honorees}
              </p>
              <p className="mt-1.5 text-[10px] text-[#68574A]">
                Toca el sello para abrir tu invitación
              </p>
            </div>
          </div>
        )}

        {/* 3. HISTORIA Y MENSAJE EMOTIVO (EVENTMESSAGE REAL) */}
        {sectionKind === 'story' && (
          <div className="space-y-2.5">
            <div className="mx-auto h-24 w-24 overflow-hidden rounded-full border-2 shadow-md" style={{ borderColor: 'var(--ev-accent)' }}>
              <EditorialPicture
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                style={{ objectPosition: photo.pos }}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="-mx-2 scale-[0.94]">
              <EventMessage config={config} />
            </div>
          </div>
        )}

        {/* 4. CUENTA REGRESIVA REAL (EVENTCOUNTDOWN REAL) */}
        {sectionKind === 'countdown' && (
          <div className="space-y-3 text-center">
            <div>
              <p
                className="text-[9.5px] font-bold uppercase tracking-[0.26em]"
                style={{ color: 'var(--ev-accent)' }}
              >
                {config.title}
              </p>
              <h3
                className="mt-1 text-2xl font-semibold"
                style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
              >
                {config.honorees}
              </h3>
            </div>
            <div className="-mx-2 scale-[0.95]">
              <EventCountdown config={config} />
            </div>
            <p className="text-[10px] tracking-[0.18em] uppercase opacity-75">
              Cuenta regresiva en tiempo real
            </p>
          </div>
        )}

        {/* 5. PORTADA Y MONOGRAMA CEREMONIAL */}
        {sectionKind === 'monogram_cover' && (
          <div className="relative flex flex-col items-center text-center">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-full border font-serif text-xs font-bold tracking-widest"
              style={{ borderColor: 'var(--ev-accent)', color: 'var(--ev-accent)' }}
            >
              {config.monogram || 'V'}
            </div>
            <div
              className="mt-2.5 w-[72%] overflow-hidden rounded-t-full border-2 p-1 shadow-xl"
              style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 60%, transparent)' }}
            >
              <div className="aspect-[4/4.4] overflow-hidden rounded-t-full">
                <EditorialPicture
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  style={{ objectPosition: photo.pos }}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <h3
              className="mt-2.5 text-xl font-semibold leading-tight"
              style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
            >
              {config.honorees}
            </h3>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] opacity-75">
              {config.title}
            </p>
          </div>
        )}

        {/* 6. ITINERARIO REAL (EVENTSCHEDULE REAL) */}
        {sectionKind === 'schedule' && (
          <div className="-mx-2 max-h-[300px] overflow-hidden scale-[0.9]">
            <EventSchedule
              config={{
                ...config,
                schedule: config.schedule.slice(0, 3),
              }}
            />
          </div>
        )}

        {/* 7. GALERÍA INTERACTIVA COVERFLOW (MARBLE EMERALD) */}
        {sectionKind === 'marble_gallery' && (
          <div className="flex flex-col items-center text-center">
            <p
              className="text-[9px] font-bold uppercase tracking-[0.26em]"
              style={{ color: 'var(--ev-accent)' }}
            >
              Álbum editorial
            </p>
            <h3
              className="mt-0.5 text-xl font-light italic"
              style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
            >
              Nuestros momentos
            </h3>
            <div className="relative mt-3 flex h-44 w-full items-center justify-center">
              <div className="absolute left-2 w-[42%] -rotate-6 overflow-hidden rounded-xl border border-[#D9B778]/40 opacity-75 shadow-lg">
                <div className="aspect-[3/4]">
                  <EditorialPicture
                    src={secondaryPhoto.src}
                    alt={secondaryPhoto.alt}
                    loading="lazy"
                    style={{ objectPosition: secondaryPhoto.pos }}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <div
                className={`relative z-10 w-[56%] overflow-hidden rounded-xl border-2 shadow-2xl transition-transform duration-700 ${
                  isActive && !reducedMotion ? 'scale-[1.03]' : 'scale-100'
                }`}
                style={{ borderColor: 'var(--ev-accent)' }}
              >
                <div className="aspect-[3/4]">
                  <EditorialPicture
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                    style={{ objectPosition: photo.pos }}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
            <p className="mt-2 text-[10px] opacity-80">Desliza entre fotografías en 3D</p>
          </div>
        )}

        {/* 8. CONFIRMACIÓN DE ASISTENCIA SENCILLA */}
        {sectionKind === 'rsvp' && (
          <div
            className="rounded-2xl border p-4 text-center shadow-sm"
            style={{
              backgroundColor: 'var(--ev-surface)',
              borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
            }}
          >
            <p
              className="text-[9px] font-bold uppercase tracking-[0.24em]"
              style={{ color: 'var(--ev-accent)' }}
            >
              Confirmación sencilla
            </p>
            <h3
              className="mt-1 text-xl font-semibold"
              style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
            >
              ¿Nos acompañas?
            </h3>
            <TemplateOrnament templateId={config.templateId} />
            <div className="mt-3 space-y-2 text-left text-[11px]">
              <div className="rounded-xl border border-black/10 bg-black/[0.03] px-3 py-2 font-medium opacity-80">
                Camila Mendoza · 2 cupos
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span
                  className="inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[10px] font-bold text-[#FAF7F2]"
                  style={{ backgroundColor: 'var(--ev-primary)' }}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Sí, asistiré
                </span>
                <span className="inline-flex items-center justify-center rounded-xl border border-black/15 px-2.5 py-2 text-[10px] font-semibold opacity-70">
                  No podré
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 9. AUREVIA SOCIAL — HISTORIAS Y MARCO FOTOGRÁFICO */}
        {sectionKind === 'social' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full border text-[9px] font-bold"
                style={{ borderColor: 'var(--ev-accent)', color: 'var(--ev-primary)' }}
              >
                {config.monogram || 'XV'}
              </span>
              <div className="min-w-0 text-left">
                <p className="truncate text-[11px] font-bold" style={{ color: 'var(--ev-primary)' }}>
                  Aurevia Social · En vivo
                </p>
                <p className="text-[9.5px] opacity-70">QR en mesas · 3 marcos privados</p>
              </div>
            </div>
            <div
              className="overflow-hidden rounded-2xl border p-1.5 shadow-md"
              style={{
                backgroundColor: 'var(--ev-surface)',
                borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
              }}
            >
              <div className="aspect-[4/3.6] overflow-hidden rounded-xl">
                <EditorialPicture
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  style={{ objectPosition: photo.pos }}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="mt-2 flex items-center justify-between px-1 text-[10px]">
                <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--ev-primary)' }}>
                  <Camera className="h-3 w-3" style={{ color: 'var(--ev-accent)' }} />
                  Marco oficial
                </span>
                <span className="inline-flex items-center gap-1 font-semibold opacity-80">
                  <Heart className="h-3 w-3 fill-rose-400 text-rose-400" /> 42
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 10. AUREVIA PLAY — TRIVIA Y PODIO EN VIVO */}
        {sectionKind === 'play' && (
          <div
            className="rounded-2xl border p-4 text-left shadow-lg"
            style={{
              backgroundColor: 'var(--ev-surface)',
              borderColor: 'color-mix(in srgb, var(--ev-accent) 55%, transparent)',
            }}
          >
            <p
              className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.22em]"
              style={{ color: 'var(--ev-accent)' }}
            >
              <Trophy className="h-3 w-3" />
              Aurevia Play · En vivo
            </p>
            <h3
              className="mt-1.5 text-lg font-semibold leading-snug"
              style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
            >
              ¿Cuánto conoces al festejado?
            </h3>
            <div className="mt-3 space-y-1.5 text-[11px]">
              <div
                className="flex items-center justify-between rounded-lg px-2.5 py-1.5 font-bold text-[#12100E]"
                style={{ backgroundColor: 'var(--ev-accent)' }}
              >
                <span>Su destino favorito</span>
                <span>72%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 opacity-85">
                <span>Su canción infaltable</span>
                <span>28%</span>
              </div>
            </div>
            <p className="mt-2.5 text-[10px] opacity-75">
              1° Camila R. · 2° Mateo G. · 3° Sofía V.
            </p>
          </div>
        )}

        {/* 11. CALENDARIO EDITORIAL DE LA CELEBRACIÓN */}
        {sectionKind === 'calendar' && (
          <div
            className="rounded-2xl border p-3.5 text-center shadow-sm"
            style={{
              backgroundColor: 'var(--ev-surface)',
              borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
            }}
          >
            <p
              className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.22em]"
              style={{ color: 'var(--ev-accent)' }}
            >
              <Calendar className="h-3 w-3" />
              Reserva la fecha
            </p>
            <h3
              className="mt-0.5 text-lg font-semibold"
              style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
            >
              {config.honorees}
            </h3>
            <div className="mt-2 grid grid-cols-7 gap-1 text-[9.5px] font-semibold opacity-65">
              {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((d, i) => (
                <span key={`${d}-${i}`}>{d}</span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1 text-[10px]">
              {Array.from({ length: 21 }, (_, idx) => {
                const day = idx + 8;
                const highlight = day === 19;
                return (
                  <span
                    key={day}
                    className={`flex h-6 items-center justify-center rounded-full ${
                      highlight ? 'font-bold text-[#FAF7F2] shadow-sm' : 'opacity-75'
                    }`}
                    style={highlight ? { backgroundColor: 'var(--ev-accent)' } : undefined}
                  >
                    {day}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* 12. CIERRE EMOCIONAL Y BRINDIS */}
        {sectionKind === 'closing' && (
          <div className="flex flex-col items-center text-center">
            <div
              className="w-[82%] overflow-hidden rounded-2xl border p-1 shadow-md"
              style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 50%, transparent)' }}
            >
              <div className="aspect-[16/11] overflow-hidden rounded-xl">
                <EditorialPicture
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  style={{ objectPosition: photo.pos }}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <Sparkles className="mt-2.5 h-3.5 w-3.5" style={{ color: 'var(--ev-accent)' }} />
            <h3
              className="mt-1 text-xl font-semibold italic"
              style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
            >
              Te esperamos para celebrar
            </h3>
            <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed opacity-80">
              {config.customMessages.footerNote || 'Será un honor compartir este logro contigo.'}
            </p>
          </div>
        )}
      </div>

      {/* Pie discreto con nombre de colección */}
      <div className="relative z-20 flex items-center justify-between border-t border-black/10 px-3.5 py-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] opacity-80">
        <span className="truncate">{fragment.templateName}</span>
        <span style={{ color: 'var(--ev-accent)' }}>Aurevia</span>
      </div>
    </div>
  );
});
