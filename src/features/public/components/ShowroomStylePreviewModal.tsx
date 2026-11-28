import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Monitor,
  Play,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import { XvGlamInvitationView } from '@/features/templates/components/XvGlamInvitationView';
import {
  CELEBRATION_CATEGORY_LABELS,
  type ShowroomStyleEntry,
} from '@/features/demo/experiencesCatalog';

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58;
}

/**
 * Miniatura vertical (9:16) que representa fielmente la composición real
 * de la invitación de Aurevia Studio (paleta, marco, retrato, monograma,
 * tipografía y botón de confirmación) en lugar de una fotografía suelta.
 */
export function InvitationMiniatureCard({
  styleItem,
  isSelected,
  onExplore,
}: {
  styleItem: ShowroomStyleEntry;
  isSelected: boolean;
  onExplore: (item: ShowroomStyleEntry) => void;
}) {
  const previewCfg = useMemo(() => styleItem.buildPreviewConfig(), [styleItem]);
  const { theme } = previewCfg;
  const lightBg = isLightHex(theme.backgroundColor);
  const ctaText = isLightHex(theme.primaryColor) ? '#101412' : '#FAF8F3';

  return (
    <article
      className={`group flex flex-col justify-between rounded-[1.75rem] border bg-white p-3.5 transition-all duration-300 hover:-translate-y-1 sm:p-4 ${
        isSelected
          ? 'border-[#193B32] ring-2 ring-[#B99A61]/55 shadow-luxury'
          : 'border-[#EDE5D8] hover:border-[#B99A61]/70 shadow-sm'
      }`}
    >
      {/* Lienzo vertical fiel a la invitación móvil */}
      <button
        type="button"
        onClick={() => onExplore(styleItem)}
        aria-label={`Explorar estilo ${styleItem.name}`}
        className="relative aspect-[9/15] w-full overflow-hidden rounded-[1.35rem] text-center transition-transform focus:outline-none"
        style={{
          backgroundColor: theme.backgroundColor,
          color: theme.textColor,
          border: `1px solid ${lightBg ? 'rgba(25,59,50,0.12)' : 'rgba(255,255,255,0.14)'}`,
        }}
      >
        {/* Filete interior editorial de la invitación */}
        <div
          className="pointer-events-none absolute inset-2.5 rounded-[1rem]"
          style={{ border: `1px solid ${theme.accentColor}55` }}
        />

        {/* Luz ambiental suave del tema */}
        <div
          className="pointer-events-none absolute -top-10 left-1/2 h-32 w-40 -translate-x-1/2 rounded-full blur-2xl"
          style={{ backgroundColor: `${theme.accentColor}2E` }}
        />

        <div className="relative z-10 flex h-full flex-col items-center justify-between px-4 py-5">
          {/* Sello superior / monograma */}
          <div className="flex flex-col items-center">
            <span
              className="inline-flex h-8 min-w-[2rem] items-center justify-center rounded-full px-2 text-[10px] font-semibold tracking-[0.14em]"
              style={{
                border: `1px solid ${theme.accentColor}88`,
                color: theme.accentColor,
                fontFamily: `"${theme.fontHeading}", Georgia, serif`,
              }}
            >
              {styleItem.sampleMonogram}
            </span>
            <span
              className="mt-2 text-[8px] font-bold uppercase tracking-[0.24em] opacity-75"
              style={{ color: theme.accentColor }}
            >
              {styleItem.sampleOccasionLine}
            </span>
          </div>

          {/* Retrato enmarcado como en la invitación real */}
          <div
            className="relative my-1.5 w-[78%] flex-1 max-h-[44%] overflow-hidden rounded-t-full rounded-b-2xl shadow-md"
            style={{ border: `1.5px solid ${theme.accentColor}66` }}
          >
            <img
              src={styleItem.portraitUrl}
              alt={`Vista en miniatura del estilo ${styleItem.name}`}
              loading="lazy"
              className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
          </div>

          {/* Nombres, fecha/lugar y botón RSVP reales del tema */}
          <div className="w-full space-y-1.5">
            <p
              className="line-clamp-2 text-lg font-semibold leading-tight sm:text-xl"
              style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
            >
              {styleItem.sampleHonorees}
            </p>
            <div
              className="mx-auto h-px w-10"
              style={{ backgroundColor: `${theme.accentColor}80` }}
            />
            <p className="truncate text-[9px] font-medium tracking-wide opacity-75">
              {styleItem.sampleDateVenue}
            </p>
            <div className="pt-1">
              <span
                className="inline-block rounded-full px-3.5 py-1 text-[8px] font-bold uppercase tracking-[0.18em]"
                style={{
                  backgroundColor: theme.primaryColor,
                  color: ctaText,
                }}
              >
                Confirmar asistencia
              </span>
            </div>
          </div>
        </div>

        {/* Velo sutil en hover en escritorio */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/25 group-hover:opacity-100">
          <span className="rounded-full bg-[#FAF8F3]/95 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#193B32] shadow-lg">
            Vista previa real
          </span>
        </div>
      </button>

      {/* Pie editorial limpio: Nombre + 2 atributos + acciones (sin precios ni IDs técnicos) */}
      <div className="mt-4 flex flex-1 flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif text-2xl font-semibold text-[#193B32]">
              {styleItem.name}
            </h3>
            <div className="flex items-center gap-1" aria-label="Identidad cromática">
              {styleItem.paletteSwatches.slice(0, 3).map((sw) => (
                <span
                  key={sw.label}
                  className="h-3 w-3 rounded-full border border-black/15"
                  style={{ backgroundColor: sw.color }}
                  title={sw.label}
                />
              ))}
            </div>
          </div>

          <p className="mt-0.5 text-xs font-medium tracking-wide text-[#826735]">
            {styleItem.attributes[0]} · {styleItem.attributes[1]}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onExplore(styleItem)}
            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#235044]"
          >
            <span>Explorar estilo</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {styleItem.demoPath && (
            <Link
              to={styleItem.demoPath}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#193B32]/25 px-3.5 py-2 text-xs font-semibold text-[#193B32] transition hover:border-[#B99A61] hover:bg-[#FAF8F3]"
            >
              Demostración
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Vista Previa Profesional de Estilo (Pantalla completa en móvil · Salón amplio en escritorio).
 * Renderiza la invitación real completa con UniversalInvitationRenderer / XvGlamInvitationView.
 */
export function ShowroomStylePreviewModal({
  styleItem,
  returnCategoryLabel,
  onClose,
  onSelectStyle,
}: {
  styleItem: ShowroomStyleEntry | null;
  returnCategoryLabel: string;
  onClose: () => void;
  onSelectStyle: (item: ShowroomStyleEntry) => void;
}) {
  const [viewportMode, setViewportMode] = useState<'mobile' | 'desktop'>('mobile');
  const [forceShowIntro, setForceShowIntro] = useState(false);

  useEffect(() => {
    if (!styleItem) return;
    setForceShowIntro(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [styleItem, onClose]);

  const config = useMemo(() => {
    if (!styleItem) return null;
    const base = styleItem.buildPreviewConfig();
    if (forceShowIntro) return base;
    // En la vitrina comercial evitamos el cintillo interno de borrador de Studio y ocultamos la cortina inicial hasta pulsar "Ver apertura"
    return {
      ...base,
      motion: base.motion
        ? { ...base.motion, introType: 'none' as const }
        : undefined,
    };
  }, [styleItem, forceShowIntro]);

  if (!styleItem || !config) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa del estilo ${styleItem.name}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#FAF8F3] lg:bg-black/70 lg:p-6 lg:backdrop-blur-sm"
    >
      <div className="mx-auto flex h-full w-full max-w-7xl flex-col overflow-hidden bg-[#FAF8F3] lg:rounded-[2rem] lg:border lg:border-[#EDE5D8] lg:shadow-2xl">
        {/* Barra superior clara que conserva la categoría al regresar */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#EDE5D8] bg-white px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#EDE5D8] bg-[#FAF8F3] px-3.5 py-1.5 text-xs font-semibold text-[#193B32] transition hover:border-[#B99A61]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver a {returnCategoryLabel}</span>
          </button>

          <div className="flex items-center gap-2">
            {styleItem.id !== 'xv_glam' && (
              <button
                type="button"
                onClick={() => setForceShowIntro(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#B99A61]/50 bg-[#FAF8F3] px-3.5 py-1.5 text-xs font-semibold text-[#193B32] transition hover:bg-[#EDE5D8]/60"
              >
                <Play className="h-3.5 w-3.5 text-[#826735]" />
                <span>Ver apertura</span>
              </button>
            )}

            <div className="hidden rounded-full bg-[#EDE5D8]/70 p-0.5 md:flex">
              <button
                type="button"
                onClick={() => setViewportMode('mobile')}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  viewportMode === 'mobile' ? 'bg-[#193B32] text-white' : 'text-[#585E58]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Móvil
              </button>
              <button
                type="button"
                onClick={() => setViewportMode('desktop')}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  viewportMode === 'desktop' ? 'bg-[#193B32] text-white' : 'text-[#585E58]'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                Amplia
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar vista previa"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#EDE5D8] text-[#585E58] hover:text-[#193B32] lg:inline-flex"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Cuerpo: Invitación real completa + ficha curatorial */}
        <div className="grid flex-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* Visor de la invitación real */}
          <div className="bg-[#F2EFE8] p-3 sm:p-6 lg:col-span-8 lg:overflow-y-auto">
            <div
              className={`mx-auto overflow-hidden rounded-[1.75rem] border border-black/10 bg-white shadow-xl transition-all ${
                viewportMode === 'mobile' ? 'max-w-[410px]' : 'w-full'
              }`}
            >
              {styleItem.id === 'xv_glam' ? (
                <XvGlamInvitationView config={config} signedUrls={{}} />
              ) : (
                <UniversalInvitationRenderer
                  key={`${styleItem.id}-${forceShowIntro ? 'intro' : 'body'}`}
                  config={config}
                  signedUrls={{}}
                  viewportMode={viewportMode}
                  isDraftPreview={false}
                  forceShowIntro={forceShowIntro}
                  onIntroDismissed={() => setForceShowIntro(false)}
                  photoLiveAllowed
                />
              )}
            </div>
          </div>

          {/* Ficha editorial del estilo */}
          <aside className="flex flex-col justify-between border-t border-[#EDE5D8] bg-white p-6 sm:p-8 lg:col-span-4 lg:overflow-y-auto lg:border-l lg:border-t-0">
            <div className="space-y-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#826735]">
                  {CELEBRATION_CATEGORY_LABELS[styleItem.category]} · {styleItem.attributes[0]} ·{' '}
                  {styleItem.attributes[1]}
                </p>
                <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#193B32] sm:text-4xl">
                  {styleItem.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#585E58]">
                  {styleItem.summary}
                </p>
              </div>

              {/* Identidad cromática */}
              <div className="rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#826735]">
                  Identidad Cromática
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#202320]">
                  {styleItem.chromaticDescription}
                </p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {styleItem.paletteSwatches.map((sw) => (
                    <div key={sw.label} className="text-center">
                      <span
                        className="mx-auto block h-8 w-8 rounded-full border border-black/15 shadow-inner"
                        style={{ backgroundColor: sw.color }}
                      />
                      <span className="mt-1 block text-[10px] font-medium text-[#585E58]">
                        {sw.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Características visuales */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#826735]">
                  Características Visuales
                </p>
                <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#202320]">
                  {styleItem.visualCharacteristics.map((trait) => (
                    <li key={trait} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B99A61]" />
                      <span>{trait}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Nota cuando no hay demostración separada para evitar botones muertos */}
              {!styleItem.demoPath && (
                <div className="rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] px-4 py-3 text-xs leading-relaxed text-[#585E58]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#193B32]">
                    <Sparkles className="h-3.5 w-3.5 text-[#B99A61]" />
                    Invitación completa activa aquí
                  </span>
                  <p className="mt-1">
                    Desplázate dentro del visor para recorrer todas sus secciones reales. Este estilo no tiene un evento de demostración independiente, pero puede personalizarse con cualquiera de los planes Aurevia.
                  </p>
                </div>
              )}
            </div>

            {/* Acciones principales */}
            <div className="mt-8 space-y-2.5 pt-4 border-t border-[#EDE5D8]">
              <button
                type="button"
                onClick={() => onSelectStyle(styleItem)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#193B32] px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#FAF8F3] transition hover:bg-[#235044]"
              >
                <span>Quiero este estilo</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {styleItem.demoPath && (
                <Link
                  to={styleItem.demoPath}
                  onClick={() => {
                    // Restaurar scroll normal del body antes de navegar a la ruta de demo
                    document.body.style.overflow = '';
                  }}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#B99A61] bg-[#FAF8F3] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#193B32] transition hover:bg-[#EDE5D8]"
                >
                  <span>Ver demostración interactiva</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#826735]" />
                </Link>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
