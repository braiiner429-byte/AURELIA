import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  getEventPreviewForOwner,
  resolveSignedUrlsForPaths,
} from '@/features/events/api/eventsApi';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import { getPlaySettings } from '@/features/play-individual/PlayOperations';
import { shouldShowPlay } from '@/features/play-individual/playVisibility.mjs';
import { resolveInvitationConfig } from '@/types/template.types';

export function EventPrivatePreviewPage() {
  const { eventId } = useParams<{ eventId: string }>();

  const previewQuery = useQuery({
    queryKey: ['events', 'private-preview', eventId],
    queryFn: async () => {
      const ev = await getEventPreviewForOwner(eventId!);
      const config = resolveInvitationConfig(ev, ev.draft_config);
      const paths = [
        config.heroPhotoPath,
        config.logoPath,
        config.audio?.customTrackPath,
        ...config.galleryPhotos.map((g) => g.storagePath),
      ];
      const [signedUrls, playSettings] = await Promise.all([
        resolveSignedUrlsForPaths(paths),
        getPlaySettings(ev.slug).catch(() => null),
      ]);
      return { ev, config, signedUrls, playEnabled: playSettings?.enabled === true };
    },
    enabled: Boolean(eventId),
  });

  if (previewQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-champagne border-t-emeraldDeep" />
      </div>
    );
  }

  if (previewQuery.isError || !previewQuery.data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <Card className="max-w-md p-6 text-center">
          <h2 className="font-serif text-2xl font-bold text-emeraldDeep">
            Vista Previa No Disponible
          </h2>
          <p className="mt-2 text-xs text-graphite-muted">
            No tienes permisos para ver el borrador privado de este evento.
          </p>
          <div className="mt-4">
            <Link to="/admin">
              <Button variant="primary">Volver al Panel</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const { ev, config, signedUrls } = previewQuery.data;

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: config.theme.backgroundColor }}
    >
      <div className="border-b border-champagne/40 bg-emeraldDeep px-4 py-2.5 text-ivory">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link
            to={`/admin/events/${ev.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-champagne-light hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al Editor ({ev.title})
          </Link>
          <span className="text-[10px] font-bold uppercase tracking-widest text-champagne">
            Vista Previa Privada del Propietario
          </span>
        </div>
      </div>

      <UniversalInvitationRenderer
        config={config}
        signedUrls={signedUrls}
        viewportMode="desktop"
        isDraftPreview
        playVisibilitySource="draft"
        playEnabledOverride={shouldShowPlay({ surface: 'draft', enabled: previewQuery.data.playEnabled })}
      />
    </div>
  );
}
