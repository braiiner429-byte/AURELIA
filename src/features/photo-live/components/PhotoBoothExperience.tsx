import { useEffect, useMemo, useState } from 'react';
import { CloudOff, RefreshCw, Sparkles } from 'lucide-react';
import { CameraCapture } from './CameraCapture';
import { FrameSelector } from './FrameOverlay';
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
  theme: { primaryColor: string; accentColor: string };
  customFrames?: PhotoFrameDefinition[];
  signedFrameUrls?: Record<string, string>;
  allowDownloads?: boolean;
  moderationRequired?: boolean;
  /** En eventos reales sube a Supabase Memories; en demos guarda en sesión aislada */
  onUploadReadyPhoto: (composed: ComposedPhotoResult, caption: string) => Promise<void>;
}

export function PhotoBoothExperience({
  slug,
  eventType,
  honorees,
  theme,
  customFrames,
  signedFrameUrls = {},
  allowDownloads = true,
  moderationRequired = true,
  onUploadReadyPhoto,
}: PhotoBoothExperienceProps) {
  const frames = useMemo(() => {
    const activeCustom = (customFrames ?? []).filter((f) => f.active);
    if (activeCustom.length > 0) return activeCustom;
    return getDefaultFramesForEvent(eventType, honorees);
  }, [customFrames, eventType, honorees]);

  const [selectedFrame, setSelectedFrame] = useState<PhotoFrameDefinition>(frames[0]);
  const [rawBlob, setRawBlob] = useState<Blob | null>(null);
  const [wasFrontMirror, setWasFrontMirror] = useState(false);
  const [composed, setComposed] = useState<ComposedPhotoResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [offlineQueue, setOfflineQueue] = useState<PendingOfflinePhoto[]>([]);

  useEffect(() => {
    setSelectedFrame(frames[0]);
  }, [frames]);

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
    });
    setComposed((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return res;
    });
  };

  const handleCaptured = async (blob: Blob, mirror: boolean) => {
    setStatusMsg(null);
    setRawBlob(blob);
    setWasFrontMirror(mirror);
    await runComposition(blob, selectedFrame, mirror);
  };

  const handleConfirmSend = async (caption: string) => {
    if (!composed) return;
    setSubmitting(true);
    setStatusMsg(null);
    try {
      await onUploadReadyPhoto(composed, caption);
      setComposed(null);
      setRawBlob(null);
      setStatusMsg(
        moderationRequired
          ? '¡Fotografía enviada! Quedó en revisión de los anfitriones antes de aparecer en la galería.'
          : '¡Fotografía compartida en la galería en vivo!',
      );
    } catch (err) {
      // Guardar temporalmente en IndexedDB si falla la conexión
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
      const list = await listOfflinePhotos(slug);
      setOfflineQueue(list);
      setComposed(null);
      setRawBlob(null);
      setStatusMsg(
        err instanceof Error
          ? `${err.message} Guardamos tu foto temporalmente en este dispositivo para reintentar.`
          : 'Sin conexión estable. Tu foto aún no está en la nube; guardada temporalmente para reintentar.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const retryOfflineItem = async (item: PendingOfflinePhoto) => {
    setSubmitting(true);
    try {
      const fakeComposed: ComposedPhotoResult = {
        finalFile: new File([item.finalBlob], `retry-${item.id}.jpg`, { type: 'image/jpeg' }),
        thumbFile: new File([item.thumbBlob], `retry-t-${item.id}.webp`, { type: 'image/webp' }),
        previewUrl: '',
        width: item.width,
        height: item.height,
        thumbWidth: item.thumbWidth,
        thumbHeight: item.thumbHeight,
        sha256: item.sha256,
      };
      await onUploadReadyPhoto(fakeComposed, item.caption);
      await removeOfflinePhoto(item.id);
      setOfflineQueue(await listOfflinePhotos(slug));
      setStatusMsg('Fotografía pendiente subida correctamente a la nube.');
    } catch {
      setStatusMsg('Aún no hay conexión estable para completar la subida.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#826735]">
            <Sparkles className="h-3.5 w-3.5" /> Cabina Fotográfica
          </p>
          <h3 className="font-serif text-2xl font-semibold text-[#193B32]">
            Captura con marco del evento
          </h3>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-2xl border border-[#B99A61]/50 bg-[#FAF8F3] px-4 py-3 text-xs font-semibold text-[#193B32]">
          {statusMsg}
        </div>
      )}

      {offlineQueue.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <p className="flex items-center gap-1.5 font-bold">
            <CloudOff className="h-4 w-4" />
            {offlineQueue.length} fotografía(s) aún no guardada(s) en la nube
          </p>
          <div className="flex flex-wrap gap-2">
            {offlineQueue.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={submitting}
                onClick={() => void retryOfflineItem(item)}
                className="inline-flex items-center gap-1 rounded-full bg-amber-900 px-3 py-1 text-[11px] font-semibold text-white"
              >
                <RefreshCw className="h-3 w-3" />
                Reintentar subida
              </button>
            ))}
          </div>
        </div>
      )}

      {!composed ? (
        <div className="space-y-4">
          <FrameSelector
            frames={frames}
            selectedId={selectedFrame.id}
            onSelect={(f) => setSelectedFrame(f)}
          />
          <CameraCapture
            frame={selectedFrame}
            framePngUrl={selectedFrame.storagePath ? signedFrameUrls[selectedFrame.storagePath] : undefined}
            theme={theme}
            onCaptured={(blob, mirror) => void handleCaptured(blob, mirror)}
          />
        </div>
      ) : (
        <PhotoPreview
          composed={composed}
          frames={frames}
          selectedFrame={selectedFrame}
          allowDownloads={allowDownloads}
          moderationRequired={moderationRequired}
          isSubmitting={submitting}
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
}
