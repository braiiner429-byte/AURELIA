import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link, useSearchParams, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookHeart,
  Camera,
  CheckCircle2,
  Images,
  RefreshCw,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import {
  fetchMemoriesPortalContext,
  uploadProcessedMemoryPhoto,
} from '@/features/memories/api/memoriesApi';
import { resolveSignedUrlsForPaths } from '@/features/events/api/eventsApi';
import {
  formatBytes,
  processMemoryPhoto,
  type ProcessedMemoryImage,
} from '@/features/memories/utils/mediaProcessor';
import { CollaborativeGallerySection } from '@/features/memories/components/CollaborativeGallerySection';
import { GuestbookSection } from '@/features/memories/components/GuestbookSection';
import { PhotoBoothExperience } from '@/features/photo-live/components/PhotoBoothExperience';
import type { PhotoLiveSettings } from '@/features/photo-live/types';
import { isPhotoLiveAvailable } from '@/features/photo-live/availability';

export type MemoriesPortalTab = 'camera' | 'upload' | 'gallery' | 'messages';

interface MemoriesPortalPageProps {
  initialTab?: MemoriesPortalTab;
}

type QueueItemStatus = 'queued' | 'processing' | 'uploading' | 'done' | 'error' | 'cancelled';

type UploadQueueItem = {
  localId: string;
  file: File;
  caption: string;
  isMinorProtected: boolean;
  status: QueueItemStatus;
  progress: number;
  errorMsg?: string;
  processed?: ProcessedMemoryImage;
  controller?: AbortController;
};

const MAX_CONCURRENT_UPLOADS = 2;

