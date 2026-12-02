/**
 * IntegratedExperiencesHub — Único Acceso Oficial a Aurevia Social dentro de la Invitación Digital.
 * - Se muestra exclusivamente cuando Aurevia Social está habilitado para el evento.
 * - Cuando está deshabilitado, retorna `null` sin abrir suscripciones ni dejar espacios vacíos.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, Heart, Images, Lock, MessageSquareHeart, Sparkles } from 'lucide-react';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import { SignatureAmbientField, SignatureMonogramCrest } from '@/features/play-v2/components/SignaturePrimitives';
import { resolvePlayV2Theme } from '@/features/play-v2/themeAdapter';
import { listSocialFeed, type ResolvedSocialEvent } from '@/features/social/socialApi';
import { createDefaultSocialConfig, type SocialPhotoItem } from '@/features/social/types';
import type { IntegratedNavSection } from '@/features/templates/components/InvitationBottomNav';
import { TemplateOrnament } from '@/features/templates/components/TemplateOrnament';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig, TemplateCategory } from '@/types/template.types';

interface IntegratedExperiencesHubProps {
  slug?: string;
  config: InvitationConfig;
  playEnabled?: boolean;
  socialEnabled?: boolean;
  isLocalEvent?: boolean;
  isDraftPreview?: boolean;
  guestContext?: GuestInvitationContext | null;
  activeSection?: IntegratedNavSection;
  onSelectSection?: (section: IntegratedNavSection) => void;
  onOpenSocial?: () => void;
}

const CATEGORY_EVENT_NOUN: Record<TemplateCategory, string> = {
  wedding: 'esta boda',
  quinceanera: 'estos XV años',
  birthday_vip: 'esta celebración',
  baby_shower: 'esta bienvenida',
  graduation: 'esta graduación',
  corporate: 'este encuentro',
};

const MICROFEATURES = [
  { label: 'Historias en vivo', icon: Camera },
  { label: 'Galería privada', icon: Images },
  { label: 'Mensajes y dedicatorias', icon: MessageSquareHeart },
];

function resolveCelebrationReference(config: InvitationConfig): string {
  const honorees = config.honorees?.trim();
  const title = config.title?.trim();
  const noun = (config.templateCategory ? CATEGORY_EVENT_NOUN[config.templateCategory] : undefined) ?? 'esta celebración';
  if (honorees) {
    if (config.templateCategory === 'wedding') return `la boda de ${honorees}`;
    if (config.templateCategory === 'quinceanera') return `los XV de ${honorees}`;
    if (config.templateCategory === 'baby_shower') return `la bienvenida de ${honorees}`;
    if (config.templateCategory === 'graduation') return `la graduación de ${honorees}`;
    return `la celebración de ${honorees}`;
  }
  return title || noun;
}

export function IntegratedExperiencesHub({
  slug,
  config,
  socialEnabled,
  isLocalEvent = false,
  isDraftPreview = false,
  guestContext,
  onOpenSocial,
}: IntegratedExperiencesHubProps) {
  const isSocialActive =
    socialEnabled !== undefined ? socialEnabled : Boolean(config.social?.enabled);

  const [previewPhotos, setPreviewPhotos] = useState<SocialPhotoItem[]>([]);

  useEffect(() => {
    let active = true;
    if (!isSocialActive || !slug || isDraftPreview) {
      setPreviewPhotos([]);
      return;
    }

    const socialCfg = config.social ?? createDefaultSocialConfig({ enabled: true });
    const isDemoCatalogSlug = Boolean(
      slug && (DEMO_EVENTS as Record<string, unknown>)[slug],
    );
    const ev: ResolvedSocialEvent = {
      id: isDemoCatalogSlug ? `demo-${slug}` : slug,
      slug,
      title: config.title,
      eventDate: config.eventDate,
      source: isDemoCatalogSlug
        ? 'demo_catalog'
        : isLocalEvent || slug === 'valeria-alejandro'
          ? 'local_isolated'
          : 'supabase_public',
      enabledModules: {
        rsvp: true,
        tables: true,
        gallery: true,
        guestbook: true,
        big_screen: true,
        games: Boolean(config.playV2?.enabled),
      },
      invitationConfig: config,
      socialConfig: socialCfg,
      signedFrameUrls: {},
    };

    void listSocialFeed({
      event: ev,
      actorKey: 'inv_preview',
      filter: 'recent',
      limit: 4,
      offset: 0,
    })
      .then((res) => {
        if (active) setPreviewPhotos(res.items);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [config, isDraftPreview, isLocalEvent, isSocialActive, slug]);

  if (!isSocialActive) return null;

  const socialCfg = config.social ?? createDefaultSocialConfig({ enabled: true });
  const theme = resolvePlayV2Theme(config);
  const celebrationRef = resolveCelebrationReference(config);
  const displayHeadline =
    socialCfg.welcomeHeadline &&
    socialCfg.welcomeHeadline.trim() !== '' &&
    socialCfg.welcomeHeadline.trim() !== 'Una celebración. Cientos de historias.'
      ? socialCfg.welcomeHeadline
      : 'Nuestra celebración también se vive aquí';
  const displaySubtext =
    socialCfg.welcomeSubtext &&
    socialCfg.welcomeSubtext.trim() !== '' &&
    !socialCfg.welcomeSubtext.includes('diseñado especialmente para tu evento')
      ? socialCfg.welcomeSubtext
      : `Comparte fotografías, descubre momentos especiales y conserva los recuerdos de todos en un espacio privado diseñado para ${celebrationRef}.`;

  const guestName = guestContext?.members?.[0]?.full_name?.trim() || '';
  const tableNum = guestContext?.members?.[0]?.table_number;
  const queryParts: string[] = [];
  if (guestName) queryParts.push(`guest=${encodeURIComponent(guestName)}`);
  if (tableNum) queryParts.push(`table=${encodeURIComponent(`Mesa ${tableNum}`)}`);

  const targetSocialSlug = slug || 'valeria-alejandro';
  const baseSocialHref = `/social/${targetSocialSlug}${
    queryParts.length > 0 ? `?${queryParts.join('&')}` : ''
  }`;

  const ctaLabel = 'Entrar a nuestra celebración';
  const ctaStyle = {
    backgroundColor: 'var(--ev-primary)',
    color: theme.primaryButtonTextColor,
    border: `1px solid color-mix(in srgb, var(--ev-accent) 45%, var(--ev-primary))`,
  };

  return (
    <section
      id="aurevia-integrated-experiences"
      aria-labelledby="aurevia-social-invitation-title"
      className="mx-4 my-12 scroll-mt-24"
    >
      <div
        className="relative isolate overflow-hidden rounded-[32px] border p-6 shadow-xl transition-all duration-500 sm:p-10"
        style={{
          backgroundColor: 'var(--ev-surface)',
          backgroundImage: `radial-gradient(ellipse at top right, color-mix(in srgb, var(--ev-accent) 16%, transparent), transparent 62%)`,
          borderColor: 'color-mix(in srgb, var(--ev-accent) 42%, transparent)',
          color: 'var(--ev-text)',
          fontFamily: theme.fontBody,
        }}
      >
        <SignatureAmbientField accentColor={theme.accentColor} />

        <div className="relative z-10 mx-auto max-w-3xl">
          {/* Cabecera editorial */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.26em]"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--ev-accent) 14%, transparent)',
                border: '1px solid color-mix(in srgb, var(--ev-accent) 36%, transparent)',
                color: 'var(--ev-accent)',
              }}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Aurevia Social
            </span>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium opacity-75">
              <Lock className="h-3 w-3" style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
              Espacio privado de invitados
            </span>
          </div>

          <div className="mt-6 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: 'var(--ev-accent)' }}
              >
                {config.honorees?.trim() || config.title?.trim() || theme.occasionTag}
              </p>
              <h2
                id="aurevia-social-invitation-title"
                className="text-3xl font-semibold leading-[1.12] sm:text-4xl"
                style={{
                  color: 'var(--ev-primary)',
                  fontFamily: 'var(--ev-font-heading)',
                }}
              >
                {displayHeadline}
              </h2>
            </div>

            <div className="hidden shrink-0 sm:block">
              <SignatureMonogramCrest monogram={theme.monogram} theme={theme} size="sm" />
            </div>
          </div>

          {config.identity?.ornamentStyle !== 'minimal' && (
            <div className="my-3 flex justify-start">
              <TemplateOrnament templateId={config.templateId} />
            </div>
          )}

          <p className="mt-2 max-w-2xl text-sm leading-relaxed opacity-85 sm:text-base">
            {displaySubtext}
          </p>

          {/* Microfeatures */}
          <ul className="mt-5 flex flex-wrap gap-2">
            {MICROFEATURES.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--ev-accent) 9%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--ev-accent) 28%, transparent)',
                }}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>

          {/* Vista previa aspiracional o galería real */}
          {previewPhotos.length > 0 ? (
            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {previewPhotos.slice(0, 4).map((p, idx) => (
                <div
                  key={p.id}
                  className={`group relative overflow-hidden rounded-2xl border transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transform-none ${
                    idx === 0 ? 'col-span-2 aspect-[16/10] sm:col-span-1 sm:aspect-square' : 'aspect-square'
                  }`}
                  style={{
                    borderColor: 'color-mix(in srgb, var(--ev-accent) 35%, transparent)',
                  }}
                >
                  {p.thumbUrl && (
                    <img
                      src={p.thumbUrl}
                      alt={p.caption || p.participantName}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/55 to-transparent"
                  />
                  {p.participantName && (
                    <span className="absolute bottom-2 left-2.5 max-w-[70%] truncate text-[10px] font-medium text-white/90">
                      {p.participantName}
                    </span>
                  )}
                  {p.reactionsCount > 0 && (
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                      <Heart className="h-2.5 w-2.5 fill-rose-400 text-rose-400" />
                      {p.reactionsCount}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {/* Tarjeta 1: Historias */}
              <div
                className="rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transform-none"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--ev-bg) 55%, var(--ev-surface))',
                  borderColor: 'color-mix(in srgb, var(--ev-accent) 26%, transparent)',
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full border-2 text-[10px] font-bold"
                    style={{ borderColor: 'var(--ev-accent)', color: 'var(--ev-primary)' }}
                  >
                    {theme.monogram.slice(0, 3)}
                  </span>
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full border text-[10px] font-semibold opacity-75"
                    style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)' }}
                  >
                    <Camera className="h-3.5 w-3.5" style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold">Historias de la noche</p>
                <p className="mt-0.5 text-[11px] leading-relaxed opacity-75">
                  Capturas espontáneas compartidas desde cada mesa.
                </p>
              </div>

              {/* Tarjeta 2: Galería privada */}
              <div
                className="rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transform-none"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--ev-bg) 55%, var(--ev-surface))',
                  borderColor: 'color-mix(in srgb, var(--ev-accent) 26%, transparent)',
                }}
              >
                <div className="grid grid-cols-3 gap-1.5">
                  {[0, 1, 2].map((slot) => (
                    <div
                      key={slot}
                      className="flex aspect-square items-center justify-center rounded-lg border"
                      style={{
                        borderColor: 'color-mix(in srgb, var(--ev-accent) 24%, transparent)',
                        backgroundColor: 'color-mix(in srgb, var(--ev-accent) 7%, transparent)',
                      }}
                    >
                      <Images className="h-3.5 w-3.5 opacity-60" style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs font-semibold">Álbum de recuerdos</p>
                <p className="mt-0.5 text-[11px] leading-relaxed opacity-75">
                  Todas las fotografías reunidas en alta calidad.
                </p>
              </div>

              {/* Tarjeta 3: Mensajes y dedicatorias */}
              <div
                className="rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transform-none"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--ev-bg) 55%, var(--ev-surface))',
                  borderColor: 'color-mix(in srgb, var(--ev-accent) 26%, transparent)',
                }}
              >
                <p
                  className="text-sm italic leading-snug opacity-90"
                  style={{ fontFamily: 'var(--ev-font-heading)' }}
                >
                  «Que cada instante de hoy quede guardado para siempre.»
                </p>
                <p className="mt-3 text-xs font-semibold">Dedicatorias</p>
                <p className="mt-0.5 text-[11px] leading-relaxed opacity-75">
                  Buenos deseos escritos por quienes te acompañan.
                </p>
              </div>
            </div>
          )}

          {/* CTA principal */}
          <div className="mt-7 space-y-2.5 text-center">
            {isDraftPreview ? (
              <span
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em]"
                style={ctaStyle}
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            ) : onOpenSocial ? (
              <button
                type="button"
                onClick={onOpenSocial}
                className="group inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] shadow-md transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
                style={ctaStyle}
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </button>
            ) : (
              <Link
                to={baseSocialHref}
                className="group inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] shadow-md transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
                style={ctaStyle}
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            )}
            <p className="text-[11px] tracking-wide opacity-70">
              {guestName
                ? `${guestName}, tu lugar en este álbum ya está listo.`
                : 'Cada foto y dedicatoria formará parte del recuerdo oficial.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
