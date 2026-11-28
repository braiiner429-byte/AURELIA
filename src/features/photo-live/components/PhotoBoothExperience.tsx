import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CloudOff, Images, RefreshCw } from 'lucide-react';
import { CameraCapture } from './CameraCapture';
import { PhotoPreview } from './PhotoPreview';
import { getDefaultFramesForEvent } from '@/features/photo-live/defaultFrames';
import {
  enqueueOfflinePhoto,
  listOfflinePhotos,
  removeOfflinePhoto,
  type PendingOfflinePhoto,
} from '@/features/photo-live/offlinePhotoQueue';
import {
  composeFramedPhoto,
  type ComposedPhotoResult,
} from '@/features/photo-live/photoComposer';
import type { PhotoFrameDefinition } from '@/features/photo-live/types';

interface PhotoBoothExperienceProps {
  slug: string;
  eventType: string;
  honorees: string;
  monogram?: string;
  subtitleDate?: string;
  theme: { primaryColor: string; accentColor: string };
  customFrames?: PhotoFrameDefinition[];
  signedFrameUrls?: Record<string, string>;
  allowDownloads?: boolean;
  moderationRequired?: boolean;
  maxResolutionPx?: number;
  allowFileFallback?: boolean;
  mode?: 'inline' | 'modal';
  onClose?: () => void;
  onOpenGallery?: () => void;
  /** En eventos reales sube a Supabase Memories; en demos guarda en sesión aislada */
  onUploadReadyPhoto: (
    composed: ComposedPhotoResult,
    caption: string,
    frame?: PhotoFrameDefinition,
    onProgress?: (pct: number) => void,
  ) => Promise<void>;
}

