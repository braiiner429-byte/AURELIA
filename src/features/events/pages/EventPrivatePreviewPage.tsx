import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { AureviaBrand } from '@/components/brand';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  getEventPreviewForOwner,
  resolveSignedUrlsForPaths,
} from '@/features/events/api/eventsApi';
import { getEventDirectorReturnPath } from '@/features/events/pages/EventDirectorPage';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import { getPlaySettings } from '@/features/play-individual/PlayOperations';
import { shouldShowPlay } from '@/features/play-individual/playVisibility.mjs';
import { resolveInvitationConfig } from '@/types/template.types';

export function EventPrivatePreviewPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [replayNonce, setReplayNonce] = useState(0);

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
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3]">
        <AureviaBrand variant="loader" tone="emerald" size="md" />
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
  const hasIntro = (config.motion?.introType ?? 'none') !== 'none';

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: config.theme.backgroundColor }}
    >
      <div className="sticky top-0 z-40 border-b border-champagne/40 bg-emeraldDeep px-4 py-2.5 text-ivory">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
          <Link
            to={getEventDirectorReturnPath(ev.id)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-champagne-light hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al Editor ({ev.title})
          </Link>
          <div className="flex items-center gap-3">
            {hasIntro && (
              <button
                type="button"
                onClick={() => setReplayNonce((n) => n + 1)}
                className="inline-flex items-center gap-1.5 rounded-full border border-champagne/45 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-ivory transition hover:border-champagne hover:bg-white/10"
              >
                <RotateCcw className="h-3 w-3" />
                Repetir apertura
              </button>
            )}
            <span className="text-[10px] font-bold uppercase tracking-widest text-champagne">
              Vista Previa con Apertura
            </span>
          </div>
        </div>
      </div>

      <UniversalInvitationRenderer
        key={`${ev.id}-${replayNonce}`}
        config={config}
        signedUrls={signedUrls}
        viewportMode="desktop"
        isDraftPreview
        forceShowIntro={hasIntro}
        playVisibilitySource="draft"
        playEnabledOverride={shouldShowPlay({ surface: 'draft', enabled: previewQuery.data.playEnabled })}
      />
    </div>
  );
}
