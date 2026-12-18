import { useEffect, useState, type FormEvent } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  resolveSignedUrlsForPaths,
  validateGuestEventAccess,
  type GuestEventPayload,
} from '@/features/events/api/eventsApi';
import { fetchGuestInvitationByToken } from '@/features/guests/api/guestsApi';
import { useInvitationPlayStatus } from '@/features/play-individual/useInvitationPlayStatus';
import {
  consumePlayAccessHandoff, createPlayAccessHandoff, individualPlayPath, validatePlayRehearsalPass,
} from '@/features/play-individual/playIndividualApi';
import { shouldShowPlay } from '@/features/play-individual/playVisibility.mjs';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { usePageSeo } from '@/lib/seo';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import { resolveInvitationConfig } from '@/types/template.types';

export function PublicEventGatePage({
  initialFocus,
}: {
  initialFocus?: 'rsvp' | 'table';
} = {}) {
  usePageSeo({ title: 'Invitación Privada · AUREVIA', noindex: true });
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const tokenParam = searchParams.get('t');
  const playAccessParam = searchParams.get('play_access');
  const rehearsalPassParam = searchParams.get('play_pass');

  const [payload, setPayload] = useState<GuestEventPayload | null>(null);
  const accessibleEventId = payload?.access_granted ? payload.event_id : null;
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [guestContext, setGuestContext] = useState<GuestInvitationContext | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!initialFocus || loading || !accessibleEventId) return;
    const frame = window.requestAnimationFrame(() => document.getElementById('aurevia-rsvp-section')?.scrollIntoView());
    return () => window.cancelAnimationFrame(frame);
  }, [initialFocus, loading, accessibleEventId]);

  async function runValidation(inputPin?: string) {
    if (!slug || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setTokenError(null);
    setGuestContext(null);

    try {
      const client = getSupabaseClient();
      let res = await validateGuestEventAccess(slug, inputPin, client);
      if (!inputPin && !res?.access_granted && playAccessParam) {
        if (await consumePlayAccessHandoff(slug, playAccessParam, client)) {
          res = await validateGuestEventAccess(slug, undefined, client);
        }
      } else if (!inputPin && !res?.access_granted && rehearsalPassParam) {
        if (await validatePlayRehearsalPass(slug, rehearsalPassParam, client)) {
          res = await validateGuestEventAccess(slug, undefined, client);
        }
      }
      setPayload(res);

      if (res && res.access_granted) {
        const effectiveConfig = resolveInvitationConfig(res, res.published_config);
        const paths = [
          effectiveConfig.heroPhotoPath,
          effectiveConfig.logoPath,
          effectiveConfig.audio?.customTrackPath,
          ...effectiveConfig.galleryPhotos.map((g) => g.storagePath),
        ];
        const urls = await resolveSignedUrlsForPaths(paths);
        setSignedUrls(urls);

        if (tokenParam) {
          try {
            const ctx = await fetchGuestInvitationByToken(slug, tokenParam);
            setGuestContext(ctx);
          } catch (tErr) {
            setTokenError(
              tErr instanceof Error
                ? tErr.message
                : 'El enlace personalizado es inválido o fue revocado.',
            );
          }
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible validar el acceso al evento.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void runValidation();
  }, [slug, tokenParam, playAccessParam, rehearsalPassParam]);

  const rawInvitationConfig = payload
    ? resolveInvitationConfig(payload, payload.published_config)
    : null;
  // La disponibilidad publicada por el motor es la autoridad; el JSON antiguo de la plantilla
  // no debe ocultar Play si el módulo individual está activo en el evento.
  const playStatus = useInvitationPlayStatus(accessibleEventId, Boolean(accessibleEventId));
  const playEnabled = shouldShowPlay({ surface: 'published', enabled: playStatus?.enabled });
  // Consistencia comercial estricta: sincronizar Aurevia Play y Aurevia Social con enabled_modules publicados
  // conservando compatibilidad con eventos publicados anteriores que ya tenían gallery = true.
  const invitationConfig = rawInvitationConfig
    ? {
        ...rawInvitationConfig,
        sections: payload?.enabled_modules?.rsvp === false && rawInvitationConfig.guestRsvp?.mode === 'simple'
          ? rawInvitationConfig.sections.map((section) => section.id === 'rsvp' ? { ...section, enabled: false } : section)
          : rawInvitationConfig.sections,
        social:
          rawInvitationConfig.social !== undefined
            ? payload?.enabled_modules?.gallery === false && rawInvitationConfig.social.enabled
              ? { ...rawInvitationConfig.social, enabled: false }
              : rawInvitationConfig.social
            : payload?.enabled_modules?.gallery === true
              ? {
                  enabled: true,
                  useInvitationTheme: true,
                  wallEnabled: true,
                  galleryEnabled: true,
                  cameraEnabled: true,
                  reactionsEnabled: true,
                  commentsEnabled: true,
                  dedicationsEnabled: payload?.enabled_modules?.guestbook !== false,
                  liveProjectionEnabled: payload?.enabled_modules?.big_screen !== false,
                  moderationRequired: false,
                  commentModerationRequired: false,
                  allowDownloads: true,
                  maxPhotosPerParticipant: 15,
                  postEventAvailability: 'open' as const,
                  retentionDays: 180,
                  welcomeHeadline: 'Una celebración. Cientos de historias.',
                  welcomeSubtext:
                    'Comparte fotografías, descubre los mejores momentos y conserva los recuerdos de todos tus invitados en un espacio privado diseñado especialmente para tu evento.',
                }
              : undefined,
      }
    : null;
  function handlePinSubmit(e: FormEvent) {
    e.preventDefault();
    void runValidation(pin);
  }

  async function startAureviaPlay() {
    if (!slug || !accessibleEventId) throw new Error('El acceso al evento no está disponible.');
    const handoff = await createPlayAccessHandoff(accessibleEventId);
    const query = new URLSearchParams({ play_access: handoff });
    if (tokenParam && guestContext) query.set('t', tokenParam);
    if (rehearsalPassParam) query.set('play_pass', rehearsalPassParam);
    return `${individualPlayPath(slug)}?${query.toString()}`;
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <Card className="max-w-md p-6 text-center">
          <h1 className="font-serif text-2xl font-bold text-emeraldDeep">AUREVIA · Ruta Pública</h1>
          <p className="mt-2 text-xs text-graphite-muted">
            Configura las variables de Supabase en <code className="font-mono">.env.local</code>.
          </p>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-champagne border-t-emeraldDeep" />
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <Card className="max-w-md p-8 text-center">
          <h1 className="font-serif text-3xl font-bold text-emeraldDeep">Evento no disponible</h1>
          <p className="mt-2 text-xs text-graphite-muted">
            El enlace <code className="font-mono">/e/{slug}</code> no corresponde a un evento publicado o en vivo.
          </p>
        </Card>
      </div>
    );
  }

  if (payload.require_guest_pin && !payload.access_granted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <Card className="w-full max-w-md p-7 text-center">
          <Lock className="mx-auto mb-3 h-8 w-8 text-champagne-dark" />
          <h1 className="font-serif text-3xl font-bold text-emeraldDeep">{payload.title}</h1>
          <p className="mt-1 text-xs text-graphite-muted">
            Este evento requiere el PIN privado de invitación para continuar.
          </p>
          <form onSubmit={handlePinSubmit} className="mt-5 space-y-3 text-left">
            <Input
              label="PIN de Invitación"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Ingresa el PIN"
              required
            />
            {errorMsg && <p className="text-xs font-medium text-red-600">{errorMsg}</p>}
            <Button type="submit" variant="primary" className="w-full">
              Validar Acceso
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  const effectiveConfig = invitationConfig!;

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: effectiveConfig.theme.backgroundColor }}
    >
      <UniversalInvitationRenderer
        config={effectiveConfig}
        signedUrls={signedUrls}
        viewportMode="desktop"
        slug={slug}
        playEnabledOverride={playEnabled}
        playStatus={playStatus}
        guestToken={tokenParam}
        guestContext={guestContext}
        tokenError={tokenError}
        onStartPlay={startAureviaPlay}
        onRsvpUpdated={(next) => setGuestContext(next)}
        onIntroDismissed={initialFocus ? () => document.getElementById('aurevia-rsvp-section')?.scrollIntoView() : undefined}
      />
    </div>
  );
}