export function PhotoBoothExperience({
  slug,
  eventType,
  honorees,
  monogram,
  subtitleDate,
  theme,
  customFrames,
  signedFrameUrls = {},
  allowDownloads = true,
  moderationRequired = true,
  maxResolutionPx = 1920,
  allowFileFallback = true,
  mode = 'inline',
  onClose,
  onOpenGallery,
  onUploadReadyPhoto,
}: PhotoBoothExperienceProps) {
  const frames = useMemo(() => {
    const activeCustom = (customFrames ?? []).filter((f) => f.active);
    if (activeCustom.length > 0) return activeCustom;
    return getDefaultFramesForEvent(eventType, honorees, {
      monogram,
      subtitleDate,
      primaryColor: theme.primaryColor,
      accentColor: theme.accentColor,
    });
  }, [customFrames, eventType, honorees, monogram, subtitleDate, theme.primaryColor, theme.accentColor]);

  const defaultFrame = useMemo(
    () => frames.find((f) => f.isDefault) ?? frames[0],
    [frames],
  );

  const [selectedFrame, setSelectedFrame] = useState<PhotoFrameDefinition>(defaultFrame);
  const [rawBlob, setRawBlob] = useState<Blob | null>(null);
  const [wasFrontMirror, setWasFrontMirror] = useState(false);
  const [composed, setComposed] = useState<ComposedPhotoResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState<
    'idle' | 'preparing' | 'saving' | 'sent_pending' | 'published' | 'error'
  >('idle');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [offlineQueue, setOfflineQueue] = useState<PendingOfflinePhoto[]>([]);

  useEffect(() => {
    setSelectedFrame(defaultFrame);
  }, [defaultFrame]);

  useEffect(() => {
    void listOfflinePhotos(slug).then(setOfflineQueue);
  }, [slug]);

  useEffect(() => {
    return () => {
      if (composed?.previewUrl) URL.revokeObjectURL(composed.previewUrl);
    };
  }, [composed]);

  const runComposition = async (
    blob: Blob,
    frame: PhotoFrameDefinition,
    mirror: boolean,
    zoom = 1,
    offsetX = 0,
    offsetY = 0,
  ) => {
    const frameUrl = frame.storagePath ? signedFrameUrls[frame.storagePath] : undefined;
    const res = await composeFramedPhoto({
      source: blob,
      frame,
      framePngUrl: frameUrl,
      theme,
      mirrorSourceHorizontally: mirror,
      zoom,
      offsetX,
      offsetY,
      maxResolutionPx,
    });
    setComposed((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return res;
    });
  };

  const handleCaptured = async (blob: Blob, mirror: boolean) => {
    setStatusMsg(null);
    setUploadStage('preparing');
    setUploadProgress(20);
    setRawBlob(blob);
    setWasFrontMirror(mirror);
    await runComposition(blob, selectedFrame, mirror);
    setUploadStage('idle');
    setUploadProgress(0);
  };

  const handleConfirmSend = async (caption: string) => {
    if (!composed) return;
    setSubmitting(true);
    setUploadStage('saving');
    setUploadProgress(15);
    setStatusMsg('Preparando fotografía y verificando almacenamiento...');
    try {
      await onUploadReadyPhoto(composed, caption, selectedFrame, (pct) => {
        setUploadProgress(pct);
        if (pct >= 35 && pct < 100) {
          setStatusMsg('Guardando fotografía en el álbum privado...');
        }
      });
      setComposed(null);
      setRawBlob(null);
      setUploadProgress(100);
      setUploadStage(moderationRequired ? 'sent_pending' : 'published');
      setStatusMsg(
        moderationRequired
          ? 'Enviada para aprobación de los anfitriones.'
          : 'Publicada en la galería del evento.',
      );
    } catch (err) {
      setUploadStage('error');
      setUploadProgress(0);
      const pending: PendingOfflinePhoto = {
        id: `off-${Date.now()}`,
        slug,
        participantName: 'Invitado',
        caption,
        sha256: composed.sha256,
        width: composed.width,
        height: composed.height,
        thumbWidth: composed.thumbWidth,
        thumbHeight: composed.thumbHeight,
        finalBlob: composed.finalFile,
        thumbBlob: composed.thumbFile,
        createdAt: Date.now(),
      };
      await enqueueOfflinePhoto(pending);
      setOfflineQueue(await listOfflinePhotos(slug));
      setComposed(null);
      setRawBlob(null);
      setStatusMsg(
        err instanceof Error
          ? `${err.message} Guardada en este dispositivo para reintentar.`
          : 'Error de conexión. Guardada en este dispositivo para reintentar.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const retryOfflineItem = async (item: PendingOfflinePhoto) => {
    setSubmitting(true);
    try {
      const retryComposed: ComposedPhotoResult = {
        finalFile: new File([item.finalBlob], `retry-${item.id}.jpg`, { type: 'image/jpeg' }),
        thumbFile: new File([item.thumbBlob], `retry-t-${item.id}.webp`, { type: 'image/webp' }),
        previewUrl: '',
        width: item.width,
        height: item.height,
        thumbWidth: item.thumbWidth,
        thumbHeight: item.thumbHeight,
        sha256: item.sha256,
      };
      await onUploadReadyPhoto(retryComposed, item.caption);
      await removeOfflinePhoto(item.id);
      setOfflineQueue(await listOfflinePhotos(slug));
      setStatusMsg('Fotografía pendiente publicada.');
    } catch {
      setStatusMsg('Sin conexión estable para reintentar.');
    } finally {
      setSubmitting(false);
    }
  };

  const innerContent = (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      {/* Parte superior minimalista */}
      <div className="flex items-center justify-between gap-3">
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Regresar</span>
          </button>
        ) : (
          <span className="w-20" />
        )}

        <div className="min-w-0 text-center">
          <p className="truncate font-serif text-base font-semibold text-[#FAF8F3]">
            {honorees}
          </p>
        </div>

        {onOpenGallery ? (
          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            <Images className="h-4 w-4 text-[#D4AF37]" />
            <span>Galería</span>
          </button>
        ) : (
          <span className="w-20" />
        )}
      </div>

      {statusMsg && (
        <div
          className={`space-y-2 rounded-2xl border px-4 py-2.5 text-center text-xs font-medium ${
            uploadStage === 'error'
              ? 'border-rose-400/60 bg-rose-950/70 text-rose-100'
              : 'border-[#D4AF37]/50 bg-black/50 text-[#FAF8F3]'
          }`}
        >
          <p>{statusMsg}</p>
          {submitting && uploadProgress > 0 && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#D4AF37] transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>
      )}

      {offlineQueue.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/50 bg-amber-950/70 px-4 py-2.5 text-xs text-amber-100">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CloudOff className="h-4 w-4" />
            {offlineQueue.length} pendiente(s) por subir
          </span>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void retryOfflineItem(offlineQueue[0])}
            className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-bold text-[#14261F]"
          >
            <RefreshCw className="h-3 w-3" />
            Reintentar
          </button>
        </div>
      )}

      {!composed ? (
        <CameraCapture
          frames={frames}
          frame={selectedFrame}
          framePngUrl={selectedFrame.storagePath ? signedFrameUrls[selectedFrame.storagePath] : undefined}
          signedFrameUrls={signedFrameUrls}
          theme={theme}
          allowFileFallback={allowFileFallback}
          dark
          onSelectFrame={(f) => setSelectedFrame(f)}
          onCaptured={(blob, mirror) => void handleCaptured(blob, mirror)}
        />
      ) : (
        <PhotoPreview
          composed={composed}
          frames={frames}
          selectedFrame={selectedFrame}
          signedFrameUrls={signedFrameUrls}
          theme={theme}
          allowDownloads={allowDownloads}
          moderationRequired={moderationRequired}
          isSubmitting={submitting}
          dark
          onChangeFrame={(f) => {
            setSelectedFrame(f);
            if (rawBlob) void runComposition(rawBlob, f, wasFrontMirror);
          }}
          onAdjustTransform={(z, ox, oy) => {
            if (rawBlob) void runComposition(rawBlob, selectedFrame, wasFrontMirror, z, ox, oy);
          }}
          onRetake={() => {
            setComposed(null);
            setRawBlob(null);
          }}
          onConfirmSend={(cap) => void handleConfirmSend(cap)}
        />
      )}
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        className="fixed inset-0 z-50 overflow-y-auto bg-[#0B1411]/95 px-4 py-4 backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-label="Cámara de recuerdos"
      >
        {innerContent}
      </div>
    );
  }

  return (
    <div className="rounded-[2rem] border border-[#B99A61]/30 bg-[#0F201B] p-4 shadow-xl sm:p-6">
      {innerContent}
    </div>
  );
}
