import { Camera, CheckCircle2, Film, Heart, MapPin, MonitorPlay, Sparkles, Trophy } from 'lucide-react';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { EditorialPicture } from '../EditorialPicture';
import { getCategoryPlanExample } from './plansCatalogData';
import type { PortalPlanCode } from '../useCommercialExperienceJourney';

interface PlanProductStageProps {
  category: CelebrationCategoryId;
  planCode: PortalPlanCode;
  primarySrc: string;
  primaryPos: string;
  secondarySrc: string;
  categoryLabel: string;
  priority?: boolean;
}

/**
 * Escena visual demostrativa del producto para cada plan:
 * - Invita: Celular con invitación digital personalizada, ubicación y confirmación.
 * - Recuerda: Aurevia Social con historias, fotografías compartidas y dedicatorias.
 * - Celebra: Aurevia Play interactivo con trivia/dilema y podio en vivo.
 */
export function PlanProductStage({
  category,
  planCode,
  primarySrc,
  primaryPos,
  secondarySrc,
  categoryLabel,
  priority = false,
}: PlanProductStageProps) {
  const example = getCategoryPlanExample(category);

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#141210] sm:aspect-[16/10] sm:max-h-[54vh]">
      {/* Fotografía de la categoría seleccionada como atmósfera de escena */}
      <EditorialPicture
        src={primarySrc}
        alt={`Ejemplo visual de ${planCode} para ${categoryLabel}: ${example.eventTitle}`}
        loading={priority ? 'eager' : 'lazy'}
        priority={priority}
        style={{ objectPosition: primaryPos }}
        className="h-full w-full object-cover"
      />

      {/* Viñeta editorial para garantizar contraste nítido de la interfaz demostrativa */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080808]/92 via-[#080808]/55 to-[#080808]/35"
      />

      {/* Etiqueta discreta superior indicando el tipo de producto real */}
      <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2 sm:left-5 sm:right-5 sm:top-5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFC69C]/45 bg-[#080808]/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#DFC69C] backdrop-blur-md">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          <span>
            {planCode === 'essential'
              ? `Ejemplo Invita · ${categoryLabel}`
              : planCode === 'memories'
                ? `Ejemplo Aurevia Social · ${categoryLabel}`
                : planCode === 'experience'
                  ? `Ejemplo Social, Play & Live · ${categoryLabel}`
                  : `Exclusivo Impresiona · Aurevia Film · ${categoryLabel}`}
          </span>
        </span>
      </div>

      {/* ESCENA 01 — INVITA: INVITACIÓN DIGITAL + UBICACIÓN + CONFIRMACIÓN */}
      {planCode === 'essential' && (
        <div className="absolute inset-0 flex items-end justify-center p-3 sm:items-center sm:justify-between sm:p-8">
          {/* Celular mostrando la invitación digital de la categoría */}
          <div
            className="w-full max-w-[300px] rounded-[24px] border border-[#DFC69C]/75 p-3.5 text-[#211C18] shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop-blur-md sm:w-[280px] sm:p-4"
            style={{ backgroundColor: 'rgba(255, 253, 250, 0.96)' }}
          >
            <div className="flex items-center justify-between border-b border-[#D9C8B3]/80 pb-2">
              <span className="font-serif text-xs font-semibold tracking-[0.22em] text-[#6B4E23]">
                {example.monogram}
              </span>
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#57483D]">
                Invitación digital
              </span>
            </div>

            <p className="mt-2.5 font-serif text-lg font-medium leading-tight text-[#211C18] sm:text-xl">
              {example.eventTitle}
            </p>
            <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#57483D]">
              <MapPin className="h-3 w-3 shrink-0 text-[#6B4E23]" aria-hidden="true" />
              <span>{example.eventMeta}</span>
            </p>

            <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#D9C8B3] bg-[#FAF7F2] px-2.5 py-2 text-[11px] leading-snug">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6B4E23]" aria-hidden="true" />
              <span className="font-medium text-[#342D27]">{example.rsvpGuestNote}</span>
            </div>
          </div>

          {/* Tarjeta flotante derecha (desktop/tablet) de confirmación en tiempo real */}
          <div className="hidden max-w-[260px] rounded-2xl border border-[#EDE2D2]/25 bg-[#080808]/80 p-4 text-left text-[#FAF7F2] backdrop-blur-md sm:block">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#DFC69C]">
              Portal del anfitrión
            </p>
            <p className="mt-1 font-serif text-base font-light">
              Confirmaciones organizadas al instante desde cada celular.
            </p>
          </div>
        </div>
      )}

      {/* ESCENA 02 — RECUERDA: AUREVIA SOCIAL, HISTORIAS Y ÁLBUM DE RECUERDOS */}
      {planCode === 'memories' && (
        <div className="absolute inset-0 flex items-end justify-between gap-4 p-3 sm:p-7">
          {/* Feed / Historia compartida */}
          <div className="w-full max-w-[320px] rounded-2xl border border-[#DFC69C]/45 bg-[#141210]/88 p-3.5 text-[#FAF7F2] shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-md sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DFC69C] bg-[#211C18] text-[9px] font-bold text-[#DFC69C]">
                  {example.monogram.slice(0, 3)}
                </span>
                <div className="text-left">
                  <p className="text-[11px] font-semibold leading-tight text-[#FAF7F2]">
                    {example.socialGuest}
                  </p>
                  <p className="text-[9.5px] text-[#EDE2D2]/70">{example.socialCountLabel}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DFC69C]/15 px-2 py-0.5 text-[10px] font-semibold text-[#DFC69C]">
                <Heart className="h-3 w-3 fill-rose-400 text-rose-400" aria-hidden="true" />
                38
              </span>
            </div>

            <p className="mt-2.5 font-serif text-sm italic leading-snug text-[#FAF7F2] sm:text-base">
              {example.socialCaption}
            </p>
          </div>

          {/* Miniaturas laterales del álbum privado (visible en >= sm) */}
          <div className="hidden items-center gap-2.5 sm:flex">
            <div className="w-28 overflow-hidden rounded-xl border border-[#DFC69C]/50 bg-[#141210] p-1 shadow-xl">
              <div className="aspect-[3/4] overflow-hidden rounded-lg">
                <EditorialPicture
                  src={secondarySrc}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="mt-1 flex items-center justify-center gap-1 text-[9px] font-medium text-[#DFC69C]">
                <Camera className="h-2.5 w-2.5" aria-hidden="true" />
                <span>Marco oficial</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ESCENA 03 — CELEBRA: AUREVIA PLAY + LIVE + AUREVIA FILM */}
      {planCode === 'experience' && (
        <div className="absolute inset-0 flex items-end justify-between gap-4 p-3 sm:p-7">
          {/* Pregunta interactiva de Aurevia Play adaptada a la categoría */}
          <div className="w-full max-w-[340px] rounded-2xl border border-[#DFC69C]/50 bg-[#141210]/92 p-3.5 text-left text-[#FAF7F2] shadow-[0_24px_60px_rgba(0,0,0,0.72)] backdrop-blur-md sm:p-4">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#DFC69C]">
              Aurevia Play · En vivo
            </p>
            <p className="mt-1 font-serif text-sm font-medium leading-snug text-[#FAF7F2] sm:text-base">
              {example.playPrompt}
            </p>
            <div className="mt-2.5 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between rounded-lg bg-[#DFC69C] px-2.5 py-1.5 font-semibold text-[#080808]">
                <span className="truncate">{example.playOptionA}</span>
                <span>68%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#EDE2D2]/20 bg-white/5 px-2.5 py-1.5 text-[#EDE2D2]">
                <span className="truncate">{example.playOptionB}</span>
                <span>32%</span>
              </div>
            </div>
            <p className="mt-2.5 inline-flex items-center gap-1.5 border-t border-[#EDE2D2]/15 pt-2 text-[10px] font-medium text-[#DFC69C]">
              <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Incluye Aurevia Film: video recordatorio postevento</span>
            </p>
          </div>

          {/* Podio en tiempo real + Aurevia Live + Aurevia Film (visible en >= sm) */}
          <div
            style={{ backgroundColor: 'rgba(12, 10, 9, 0.94)' }}
            className="hidden w-[248px] rounded-2xl border border-[#DFC69C]/70 p-3.5 text-left text-[#FAF7F2] shadow-[0_24px_60px_rgba(0,0,0,0.78)] backdrop-blur-md sm:block"
          >
            <p className="inline-flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#DFC69C]">
              <Trophy className="h-3 w-3" aria-hidden="true" />
              <span>Ranking · Salón</span>
            </p>
            <div className="mt-2 space-y-1 text-xs">
              <p className="flex justify-between font-semibold text-[#DFC69C]">
                <span>1° Camila R.</span>
                <span>1.850 pts</span>
              </p>
              <p className="flex justify-between text-[#EDE2D2]/85">
                <span>2° Mateo G.</span>
                <span>1.620 pts</span>
              </p>
              <p className="flex justify-between text-[#EDE2D2]/70">
                <span>3° Sofía V.</span>
                <span>1.490 pts</span>
              </p>
            </div>
            <p className="mt-2 inline-flex items-center gap-1 border-t border-[#EDE2D2]/15 pt-1.5 text-[9.5px] text-[#EDE2D2]/80">
              <MonitorPlay className="h-3 w-3 text-[#DFC69C]" aria-hidden="true" />
              <span>Aurevia Live + Video Aurevia Film</span>
            </p>
          </div>
        </div>
      )}
      {/* ESCENA 04 — IMPRESIONA: AUREVIA FILM (VIDEO RECORDATORIO POSTEVENTO) + SOCIAL/PLAY/LIVE */}
      {planCode === 'signature' && (
        <div className="absolute inset-0 flex items-end justify-between gap-4 p-3 sm:p-7">
          <div className="w-full max-w-[360px] rounded-2xl border border-[#DFC69C]/65 bg-[#141210]/92 p-3.5 text-left text-[#FAF7F2] shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-md sm:p-4">
            <p className="inline-flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#DFC69C]">
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Aurevia Film · Video recordatorio</span>
            </p>
            <p className="mt-1.5 font-serif text-base font-medium leading-snug text-[#FAF7F2] sm:text-lg">
              {example.eventTitle}: tus fotografías y momentos especiales editados en una película personalizada.
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-[#EDE2D2]/85">
              Elaboración y entrega posterior al evento, listo para guardar y compartir con tus invitados.
            </p>
          </div>

          <div
            style={{ backgroundColor: 'rgba(12, 10, 9, 0.94)' }}
            className="hidden w-[238px] rounded-2xl border border-[#DFC69C]/70 p-3.5 text-left text-[#FAF7F2] shadow-[0_24px_60px_rgba(0,0,0,0.78)] backdrop-blur-md sm:block"
          >
            <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#DFC69C]">
              Experiencia total incluida
            </p>
            <ul className="mt-2 space-y-1 text-xs text-[#EDE2D2]/90">
              <li>✓ Aurevia Social · 8 marcos · 8 GB</li>
              <li>✓ Aurevia Play · 4 juegos en vivo</li>
              <li>✓ Aurevia Live · Pantalla gigante</li>
              <li className="font-semibold text-[#DFC69C]">✓ Aurevia Film · Video postevento</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
