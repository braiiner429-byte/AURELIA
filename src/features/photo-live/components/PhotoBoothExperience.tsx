import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, CloudOff, Images, RefreshCw } from 'lucide-react';
import { CameraCapture } from './CameraCapture';
import { PhotoPreview } from './PhotoPreview';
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
import {
  buildSocialKitFrames,
  getRequiredSlotCount,
  type SocialKitPhotoFormat,
} from '@/features/photo-live/socialFrameKit';
import type { PhotoFrameDefinition } from '@/features/photo-live/types';

interface CapturedSlot {
  blob: Blob;
  previewUrl: string;
  mirror: boolean;
  zoom: number;
  offsetX: number;
  offsetY: number;
}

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
  /** En pantallas móviles (< 768px) ocupa 100dvh completo con safe-area para evitar scroll incómodo */
  mobileFullscreen?: boolean;
  /** Contenido opcional compacto bajo la barra superior (ej. selector rápido de momentos) */
  headerExtra?: ReactNode;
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
  honorees,
  theme,
  customFrames,
  signedFrameUrls = {},
  allowDownloads = true,
  moderationRequired = true,
  maxResolutionPx = 1920,
  allowFileFallback = true,
  mode = 'inline',
  mobileFullscreen = false,
  headerExtra,
  onClose,
  onOpenGallery,
  onUploadReadyPhoto,
}: PhotoBoothExperienceProps) {
  const [activeFormat, setActiveFormat] = useState<SocialKitPhotoFormat>('vertical_9_16');

  // Colección oficial de 14 marcos PNG + "Sin marco", respetando overrides guardados por ID estable
  // y preservando marcos personalizados/históricos del evento.
  const resolveFramesForFormat = useCallback(
    (format: SocialKitPhotoFormat): PhotoFrameDefinition[] => {
      const kitFrames = buildSocialKitFrames(format, honorees, {
        primaryColor: theme.primaryColor,
        accentColor: theme.accentColor,
        includeNoFrame: true,
      });
      const customList = customFrames ?? [];
      if (customList.length === 0) return kitFrames;

      const customById = new Map(customList.map((f) => [f.id, f]));
      const mergedKit = kitFrames
        .map((kit) => {
          if (kit.isFrameless) return kit;
          const saved = customById.get(kit.id);
          if (!saved) return kit;
          return {
            ...kit,
            active: saved.active,
            isDefault: saved.isDefault,
            editableText: saved.editableText || kit.editableText,
          };
        })
        .filter((f) => f.active);

      const kitIds = new Set(kitFrames.map((f) => f.id));
      const uniqueCustom = customList
        .filter((f) => f.active && !kitIds.has(f.id))
        .map((f, idx) => ({ ...f, order: mergedKit.length + idx + 1 }));
      return [...mergedKit, ...uniqueCustom];
    },
    [customFrames, honorees, theme.primaryColor, theme.accentColor],
  );

  const frames = useMemo(
    () => resolveFramesForFormat(activeFormat),
    [activeFormat, resolveFramesForFormat],
  );

  const [selectedFrameId, setSelectedFrameId] = useState<string>(() => {
    const def = frames.find((f) => f.isDefault) ?? frames[0];
    return def.id;
  });

  // Resolución estricta por ID estable (un cambio de orden nunca reasigna marcos)
  const selectedFrame = useMemo(
    () =>
      frames.find((f) => f.id === selectedFrameId) ??
      frames.find((f) => f.isDefault) ??
      frames[0],
    [frames, selectedFrameId],
  );

  const [slots, setSlots] = useState<Array<CapturedSlot | null>>([]);
  const slotsRef = useRef<Array<CapturedSlot | null>>([]);
  const [activeSlotIndex, setActiveSlotIndex] = useState(0);
  const [composed, setComposed] = useState<ComposedPhotoResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState<
    'idle' | 'preparing' | 'saving' | 'sent_pending' | 'published' | 'error'
  >('idle');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [offlineQueue, setOfflineQueue] = useState<PendingOfflinePhoto[]>([]);

  useEffect(() => {
    slotsRef.current = slots;
  }, [slots]);

  useEffect(() => {
    void listOfflinePhotos(slug).then(setOfflineQueue);
  }, [slug]);

  useEffect(() => {
    return () => {
      slotsRef.current.forEach((slot) => {
        if (slot?.previewUrl) URL.revokeObjectURL(slot.previewUrl);
      });
    };
  }, []);

  useEffect(() => {
    return () => {
      if (composed?.previewUrl) URL.revokeObjectURL(composed.previewUrl);
    };
  }, [composed]);

  const clearAllSlots = useCallback(() => {
    setSlots((prev) => {
      prev.forEach((s) => {
        if (s?.previewUrl) URL.revokeObjectURL(s.previewUrl);
      });
      return [];
    });
    setActiveSlotIndex(0);
  }, []);

  const runComposition = useCallback(
    async (nextSlots: Array<CapturedSlot | null>, frame: PhotoFrameDefinition) => {
      const required = getRequiredSlotCount(frame);
      const validSlots = nextSlots.slice(0, required);
      if (validSlots.length < required || validSlots.some((s) => !s)) {
        setComposed(null);
        return false;
      }

      const frameUrl = frame.storagePath ? signedFrameUrls[frame.storagePath] : undefined;
      try {
        const res = await composeFramedPhoto({
          sources: validSlots.map((s) => ({
            source: s!.blob,
            mirrorSourceHorizontally: s!.mirror,
            zoom: s!.zoom,
            offsetX: s!.offsetX,
            offsetY: s!.offsetY,
          })),
          frame,
          framePngUrl: frameUrl,
          theme,
          maxResolutionPx,
        });
        setComposed((prev) => {
          if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
          return res;
        });
        return true;
      } catch (err) {
        setStatusMsg(
          err instanceof Error ? err.message : 'No fue posible componer la fotografía.',
        );
        return false;
      }
    },
    [maxResolutionPx, signedFrameUrls, theme],
  );

  const findNextEmptySlot = (list: Array<CapturedSlot | null>, required: number): number => {
    for (let i = 0; i < required; i += 1) {
      if (!list[i]) return i;
    }
    return Math.min(required - 1, Math.max(0, list.length - 1));
  };

  const handleCaptured = async (blob: Blob, mirror: boolean) => {
    setStatusMsg(null);
    const required = getRequiredSlotCount(selectedFrame);
    const nextSlots = [...slots];
    const targetIdx = Math.min(activeSlotIndex, required - 1);
    const prevSlot = nextSlots[targetIdx];
    if (prevSlot?.previewUrl) URL.revokeObjectURL(prevSlot.previewUrl);

    nextSlots[targetIdx] = {
      blob,
      previewUrl: URL.createObjectURL(blob),
      mirror,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    };
    setSlots(nextSlots);

    const filled = nextSlots.slice(0, required).filter(Boolean).length;
    if (filled >= required) {
      setUploadStage('preparing');
      await runComposition(nextSlots, selectedFrame);
      setUploadStage('idle');
    } else {
      setActiveSlotIndex(findNextEmptySlot(nextSlots, required));
    }
  };

  const handleFilesPicked = async (files: File[]) => {
    setStatusMsg(null);
    const required = getRequiredSlotCount(selectedFrame);
    const nextSlots = [...slots];
    let cursor = Math.min(activeSlotIndex, required - 1);

    for (const file of files.slice(0, required)) {
      if (cursor >= required) break;
      const prevSlot = nextSlots[cursor];
      if (prevSlot?.previewUrl) URL.revokeObjectURL(prevSlot.previewUrl);
      nextSlots[cursor] = {
        blob: file,
        previewUrl: URL.createObjectURL(file),
        mirror: false,
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
      };
      cursor = findNextEmptySlot(nextSlots, required);
    }

    setSlots(nextSlots);
    const filled = nextSlots.slice(0, required).filter(Boolean).length;
    if (filled >= required) {
      setUploadStage('preparing');
      await runComposition(nextSlots, selectedFrame);
      setUploadStage('idle');
    } else {
      setActiveSlotIndex(findNextEmptySlot(nextSlots, required));
    }
  };

  const handleSelectFrame = (nextFrame: PhotoFrameDefinition) => {
    setSelectedFrameId(nextFrame.id);
    setStatusMsg(null);
    const nextRequired = getRequiredSlotCount(nextFrame);
    const filled = slots.slice(0, nextRequired).filter(Boolean).length;

    if (composed) {
      if (filled >= nextRequired) {
        void runComposition(slots, nextFrame);
      } else {
        // Conserva las fotos ya capturadas y vuelve a cámara para completar las faltantes
        setComposed(null);
        setActiveSlotIndex(findNextEmptySlot(slots, nextRequired));
        setStatusMsg(
          `Este marco necesita ${nextRequired} fotos. Conservamos tus ${filled} toma(s) para que completes las faltantes.`,
        );
      }
    } else {
      setActiveSlotIndex((prev) =>
        prev < nextRequired ? prev : findNextEmptySlot(slots, nextRequired),
      );
    }
  };

  const handleChangeFormat = (nextFormat: SocialKitPhotoFormat) => {
    if (nextFormat === activeFormat) return;
    setActiveFormat(nextFormat);

    // Reconstruye el marco equivalente por ID estable preservando overrides de Studio sin perder fotos
    const nextFrames = resolveFramesForFormat(nextFormat);
    const matchedFrame =
      nextFrames.find((f) => f.id === selectedFrame.id) ??
      nextFrames.find((f) => f.isDefault) ??
      nextFrames[0];

    if (composed) {
      void runComposition(slots, matchedFrame);
    }
  };

  const handleAdjustTransform = (
    zoom: number,
    offsetX: number,
    offsetY: number,
    slotIndex = 0,
  ) => {
    const nextSlots = slots.map((s, idx) =>
      idx === slotIndex && s ? { ...s, zoom, offsetX, offsetY } : s,
    );
    setSlots(nextSlots);
    void runComposition(nextSlots, selectedFrame);
  };

  const handleReplaceSlotFile = (slotIndex: number, file: File) => {
    const nextSlots = [...slots];
    const prevSlot = nextSlots[slotIndex];
    if (prevSlot?.previewUrl) URL.revokeObjectURL(prevSlot.previewUrl);
    nextSlots[slotIndex] = {
      blob: file,
      previewUrl: URL.createObjectURL(file),
      mirror: false,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    };
    setSlots(nextSlots);
    void runComposition(nextSlots, selectedFrame);
  };

  const handleClearSlot = (slotIndex: number) => {
    const nextSlots = [...slots];
    const prevSlot = nextSlots[slotIndex];
    if (prevSlot?.previewUrl) URL.revokeObjectURL(prevSlot.previewUrl);
    nextSlots[slotIndex] = null;
    setSlots(nextSlots);
    setActiveSlotIndex(slotIndex);
    setComposed(null);
  };

  const handleConfirmSend = async (caption: string) => {
    const required = getRequiredSlotCount(selectedFrame);
    const filled = slots.slice(0, required).filter(Boolean).length;
    if (!composed || filled < required) {
      setStatusMsg(
        `Completa las ${required} fotografías requeridas antes de compartir.`,
      );
      return;
    }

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
      clearAllSlots();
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
      clearAllSlots();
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

  const useMobileStudio = mode === 'modal' || mobileFullscreen;

  useEffect(() => {
    if (!useMobileStudio || typeof window === 'undefined') return;
    const shouldLock = mode === 'modal' || window.innerWidth < 768;
    if (!shouldLock) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mode, useMobileStudio]);

  const innerContent = (
    <div
      className={`mx-auto flex w-full max-w-xl flex-col ${
        useMobileStudio
          ? 'h-full min-h-0 gap-2 md:h-auto md:gap-4'
          : 'gap-4'
      }`}
    >
      {/* Barra superior minimalista: en móvil integra el selector 9:16 / 3:4 para liberar alto al visor */}
      <div className="flex shrink-0 items-center justify-between gap-2">
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 text-[11px] font-medium text-white transition hover:bg-white/20 sm:h-10 sm:gap-1.5 sm:px-3.5 sm:text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Volver</span>
          </button>
        ) : (
          <span className="w-16 shrink-0 sm:w-20" />
        )}

        <div className="flex min-w-0 flex-1 items-center justify-center">
          {useMobileStudio && (
            <div
              role="group"
              aria-label="Formato de fotografía"
              className="inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-white/5 p-0.5 text-[11px] md:hidden"
            >
              <button
                type="button"
                onClick={() => handleChangeFormat('vertical_9_16')}
                aria-pressed={activeFormat === 'vertical_9_16'}
                className={`rounded-full px-2.5 py-1 font-semibold transition ${
                  activeFormat === 'vertical_9_16'
                    ? 'bg-[#D9B66F] text-[#141210]'
                    : 'text-white/80'
                }`}
              >
                9:16
              </button>
              <button
                type="button"
                onClick={() => handleChangeFormat('portrait_3_4')}
                aria-pressed={activeFormat === 'portrait_3_4'}
                className={`rounded-full px-2.5 py-1 font-semibold transition ${
                  activeFormat === 'portrait_3_4'
                    ? 'bg-[#D9B66F] text-[#141210]'
                    : 'text-white/80'
                }`}
              >
                3:4
              </button>
            </div>
          )}
          <p
            className={`truncate font-serif text-base font-semibold text-[#FAF8F3] ${
              useMobileStudio ? 'hidden md:block' : 'block'
            }`}
          >
            {honorees}
          </p>
        </div>

        {onOpenGallery ? (
          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 text-[11px] font-medium text-white transition hover:bg-white/20 sm:h-10 sm:gap-1.5 sm:px-3.5 sm:text-xs"
          >
            <Images className="h-3.5 w-3.5 text-[#D4AF37] sm:h-4 sm:w-4" />
            <span>Galería</span>
          </button>
        ) : (
          <span className="w-16 shrink-0 sm:w-20" />
        )}
      </div>

      {headerExtra && <div className="shrink-0">{headerExtra}</div>}

      {statusMsg && (
        <div
          className={`shrink-0 space-y-1.5 rounded-xl border px-3 py-2 text-center text-[11px] font-medium sm:rounded-2xl sm:px-4 sm:py-2.5 sm:text-xs ${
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
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/50 bg-amber-950/70 px-3 py-2 text-[11px] text-amber-100 sm:rounded-2xl sm:px-4 sm:py-2.5 sm:text-xs">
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
          activeFormat={activeFormat}
          onChangeFormat={handleChangeFormat}
          hideFormatToggleOnMobile={useMobileStudio}
          fullHeight={useMobileStudio}
          capturedSlots={slots.map((s) => (s ? { previewUrl: s.previewUrl } : null))}
          activeSlotIndex={activeSlotIndex}
          onSelectSlot={(idx) => setActiveSlotIndex(idx)}
          onClearSlot={handleClearSlot}
          onReviewReady={() => void runComposition(slots, selectedFrame)}
          onSelectFrame={handleSelectFrame}
          onCaptured={(blob, mirror) => void handleCaptured(blob, mirror)}
          onFilesPicked={(files) => void handleFilesPicked(files)}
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
          activeFormat={activeFormat}
          onChangeFormat={handleChangeFormat}
          hideFormatToggleOnMobile={useMobileStudio}
          fullHeight={useMobileStudio}
          slotTransforms={slots.map((s) =>
            s
              ? { zoom: s.zoom, offsetX: s.offsetX, offsetY: s.offsetY }
              : { zoom: 1, offsetX: 0, offsetY: 0 },
          )}
          onChangeFrame={handleSelectFrame}
          onAdjustTransform={handleAdjustTransform}
          onReplaceSlotCamera={(slotIdx) => {
            setActiveSlotIndex(slotIdx);
            setComposed(null);
          }}
          onReplaceSlotFile={handleReplaceSlotFile}
          onRetake={() => {
            setComposed(null);
            clearAllSlots();
            setStatusMsg(null);
          }}
          onConfirmSend={(caption) => void handleConfirmSend(caption)}
        />
      )}
    </div>
  );

  if (mode === 'modal') {
    return (
      <div className="fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-[#0B100E] px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-0 backdrop-blur-md md:overflow-y-auto md:px-4 md:py-6">
        {innerContent}
      </div>
    );
  }

  return (
    <div
      className={
        mobileFullscreen
          ? 'max-md:fixed max-md:inset-0 max-md:z-50 max-md:flex max-md:h-[100dvh] max-md:flex-col max-md:overflow-hidden max-md:rounded-none max-md:border-0 max-md:bg-[#0B100E] max-md:px-3 max-md:pt-[max(0.5rem,env(safe-area-inset-top))] max-md:pb-0 md:rounded-[2rem] md:border md:border-white/10 md:bg-[#121C19] md:px-6 md:py-6 md:shadow-2xl'
          : 'rounded-[2rem] border border-white/10 bg-[#121C19] px-4 py-6 shadow-2xl sm:px-6'
      }
    >
      {innerContent}
    </div>
  );
}
