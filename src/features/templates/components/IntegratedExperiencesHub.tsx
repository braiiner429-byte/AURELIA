import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookHeart,
  Camera,
  Disc3,
  ExternalLink,
  Gamepad2,
  Images,
  Mic,
  Monitor,
  Trophy,
} from 'lucide-react';
import {
  fetchMemoriesPortalContext,
  uploadProcessedMemoryPhoto,
} from '@/features/memories/api/memoriesApi';
import { resolveSignedUrlsForPaths } from '@/features/events/api/eventsApi';
import { CollaborativeGallerySection } from '@/features/memories/components/CollaborativeGallerySection';
import { GuestbookSection } from '@/features/memories/components/GuestbookSection';
import { PhotoBoothExperience } from '@/features/photo-live/components/PhotoBoothExperience';
import { VoiceMemoriesSection } from '@/features/voice-memories/components/VoiceMemoriesSection';
import type { IntegratedNavSection } from '@/features/templates/components/InvitationBottomNav';
import type { InvitationConfig } from '@/types/template.types';
import type { GuestInvitationContext } from '@/types/rsvp.types';

interface IntegratedExperiencesHubProps {
  slug: string;
  config: InvitationConfig;
  guestContext?: GuestInvitationContext | null;
  activeSection: IntegratedNavSection;
  onSelectSection: (section: IntegratedNavSection) => void;
}