export function MemoriesPortalPage({ initialTab = 'upload' }: MemoriesPortalPageProps) {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const tokenParam = searchParams.get('t');
  const tableNumRaw = searchParams.get('mesa');
  const tableNumberParam = tableNumRaw ? Number(tableNumRaw) : null;

  const [activeTab, setActiveTab] = useState<MemoriesPortalTab>(initialTab);
  const [participantName, setParticipantName] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isSendingQueue, setIsSendingQueue] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const { data: ctx, isLoading, error } = useQuery({
    queryKey: ['memories-portal', slug, tokenParam, tableNumberParam],
    queryFn: () =>
      fetchMemoriesPortalContext(
        slug,
        tokenParam,
        Number.isFinite(tableNumberParam) ? tableNumberParam : null,
      ),
    enabled: Boolean(slug),
  });

  useEffect(() => {
    if (ctx?.group?.group_name && !participantName) {
      setParticipantName(ctx.group.group_name);
    }
  }, [ctx?.group?.group_name, participantName]);

  const [signedFrameUrls, setSignedFrameUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const pub = (ctx?.event?.published_config ?? {}) as {
      photoLive?: { frames?: Array<{ storagePath?: string | null }> };
    };
    const paths = (pub.photoLive?.frames ?? [])
      .map((f) => f.storagePath)
      .filter((p): p is string => Boolean(p));
    if (paths.length > 0) {
      void resolveSignedUrlsForPaths(paths).then(setSignedFrameUrls);
    }
  }, [ctx?.event?.published_config]);

  const themeColors = useMemo(() => {
    const pub = (ctx?.event?.published_config ?? {}) as {
      theme?: { primaryColor?: string; secondaryColor?: string; backgroundColor?: string };
    };
    return {
      primary: pub.theme?.primaryColor || '#14261F',
      secondary: pub.theme?.secondaryColor || '#C5A059',
      bg: pub.theme?.backgroundColor || '#FAF7F2',
    };
  }, [ctx?.event?.published_config]);

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    setGlobalError(null);
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const maxRes = ctx?.settings?.max_resolution_px ?? 1920;

    for (const file of files) {
      const localId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setQueue((prev) => [
        ...prev,
        {
          localId,
          file,
          caption: '',
          isMinorProtected: false,
          status: 'processing',
          progress: 5,
        },
      ]);

      try {
        const processed = await processMemoryPhoto(file, maxRes);
        setQueue((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? { ...item, status: 'queued', progress: 0, processed }
              : item,
          ),
        );
      } catch (err) {
        setQueue((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? {
                  ...item,
                  status: 'error',
                  progress: 0,
                  errorMsg: err instanceof Error ? err.message : 'Archivo incompatible.',
                }
              : item,
          ),
        );
      }
    }
  };

  const uploadSingleItem = async (item: UploadQueueItem) => {
    if (!item.processed) return;
    const controller = new AbortController();

    setQueue((prev) =>
      prev.map((q) =>
        q.localId === item.localId
          ? { ...q, status: 'uploading', progress: 5, errorMsg: undefined, controller }
          : q,
      ),
    );

    try {
      await uploadProcessedMemoryPhoto({
        slug,
        processed: item.processed,
        participantName: participantName.trim() || 'Invitado',
        caption: item.caption,
        isMinorProtected: item.isMinorProtected,
        consentAccepted: true,
        tableId: ctx?.table?.id ?? null,
        invitationGroupId: ctx?.group?.id ?? null,
        signal: controller.signal,
        onProgress: (pct) => {
          setQueue((prev) =>
            prev.map((q) => (q.localId === item.localId ? { ...q, progress: pct } : q)),
          );
        },
      });

      setQueue((prev) =>
        prev.map((q) => (q.localId === item.localId ? { ...q, status: 'done', progress: 100 } : q)),
      );
    } catch (err) {
      const isCancelled = controller.signal.aborted;
      setQueue((prev) =>
        prev.map((q) =>
          q.localId === item.localId
            ? {
                ...q,
                status: isCancelled ? 'cancelled' : 'error',
                errorMsg: isCancelled
                  ? 'Carga cancelada.'
                  : err instanceof Error
                    ? err.message
                    : 'Error de red al subir la foto.',
              }
            : q,
        ),
      );
    }
  };

  const startQueueUpload = async () => {
    setGlobalError(null);
    if (!consentAccepted) {
      setGlobalError('Acepta el aviso de privacidad y consentimiento antes de enviar tus fotografías.');
      return;
    }

    const readyItems = queue.filter(
      (i) => (i.status === 'queued' || i.status === 'error' || i.status === 'cancelled') && i.processed,
    );
    if (readyItems.length === 0) return;

    setIsSendingQueue(true);
    let cursor = 0;

    const worker = async () => {
      while (cursor < readyItems.length) {
        const nextItem = readyItems[cursor++];
        if (nextItem) {
          await uploadSingleItem(nextItem);
        }
      }
    };

    const workers = Array.from(
      { length: Math.min(MAX_CONCURRENT_UPLOADS, readyItems.length) },
      () => worker(),
    );
    await Promise.all(workers);

    setIsSendingQueue(false);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['memories-portal', slug] }),
      queryClient.invalidateQueries({ queryKey: ['memories-gallery', slug] }),
    ]);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory text-sm text-graphite/60">
        Preparando AUREVIA MEMORIES...
      </div>
    );
  }

  if (error || !ctx?.ok || !ctx.event || !ctx.settings) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-6">
        <div className="max-w-md rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-red-600" />
          <h1 className="font-serif text-2xl text-emeraldDeep">Portal no disponible</h1>
          <p className="mt-2 text-xs text-graphite/70">
            {ctx?.error || (error instanceof Error ? error.message : 'Este evento no está publicado.')}
          </p>
          <Link
            to={`/e/${slug}`}
            className="mt-5 inline-block rounded-full bg-emeraldDeep px-5 py-2 text-xs font-semibold text-white"
          >
            Ir a la invitación
          </Link>
        </div>
      </div>
    );
  }

  const { event, settings } = ctx;
  const publicCamera = (event.published_config ?? {}) as {
    eventDate?: string;
    timezone?: string;
    photoLive?: PhotoLiveSettings;
  };
  const remainingQuota = Math.max(
    0,
    settings.max_photos_per_participant - (ctx.participant_photos_count ?? 0),
  );
  const doneCount = queue.filter((q) => q.status === 'done').length;

  return (
    <div className="min-h-screen pb-16" style={{ backgroundColor: themeColors.bg }}>
      {/* Portada compacta mobile-first */}
      <header
        className="px-4 py-8 text-center text-white shadow-md"
        style={{
          background: `linear-gradient(135deg, ${themeColors.primary} 0%, #0C1713 100%)`,
        }}
      >
        <div className="mx-auto max-w-3xl space-y-2">
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.28em]"
            style={{ color: themeColors.secondary }}
          >
            AUREVIA MEMORIES · {event.title}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl">{settings.welcome_headline}</h1>
          <p className="mx-auto max-w-xl text-xs text-white/80 sm:text-sm">{settings.welcome_subtext}</p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-[11px]">
            {ctx.group && (
              <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                Invitación: {ctx.group.group_name}
              </span>
            )}
            {ctx.table ? (
              <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                Mesa #{ctx.table.table_number} · {ctx.table.table_name}
              </span>
            ) : tableNumberParam && Number.isFinite(tableNumberParam) ? (
              <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                Mesa {tableNumberParam}
              </span>
            ) : null}
            <Link
              to={`/e/${slug}${tokenParam ? `?t=${tokenParam}` : ''}`}
              className="rounded-full border border-white/30 px-3 py-1 hover:bg-white/10"
            >
              Ver invitación →
            </Link>
          </div>
        </div>
      </header>

      {/* Navegación móvil de pestañas */}
      <nav className="sticky top-0 z-30 border-b border-graphite/10 bg-white/95 px-2.5 py-2.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('camera')}
            className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-[11px] font-semibold transition sm:text-xs ${
              activeTab === 'camera'
                ? 'bg-emeraldDeep text-ivory shadow-sm'
                : 'bg-ivory-soft text-graphite/75 hover:text-emeraldDeep'
            }`}
          >
            <Camera className="h-3.5 w-3.5 shrink-0" />
            <span>Cabina</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[11px] font-semibold transition sm:text-xs ${
              activeTab === 'upload'
                ? 'bg-emeraldDeep text-ivory shadow-sm'
                : 'bg-ivory-soft text-graphite/75 hover:text-emeraldDeep'
            }`}
          >
            <Camera className="h-3.5 w-3.5 shrink-0" />
            <span>Subir Fotos</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[11px] font-semibold transition sm:text-xs ${
              activeTab === 'gallery'
                ? 'bg-emeraldDeep text-ivory shadow-sm'
                : 'bg-ivory-soft text-graphite/75 hover:text-emeraldDeep'
            }`}
          >
            <Images className="h-3.5 w-3.5 shrink-0" />
            <span>Galería ({ctx.approved_photos_count ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[11px] font-semibold transition sm:text-xs ${
              activeTab === 'messages'
                ? 'bg-emeraldDeep text-ivory shadow-sm'
                : 'bg-ivory-soft text-graphite/75 hover:text-emeraldDeep'
            }`}
          >
            <BookHeart className="h-3.5 w-3.5 shrink-0" />
            <span>Dedicatorias ({ctx.approved_messages_count ?? 0})</span>
          </button>
        </div>
      </nav>

      {/* Contenido Principal */}
      <main className="mx-auto max-w-3xl px-4 py-6">
        {activeTab === 'camera' && (
          <div className="rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm sm:p-6">
            {!settings.gallery_enabled || !ctx.is_open || ctx.is_album_expired ||
              !isPhotoLiveAvailable(publicCamera.photoLive, publicCamera.eventDate || event.event_date, publicCamera.timezone) ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-900">
                La cabina fotográfica no se encuentra abierta en este momento.
              </div>
            ) : (
              (() => {
                const pub = (event.published_config ?? {}) as {
                  honorees?: string;
                  eventType?: string;
                  photoLive?: PhotoLiveSettings;
                };
                return (
                  <PhotoBoothExperience
                    slug={slug}
                    eventType={pub.eventType || 'wedding'}
                    honorees={pub.honorees || event.title}
                    theme={{
                      primaryColor: themeColors.primary,
                      accentColor: themeColors.secondary,
                    }}
                    customFrames={pub.photoLive?.frames}
                    signedFrameUrls={signedFrameUrls}
                    allowDownloads={settings.allow_guest_downloads && pub.photoLive?.allowDownloads !== false}
                    allowFileFallback={pub.photoLive?.allowFileFallback !== false}
                    moderationRequired={settings.moderation_required}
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
                        participantName: participantName || 'Invitado',
                        caption,
                        consentAccepted: true,
                        tableId: ctx.table?.id ?? null,
                        invitationGroupId: ctx.group?.id ?? null,
                      });
                      await queryClient.invalidateQueries({ queryKey: ['memories-portal', slug] });
                      await queryClient.invalidateQueries({ queryKey: ['memories-gallery', slug] });
                    }}
                  />
                );
              })()
            )}
          </div>
        )}

        {activeTab === 'upload' && (
          <div className="space-y-5">
            {!settings.gallery_enabled || !ctx.is_open || ctx.is_album_expired ? (
              <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-900">
                La recepción de fotografías no se encuentra abierta en este momento.
              </div>
            ) : (
              <>
                <div className="rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif text-xl text-emeraldDeep">Comparte tus fotografías</h2>
                    <span className="rounded-full bg-ivory-soft px-3 py-1 text-[11px] font-medium text-graphite/75">
                      Cupo restante: {remainingQuota} / {settings.max_photos_per_participant} fotos
                    </span>
                  </div>

                  <div className="mt-4">
                    <label className="block text-xs font-medium text-graphite/80">
                      Tu nombre o alias (opcional)
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={participantName}
                      onChange={(e) => setParticipantName(e.target.value)}
                      placeholder="Ej. Laura & Camilo"
                      className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
                    />
                  </div>

                  {/* Botones de captura y galería */}
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-emeraldDeep px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-ivory shadow-sm hover:bg-emeraldDeep-soft"
                    >
                      <Camera className="h-4 w-4" />
                      Capturar Fotografía
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="flex items-center justify-center gap-2 rounded-2xl border border-champagne bg-ivory-soft px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-emeraldDeep hover:bg-champagne-light/40"
                    >
                      <Images className="h-4 w-4" />
                      Elegir de Galería (Múltiple)
                    </button>

                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.heic,.heif"
                      capture="environment"
                      onChange={handleFilesSelected}
                      className="hidden"
                    />
                    <input
                      ref={galleryInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.heic,.heif"
                      multiple
                      onChange={handleFilesSelected}
                      className="hidden"
                    />
                  </div>

                  <p className="mt-2.5 text-[11px] text-graphite/55">
                    Formatos: JPEG, PNG, WebP o HEIC (iPhone). Se eliminan coordenadas GPS y metadatos EXIF
                    automáticamente antes de subir. No se admiten videos.
                  </p>
                </div>

                {/* Cola de vista previa y progreso */}
                {queue.length > 0 && (
                  <div className="space-y-4 rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-lg text-emeraldDeep">
                        Vista previa ({queue.length})
                      </h3>
                      {doneCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {doneCount} recibida(s)
                        </span>
                      )}
                    </div>

                    <div className="space-y-3">
                      {queue.map((item) => (
                        <div
                          key={item.localId}
                          className="flex flex-col gap-3 rounded-2xl border border-graphite/10 bg-ivory-soft/60 p-3 sm:flex-row sm:items-center"
                        >
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-ivory-muted">
                            {item.processed?.previewUrl ? (
                              <img
                                src={item.processed.previewUrl}
                                alt={item.file.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[10px] text-graphite/50">
                                Procesando...
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-xs font-semibold text-graphite">
                                {item.file.name}
                              </p>
                              <span className="text-[11px] text-graphite/55">
                                {item.processed
                                  ? `${item.processed.width}×${item.processed.height} · ${formatBytes(item.processed.originalFile.size)}`
                                  : formatBytes(item.file.size)}
                              </span>
                            </div>

                            {item.status !== 'done' && (
                              <div className="flex flex-wrap gap-2">
                                <input
                                  type="text"
                                  maxLength={140}
                                  value={item.caption}
                                  disabled={item.status === 'uploading'}
                                  onChange={(e) =>
                                    setQueue((prev) =>
                                      prev.map((q) =>
                                        q.localId === item.localId ? { ...q, caption: e.target.value } : q,
                                      ),
                                    )
                                  }
                                  placeholder="Comentario breve opcional..."
                                  className="flex-1 rounded-lg border border-graphite/15 bg-white px-2.5 py-1 text-xs focus:outline-none"
                                />
                                <label className="inline-flex items-center gap-1 text-[11px] text-graphite/75">
                                  <input
                                    type="checkbox"
                                    checked={item.isMinorProtected}
                                    disabled={item.status === 'uploading'}
                                    onChange={(e) =>
                                      setQueue((prev) =>
                                        prev.map((q) =>
                                          q.localId === item.localId
                                            ? { ...q, isMinorProtected: e.target.checked }
                                            : q,
                                        ),
                                      )
                                    }
                                    className="accent-emeraldDeep"
                                  />
                                  Incluye menores
                                </label>
                              </div>
                            )}

                            {item.status === 'uploading' && (
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-champagne-light">
                                <div
                                  className="h-full bg-emeraldDeep transition-all"
                                  style={{ width: `${item.progress}%` }}
                                />
                              </div>
                            )}

                            {item.status === 'done' && (
                              <p className="text-xs font-medium text-emerald-700">
                                ✓ Recibida correctamente{' '}
                                {settings.moderation_required ? '(en moderación)' : '(publicada)'}
                              </p>
                            )}

                            {(item.status === 'error' || item.status === 'cancelled') && (
                              <p className="text-xs text-red-700">{item.errorMsg}</p>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.status === 'uploading' && (
                              <button
                                type="button"
                                onClick={() => item.controller?.abort()}
                                className="rounded-full border border-red-200 px-3 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                              >
                                Cancelar
                              </button>
                            )}

                            {(item.status === 'error' || item.status === 'cancelled') && item.processed && (
                              <button
                                type="button"
                                onClick={() => void uploadSingleItem(item)}
                                className="inline-flex items-center gap-1 rounded-full bg-champagne px-3 py-1 text-[11px] font-medium text-white"
                              >
                                <RefreshCw className="h-3 w-3" />
                                Reintentar
                              </button>
                            )}

                            {item.status !== 'uploading' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setQueue((prev) => prev.filter((q) => q.localId !== item.localId))
                                }
                                className="rounded-full p-1 text-graphite/50 hover:bg-ivory-muted hover:text-graphite"
                                title="Quitar de la cola"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Consentimiento obligatorio */}
                    <label className="flex items-start gap-2 rounded-2xl border border-champagne/35 bg-ivory-soft p-3.5 text-xs text-graphite/80">
                      <input
                        type="checkbox"
                        checked={consentAccepted}
                        onChange={(e) => setConsentAccepted(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-emeraldDeep"
                      />
                      <span>{settings.privacy_notice}</span>
                    </label>

                    {globalError && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                        {globalError}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={
                        isSendingQueue ||
                        !queue.some(
                          (q) =>
                            (q.status === 'queued' || q.status === 'error' || q.status === 'cancelled') &&
                            q.processed,
                        )
                      }
                      onClick={() => void startQueueUpload()}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emeraldDeep px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ivory shadow-sm hover:bg-emeraldDeep-soft disabled:opacity-50"
                    >
                      <Upload className="h-4 w-4" />
                      {isSendingQueue ? 'Subiendo recuerdos...' : 'Enviar Fotografías'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'gallery' && (
          <CollaborativeGallerySection
            eventId={event.id}
            slug={slug}
            allowTableFilter={settings.allow_table_filter}
            allowGuestDownloads={settings.allow_guest_downloads}
            tables={ctx.tables ?? []}
          />
        )}

        {activeTab === 'messages' && (
          <GuestbookSection
            eventId={event.id}
            slug={slug}
            defaultAuthorName={ctx.group?.group_name ?? ''}
            tableId={ctx.table?.id ?? null}
            invitationGroupId={ctx.group?.id ?? null}
            privacyNotice={settings.privacy_notice}
            moderationRequired={settings.moderation_required}
            isClosed={!settings.guestbook_enabled || !ctx.is_open || Boolean(ctx.is_album_expired)}
          />
        )}
      </main>
    </div>
  );
}
