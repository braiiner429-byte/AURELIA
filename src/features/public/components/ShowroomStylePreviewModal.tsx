import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Monitor,
  Play,
  Smartphone,
  X,
} from 'lucide-react';
import { createDefaultSocialConfig } from '@/features/social/types';
import { DemoRsvpHost } from '@/features/demo/components/DemoRsvpHost';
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
 * Portada uniforme 4:5 fiel a la invitación real de Aurevia Studio.
 * Muestra exclusivamente: Imagen 4:5 + nombre del estilo + descripción breve + botón "Ver demostración".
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

  // Determinar composición editorial 4:5 según identidad real del estilo
  const variant =
    styleItem.coverVariant ??
    (!lightBg
      ? 'full_bleed'
      : styleItem.category === 'wedding' || styleItem.category === 'baby_shower'
        ? 'editorial_arch'
        : 'editorial_frame');

  const imgPosition = styleItem.portraitPosition ?? 'center 24%';

  return (
    <article className="group flex flex-col">
      {/* Portada vertical uniforme 4:5 */}
      <button
        type="button"
        onClick={() => onExplore(styleItem)}
        aria-label={`Ver demostración del estilo ${styleItem.name}`}
        className={`relative aspect-[4/5] w-full overflow-hidden rounded-[1.5rem] text-center transition-all duration-500 focus:outline-none ${
          isSelected
            ? 'ring-2 ring-[#B99A61] ring-offset-2 ring-offset-[#FAF8F3]'
            : 'hover:-translate-y-1'
        }`}
        style={{
          backgroundColor: theme.backgroundColor,
          color: theme.textColor,
          border: `1px solid ${lightBg ? 'rgba(25,59,50,0.12)' : 'rgba(255,255,255,0.14)'}`,
        }}
      >
        {variant === 'full_bleed' ? (
          <>
            <img
              src={styleItem.portraitUrl}
              alt={styleItem.name}
              loading="lazy"
              style={{ objectPosition: imgPosition }}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `linear-gradient(180deg, rgba(10,12,14,0.42) 0%, rgba(10,12,14,0.18) 42%, ${theme.backgroundColor}EB 100%)`,
              }}
            />
            <div
              className="pointer-events-none absolute inset-3.5 rounded-[1.1rem]"
              style={{ border: `1px solid ${theme.accentColor}55` }}
            />

            <div className="relative z-10 flex h-full flex-col items-center justify-between p-6 text-[#FAF8F3]">
              <div className="flex flex-col items-center">
                <span
                  className="inline-flex h-8 min-w-[2rem] items-center justify-center rounded-full px-2.5 text-[10px] font-semibold tracking-[0.16em] backdrop-blur-sm"
                  style={{
                    border: `1px solid ${theme.accentColor}88`,
                    color: theme.accentColor,
                    backgroundColor: 'rgba(10,12,14,0.35)',
                    fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                  }}
                >
                  {styleItem.sampleMonogram}
                </span>
              </div>

              <div className="w-full space-y-2 pb-1">
                <p
                  className="text-[9px] font-semibold uppercase tracking-[0.26em]"
                  style={{ color: theme.accentColor }}
                >
                  {styleItem.sampleOccasionLine}
                </p>
                <p
                  className="line-clamp-2 text-2xl font-semibold leading-tight sm:text-[1.65rem]"
                  style={{ fontFamily: `"${theme.fontHeading}", Georgia, serif` }}
                >
                  {styleItem.sampleHonorees}
                </p>
                <div
                  className="mx-auto h-px w-10"
                  style={{ backgroundColor: `${theme.accentColor}99` }}
                />
                <p className="truncate text-[10px] tracking-wide text-white/80">
                  {styleItem.sampleDateVenue}
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Marco editorial sobre papelería real del estilo */}
            <div
              className="pointer-events-none absolute inset-3 rounded-[1.15rem]"
              style={{ border: `1px solid ${theme.accentColor}45` }}
            />

            <div className="relative z-10 flex h-full flex-col items-center justify-between px-6 py-6">
              <div className="flex flex-col items-center">
                <span
                  className="text-[9px] font-bold uppercase tracking-[0.26em] opacity-80"
                  style={{ color: theme.accentColor }}
                >
                  {styleItem.sampleOccasionLine}
                </span>
              </div>

              <div
                className={`relative my-2 w-full flex-1 overflow-hidden ${
                  variant === 'editorial_arch'
                    ? 'max-w-[82%] rounded-t-full rounded-b-2xl'
                    : 'max-w-[88%] rounded-2xl'
                }`}
                style={{ border: `1px solid ${theme.accentColor}55` }}
              >
                <img
                  src={styleItem.portraitUrl}
                  alt={styleItem.name}
                  loading="lazy"
                  style={{ objectPosition: imgPosition }}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>

              <div className="w-full space-y-1.5 pt-1">
                <p
                  className="line-clamp-1 text-2xl font-semibold leading-tight"
                  style={{
                    fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                    color: theme.primaryColor,
                  }}
                >
                  {styleItem.sampleHonorees}
                </p>
                <p className="truncate text-[10px] tracking-wide opacity-70">
                  {styleItem.sampleDateVenue}
                </p>
              </div>
            </div>
          </>
        )}
      </button>

      {/* Información mínima exigida: Nombre + descripción breve + botón "Ver demostración" */}
      <div className="mt-4 flex flex-1 flex-col justify-between space-y-3 px-0.5">
        <div>
          <h3 className="font-serif text-2xl font-semibold text-[#193B32]">
            {styleItem.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#585E58] sm:text-sm">
            {styleItem.summary}
          </p>
        </div>

        <div>
          <button
            type="button"
            onClick={() => onExplore(styleItem)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#193B32]/25 bg-white px-5 py-2 text-xs font-semibold tracking-wide text-[#193B32] transition hover:border-[#193B32] hover:bg-[#193B32] hover:text-[#FAF8F3]"
          >
            <span>Ver demostración</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * Visor limpio a pantalla completa de la invitación real renderizada.
 * Conserva la categoría seleccionada al regresar.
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
  const navigate = useNavigate();
  const [viewportMode, setViewportMode] = useState<'mobile' | 'desktop'>('mobile');
  const [forceShowIntro, setForceShowIntro] = useState(false);

  const demoSlugForCategory = useMemo(() => {
    if (!styleItem) return 'boda-valeria-alejandro';
    const byCat: Record<string, string> = {
      wedding: 'boda-valeria-alejandro',
      quinceanera: 'xv-isabella',
      birthday: 'cumpleanos-golden-night',
      baby_shower: 'baby-shower-emma',
      graduation: 'graduacion-valentina',
      corporate: 'aurevia-business-summit-2027',
    };
    return byCat[styleItem.category] ?? 'boda-valeria-alejandro';
  }, [styleItem]);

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
    const source = styleItem.buildPreviewConfig();
    const base = {
      ...source,
      sections: source.sections.map((section) => section.id === 'rsvp' ? { ...section, enabled: true } : section),
    };
    const withSocial =
      styleItem.id === 'xv_glam'
        ? base
        : {
            ...base,
            social: {
              ...(base.social ?? createDefaultSocialConfig({ enabled: true })),
              enabled: true,
            },
          };
    if (forceShowIntro) return withSocial;
    return {
      ...withSocial,
      motion: withSocial.motion ? { ...withSocial.motion, introType: 'none' as const } : undefined,
    };
  }, [styleItem, forceShowIntro]);

  if (!styleItem || !config) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Demostración del estilo ${styleItem.name}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#FAF8F3]"
    >
      {/* Cabecera minimalista */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#EDE5D8] bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#EDE5D8] bg-[#FAF8F3] px-3.5 py-1.5 text-xs font-semibold text-[#193B32] transition hover:border-[#B99A61]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver a {returnCategoryLabel}</span>
          </button>

          <div className="hidden sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#826735]">
              {CELEBRATION_CATEGORY_LABELS[styleItem.category]}
            </p>
            <p className="font-serif text-lg font-semibold leading-none text-[#193B32]">
              {styleItem.name}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {styleItem.id !== 'xv_glam' && (
            <button
              type="button"
              onClick={() => setForceShowIntro(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#EDE5D8] px-3.5 py-1.5 text-xs font-semibold text-[#193B32] transition hover:border-[#B99A61]"
            >
              <Play className="h-3.5 w-3.5 text-[#826735]" />
              <span>Ver apertura</span>
            </button>
          )}

          <div className="hidden rounded-full bg-[#EDE5D8]/60 p-0.5 md:flex">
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

          {(() => {
            const fallbackDemoByCat: Record<string, string> = {
              wedding: '/boda',
              quinceanera: '/xv',
              birthday: '/cumpleanos',
              baby_shower: '/demo/baby-shower',
              graduation: '/demo/graduacion',
              corporate: '/demo/corporativo',
            };
            const targetDemo = styleItem.demoPath ?? fallbackDemoByCat[styleItem.category];
            if (!targetDemo) return null;
            return (
              <Link
                to={targetDemo}
                onClick={() => {
                  document.body.style.overflow = '';
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#B99A61] px-3.5 py-1.5 text-xs font-semibold text-[#193B32] transition hover:bg-[#FAF8F3]"
              >
                <span>Demostración completa</span>
                <ExternalLink className="h-3 w-3 text-[#826735]" />
              </Link>
            );
          })()}

          <button
            type="button"
            onClick={() => onSelectStyle(styleItem)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#193B32] px-4 py-1.5 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#235044]"
          >
            <span>Elegir estilo</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar demostración"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EDE5D8] text-[#585E58] hover:text-[#193B32]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Invitación real renderizada protagonista */}
      <div className="flex-1 overflow-y-auto bg-[#F4F1EA] p-3 sm:p-6">
        <DemoRsvpHost scope={`showroom:${styleItem.id}`} />
        <div
          className={`mx-auto overflow-hidden rounded-[1.75rem] border border-black/10 bg-white shadow-xl transition-all ${
            viewportMode === 'mobile' ? 'max-w-[420px]' : 'max-w-5xl'
          }`}
        >
          {styleItem.id === 'xv_glam' ? (
            <XvGlamInvitationView config={config} signedUrls={{}} isDemoMode demoRsvpScope={`showroom:${styleItem.id}`}
              playEnabledOverride={Boolean(config.playV2?.enabled && !config.playV2.standaloneMode)}
              playPreviewEnabled={Boolean(config.playV2?.enabled && !config.playV2.standaloneMode)} />
          ) : (
            <UniversalInvitationRenderer
              key={`${styleItem.id}-${forceShowIntro ? 'intro' : 'body'}`}
              config={config}
              signedUrls={{}}
              playVisibilitySource="demo"
              demoRsvpScope={`showroom:${styleItem.id}`}
              playEnabledOverride={Boolean(config.playV2?.enabled && !config.playV2.standaloneMode)}
              slug={demoSlugForCategory}
              viewportMode={viewportMode}
              isDraftPreview={false}
              forceShowIntro={forceShowIntro}
              onIntroDismissed={() => setForceShowIntro(false)}
              onOpenSocial={() => {
                document.body.style.overflow = '';
                navigate(`/social/${demoSlugForCategory}`);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