export function IntegratedExperiencesHub({
  slug,
  config,
  guestContext,
  activeSection,
  onSelectSection,
}: IntegratedExperiencesHubProps) {
  const queryClient = useQueryClient();
  const [signedFrameUrls, setSignedFrameUrls] = useState<Record<string, string>>({});

  const contextQuery = useQuery({
    queryKey: ['memories-portal-integrated', slug],
    queryFn: () => fetchMemoriesPortalContext(slug),
    enabled: Boolean(slug),
  });

  const framePaths = (config.photoLive?.frames ?? [])
    .map((f) => f.storagePath)
    .filter((p): p is string => Boolean(p));

  useEffect(() => {
    if (framePaths.length === 0) return;
    void resolveSignedUrlsForPaths(framePaths).then(setSignedFrameUrls);
  }, [framePaths.join(',')]);

  const portal = contextQuery.data;
  const eventId = portal?.event?.id;
  const settings = portal?.settings;
  const guestName = guestContext?.members?.[0]?.full_name || '';
  const tableNumber = guestContext?.members?.[0]?.table_number ?? null;

  const mods = config.navigation?.modules ?? {
    photos: true,
    camera: true,
    games: true,
    messages: true,
    voice: true,
    table: true,
    dj: true,
  };

  const tabs: Array<{ id: IntegratedNavSection; label: string; icon: typeof Images; enabled: boolean }> = (
    [
      { id: 'photos' as const, label: 'Galería en Vivo', icon: Images, enabled: mods.photos },
      { id: 'camera' as const, label: 'Cabina Foto', icon: Camera, enabled: mods.camera },
      { id: 'voice' as const, label: 'Mensajes de Voz', icon: Mic, enabled: mods.voice },
      { id: 'messages' as const, label: 'Dedicatorias', icon: BookHeart, enabled: mods.messages },
      { id: 'games' as const, label: 'Juegos & DJ', icon: Gamepad2, enabled: mods.games || mods.dj },
    ] satisfies Array<{ id: IntegratedNavSection; label: string; icon: typeof Images; enabled: boolean }>
  ).filter((t) => t.enabled);

  const currentTab = tabs.some((t) => t.id === activeSection) ? activeSection : tabs[0]?.id ?? 'photos';

  return (
    <section
      id="aurevia-integrated-experiences"
      className="mx-4 my-6 rounded-3xl border p-5 shadow-md"
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
      }}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p
            className="text-[10px] font-bold uppercase tracking-[0.22em]"
            style={{ color: 'var(--ev-accent)' }}
          >
            Experiencias Interactivas en Vivo
          </p>
          <h2
            className="text-2xl font-bold"
            style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
          >
            Participa, Captura y Celebra
          </h2>
        </div>

        <Link
          to={`/e/${slug}/screen`}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition hover:opacity-80"
          style={{ borderColor: 'var(--ev-accent)', color: 'var(--ev-primary)' }}
        >
          <Monitor className="h-3.5 w-3.5" />
          <span>Pantalla Gigante</span>
        </Link>
      </div>

      {/* Selector de módulos integrados */}
      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = currentTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectSection(t.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition"
              style={{
                backgroundColor: active ? 'var(--ev-primary)' : 'var(--ev-bg)',
                borderColor: 'var(--ev-accent)',
                color: active ? '#FAF7F2' : 'var(--ev-text)',
              }}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Contenido de cada experiencia dentro de la misma invitación */}
      {currentTab === 'photos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C5A059]/30 bg-white/70 px-4 py-3">
            <p className="text-xs text-graphite/80">
              Las fotografías aprobadas se actualizan automáticamente en vivo.
            </p>
            {mods.camera && (
              <button
                type="button"
                onClick={() => onSelectSection('camera')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#14261F] px-3.5 py-1.5 text-xs font-bold text-[#F3DFA2]"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Abrir Cabina Fotográfica</span>
              </button>
            )}
          </div>
          {eventId && (
            <CollaborativeGallerySection
              eventId={eventId}
              slug={slug}
              allowGuestDownloads={settings?.allow_guest_downloads ?? true}
              allowTableFilter={settings?.allow_table_filter ?? true}
              tables={[]}
            />
          )}
        </div>
      )}

      {currentTab === 'camera' && (
        <PhotoBoothExperience
          slug={slug}
          eventType={config.eventType}
          honorees={config.honorees}
          theme={{
            primaryColor: config.theme.primaryColor,
            accentColor: config.theme.accentColor,
          }}
          customFrames={config.photoLive?.frames}
          signedFrameUrls={signedFrameUrls}
          allowDownloads={config.photoLive?.allowDownloads ?? settings?.allow_guest_downloads ?? true}
          moderationRequired={settings?.moderation_required ?? true}
          onUploadReadyPhoto={async (composed, caption) => {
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
              participantName: guestName || 'Invitado',
              caption,
              isMinorProtected: false,
              consentAccepted: true,
            });
            await queryClient.invalidateQueries({ queryKey: ['memories-gallery', slug] });
          }}
        />
      )}

      {currentTab === 'voice' && (
        <VoiceMemoriesSection
          slug={slug}
          eventId={eventId}
          honorees={config.honorees}
          tableNumber={tableNumber}
          maxDurationSeconds={config.voiceMemories?.maxDurationSeconds ?? 60}
          defaultAuthorName={guestName}
        />
      )}

      {currentTab === 'messages' && eventId && (
        <GuestbookSection
          eventId={eventId}
          slug={slug}
          defaultAuthorName={guestName}
          privacyNotice={settings?.privacy_notice ?? 'Tus dedicatorias serán revisadas por los anfitriones.'}
          moderationRequired={settings?.moderation_required ?? true}
          isClosed={false}
        />
      )}

      {(currentTab === 'games' || currentTab === 'dj') && (
        <div className="grid gap-3 sm:grid-cols-3">
          {mods.games && (
            <Link
              to={config.playV2?.enabled ? `/play/${slug}` : `/e/${slug}/play`}
              className="flex flex-col justify-between rounded-2xl border border-[#C5A059]/35 bg-white p-4 shadow-sm transition hover:border-[#C5A059]"
            >
              <div>
                <Gamepad2 className="h-6 w-6 text-[#14261F]" />
                <h3 className="mt-2 font-serif text-lg font-bold text-[#14261F]">
                  {config.playV2?.enabled ? 'Aurevia Play' : 'Juegos en Vivo'}
                </h3>
                <p className="mt-1 text-xs text-graphite/75">
                  {config.playV2?.enabled
                    ? 'Cuatro desafíos. Una celebración. Un campeón.'
                    : 'Trivia, Bingo Fotográfico, Ruleta VIP y Búsqueda QR.'}
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#14261F]">
                Entrar a los juegos <ExternalLink className="h-3.5 w-3.5" />
              </span>
            </Link>
          )}
          {mods.dj && (
            <Link
              to={`/e/${slug}/dj`}
              className="flex flex-col justify-between rounded-2xl border border-[#C5A059]/35 bg-white p-4 shadow-sm transition hover:border-[#C5A059]"
            >
              <div>
                <Disc3 className="h-6 w-6 text-[#14261F]" />
                <h3 className="mt-2 font-serif text-lg font-bold text-[#14261F]">Cabina DJ</h3>
                <p className="mt-1 text-xs text-graphite/75">
                  Sugiere canciones y vota por la música de la fiesta.
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#14261F]">
                Ir a Cabina DJ <ExternalLink className="h-3.5 w-3.5" />
              </span>
            </Link>
          )}
          <Link
            to={`/e/${slug}/ranking`}
            className="flex flex-col justify-between rounded-2xl border border-[#C5A059]/35 bg-white p-4 shadow-sm transition hover:border-[#C5A059]"
          >
            <div>
              <Trophy className="h-6 w-6 text-[#14261F]" />
              <h3 className="mt-2 font-serif text-lg font-bold text-[#14261F]">Tabla de Puntos</h3>
              <p className="mt-1 text-xs text-graphite/75">
                Consulta el ranking en vivo de invitados y mesas.
              </p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#14261F]">
              Ver Ranking <ExternalLink className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      )}
    </section>
  );
}
