import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
import {
  listApprovedGalleryMedia,
  uploadProcessedMemoryPhoto,
} from '@/features/memories/api/memoriesApi';
import { listEventPhotoFrames } from '@/features/photo-live/photoFramesApi';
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
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const tokenParam = searchParams.get('t');

  useEffect(() => {
    if (!initialFocus) return;
    const timer = window.setTimeout(() => {
      const targetId = initialFocus === 'rsvp' ? 'aurevia-rsvp-section' : 'aurevia-rsvp-section';
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [initialFocus]);

  const [payload, setPayload] = useState<GuestEventPayload | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [guestContext, setGuestContext] = useState<GuestInvitationContext | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      const res = await validateGuestEventAccess(slug, inputPin);
      setPayload(res);

      if (res && res.access_granted) {
        const effectiveConfig = resolveInvitationConfig(res, res.published_config);
        const paths = [
          effectiveConfig.heroPhotoPath,
          effectiveConfig.logoPath,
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
  }, [slug, tokenParam]);

  const invitationConfig = payload
    ? resolveInvitationConfig(payload, payload.published_config)
    : null;
  const eventId = payload?.event_id ?? null;
  const accessGranted = Boolean(payload?.access_granted);
  const photoLiveAllowed = Boolean(
    payload &&
      invitationConfig &&
      payload.enabled_modules?.gallery !== false &&
      invitationConfig.photoLive?.enabled !== false,
  );

  const galleryQuery = useQuery({
    queryKey: ['public-gallery', slug],
    queryFn: () => listApprovedGalleryMedia({ slug: slug!, limit: 9, offset: 0 }),
    enabled: Boolean(slug && accessGranted && photoLiveAllowed),
  });

  const framesQuery = useQuery({
    queryKey: ['public-photo-frames', eventId],
    queryFn: () => listEventPhotoFrames(eventId!),
    enabled: Boolean(eventId && accessGranted && photoLiveAllowed),
  });

  useEffect(() => {
    if (!eventId || !slug || !accessGranted || !photoLiveAllowed) return;
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel(`public-invitation-gallery-${eventId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'media', filter: `event_id=eq.${eventId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['public-gallery', slug] });
        },
      )
      .subscribe();

    const handleOnline = () => {
      void queryClient.invalidateQueries({ queryKey: ['public-gallery', slug] });
    };
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('online', handleOnline);
      void supabase.removeChannel(channel);
    };
  }, [eventId, slug, accessGranted, photoLiveAllowed, queryClient]);

  function handlePinSubmit(e: FormEvent) {
    e.preventDefault();
    void runValidation(pin);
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

  const safeConfig = invitationConfig!;
  const effectiveConfig =
    framesQuery.data && framesQuery.data.length > 0
      ? {
          ...safeConfig,
          photoLive: {
            ...(safeConfig.photoLive ?? {
              enabled: true,
              availability: 'always' as const,
              maxResolutionPx: 1920,
              allowFileFallback: true,
              allowDownloads: true,
              frames: [],
            }),
            frames: framesQuery.data,
          },
        }
      : safeConfig;

  const liveGalleryPhotos = (galleryQuery.data?.items ?? [])
    .filter((item) => Boolean(item.thumbUrl))
    .map((item) => ({
      id: item.id,
      url: item.thumbUrl!,
      caption: item.caption || undefined,
      featured: item.is_featured,
      isExample: false,
    }));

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
        guestToken={tokenParam}
        guestContext={guestContext}
        tokenError={tokenError}
        onRsvpUpdated={(next) => setGuestContext(next)}
        photoLiveAllowed={photoLiveAllowed}
        liveGalleryPhotos={liveGalleryPhotos}
        onExploreGallery={() =>
          navigate(`/${slug}/recuerdos${tokenParam ? `?t=${tokenParam}` : ''}`)
        }
        onUploadPhoto={async (composed, caption, frame, onProgress) => {
          if (!slug) return;
          const guestName = guestContext?.members?.[0]?.full_name || 'Invitado';
          await uploadProcessedMemoryPhoto({
            slug,
            processed: {
              originalFile: composed.finalFile,
              thumbFile: composed.thumbFile,
              previewUrl: composed.previewUrl,
              width: composed.width,
              height: composed.height,
              thumbWidth: composed.thumbWidth,
              thumbHeight: composed.thumbHeight,
              sha256: composed.sha256,
              wasHeicConverted: false,
            },
            participantName: guestName,
            caption,
            consentAccepted: true,
            invitationGroupId: guestContext?.group?.id ?? null,
            frameId: frame?.id ?? null,
            frameVersion: frame?.version ?? 1,
            onProgress,
          });
          await queryClient.invalidateQueries({ queryKey: ['public-gallery', slug] });
        }}
      />
    </div>
  );
}
