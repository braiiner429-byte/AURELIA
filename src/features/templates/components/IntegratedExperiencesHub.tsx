/**
 * IntegratedExperiencesHub — Único Acceso Oficial a Aurevia Social dentro de la Invitación Digital.
 * - Se muestra exclusivamente cuando Aurevia Social está habilitado para el evento.
 * - Cuando está deshabilitado, retorna `null` sin abrir suscripciones ni dejar espacios vacíos.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Sparkles } from 'lucide-react';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import { listSocialFeed, type ResolvedSocialEvent } from '@/features/social/socialApi';
import { createDefaultSocialConfig, type SocialPhotoItem } from '@/features/social/types';
import type { IntegratedNavSection } from '@/features/templates/components/InvitationBottomNav';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig } from '@/types/template.types';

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
  const guestName = guestContext?.members?.[0]?.full_name?.trim() || '';
  const tableNum = guestContext?.members?.[0]?.table_number;
  const queryParts: string[] = [];
  if (guestName) queryParts.push(`guest=${encodeURIComponent(guestName)}`);
  if (tableNum) queryParts.push(`table=${encodeURIComponent(`Mesa ${tableNum}`)}`);

  const targetSocialSlug = slug || 'valeria-alejandro';
  const baseSocialHref = `/social/${targetSocialSlug}${
    queryParts.length > 0 ? `?${queryParts.join('&')}` : ''
  }`;

  return (
    <section id="aurevia-integrated-experiences" className="mx-4 my-8">
      <div
        className="relative overflow-hidden rounded-[30px] border p-6 shadow-md sm:p-8"
        style={{
          backgroundColor: 'var(--ev-surface)',
          borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
          color: 'var(--ev-text)',
        }}
      >
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em]"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--ev-accent) 16%, transparent)',
            color: 'var(--ev-accent)',
          }}
        >
          <Sparkles className="h-3 w-3" />
          Aurevia Social
        </span>

        <h2
          className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl"
          style={{
            color: 'var(--ev-primary)',
            fontFamily: 'var(--ev-font-heading)',
          }}
        >
          {socialCfg.welcomeHeadline || 'Una celebración. Cientos de historias.'}
        </h2>

        <p className="mt-2.5 max-w-xl text-xs leading-relaxed opacity-85 sm:text-sm">
          {socialCfg.welcomeSubtext ||
            'Comparte fotografías, descubre los mejores momentos y conserva los recuerdos de todos tus invitados en un espacio privado diseñado especialmente para tu evento.'}
        </p>

        {previewPhotos.length > 0 && (
          <div className="mt-5 grid grid-cols-4 gap-2">
            {previewPhotos.slice(0, 4).map((p) => (
              <div
                key={p.id}
                className="relative aspect-square overflow-hidden rounded-2xl border"
                style={{
                  borderColor: 'color-mix(in srgb, var(--ev-accent) 35%, transparent)',
                }}
              >
                {p.thumbUrl && (
                  <img
                    src={p.thumbUrl}
                    alt={p.caption || p.participantName}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
                {p.reactionsCount > 0 && (
                  <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                    <Heart className="h-2.5 w-2.5 fill-rose-400 text-rose-400" />
                    {p.reactionsCount}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mt-6">
          {isDraftPreview ? (
            <span
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.2em]"
              style={{
                backgroundColor: 'var(--ev-primary)',
                color: '#FAF8F3',
              }}
            >
              <span>Entrar a nuestra celebración</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          ) : onOpenSocial ? (
            <button
              type="button"
              onClick={onOpenSocial}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] transition hover:opacity-95"
              style={{
                backgroundColor: 'var(--ev-primary)',
                color: '#FAF8F3',
              }}
            >
              <span>Entrar a nuestra celebración</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <Link
              to={baseSocialHref}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] transition hover:opacity-95"
              style={{
                backgroundColor: 'var(--ev-primary)',
                color: '#FAF8F3',
              }}
            >
              <span>Entrar a nuestra celebración</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
