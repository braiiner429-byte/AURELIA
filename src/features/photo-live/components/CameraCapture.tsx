import { useEffect, useRef, useState, type ChangeEvent, type TouchEvent } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { FrameOverlay, FrameSelector, type LiveSlotPreview } from './FrameOverlay';
import {
  getRequiredSlotCount,
  type SocialKitPhotoFormat,
} from '@/features/photo-live/socialFrameKit';
import { PHOTO_FORMATS, type PhotoFrameDefinition } from '@/features/photo-live/types';

interface CameraCaptureProps {
  frames: PhotoFrameDefinition[];
  frame: PhotoFrameDefinition;
  framePngUrl?: string;
  signedFrameUrls?: Record<string, string>;
  theme: { primaryColor: string; accentColor: string };
  allowFileFallback?: boolean;
  dark?: boolean;
  /** Formato activo del kit ('vertical_9_16' o 'portrait_3_4') */
  activeFormat?: SocialKitPhotoFormat;
  onChangeFormat?: (format: SocialKitPhotoFormat) => void;
  /** Tomas ya capturadas para marcos multi-espacio */
  capturedSlots?: Array<LiveSlotPreview | null>;
  activeSlotIndex?: number;
  onSelectSlot?: (index: number) => void;
  onClearSlot?: (index: number) => void;
  onReviewReady?: () => void;
  onSelectFrame: (frame: PhotoFrameDefinition) => void;
  onCaptured: (source: Blob, wasFrontMirror: boolean) => void;
  onFilesPicked?: (files: File[]) => void;
}

export function CameraCapture({
  frames,
  frame,
  framePngUrl,
  signedFrameUrls = {},
  theme,
  allowFileFallback = true,
  dark = true,
  activeFormat,
  onChangeFormat,
  capturedSlots = [],
  activeSlotIndex = 0,
  onSelectSlot,
  onClearSlot,
  onReviewReady,
  onSelectFrame,
  onCaptured,
  onFilesPicked,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const requestRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const startingRef = useRef(false);
  const touchStartX = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [timerSec, setTimerSec] = useState<0 | 3 | 5 | 10>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [camError, setCamError] = useState<string | null>(null);

  const requiredSlots = getRequiredSlotCount(frame);
  const filledCount = capturedSlots.slice(0, requiredSlots).filter(Boolean).length;
  const allSlotsReady = filledCount >= requiredSlots;

  const isWhatsAppBrowser =
    typeof navigator !== 'undefined' && /WhatsApp|FBAN|FBAV|Instagram/i.test(navigator.userAgent);

  const stopStream = () => {
    requestRef.current += 1;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
      setCountdown(null);
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stopStream();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stopStream();
    };
  }, []);

  const startCamera = async (mode: 'user' | 'environment' = facingMode) => {
    if (startingRef.current) return;
    startingRef.current = true;
    setCamError(null);
    stopStream();
    const request = requestRef.current;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCamError(
        'Tu navegador no permite cámara web directa. Usa el botón de galería para elegir tus fotografías.',
      );
      startingRef.current = false;
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      const video = videoRef.current;
      if (request !== requestRef.current || !video) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      video.srcObject = stream;
      await video.play();
      if (request === requestRef.current) setCameraActive(true);
    } catch (err) {
      if (request !== requestRef.current) return;
      stopStream();
      const name = err instanceof DOMException ? err.name : '';
      if (isWhatsAppBrowser) {
        setCamError(
          'El navegador interno bloqueó la cámara. Ábrelo en Safari o Chrome, o toca el ícono de galería para subir tus fotos.',
        );
      } else if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCamError(
          'Permiso de cámara denegado. Permite el acceso en la barra del navegador o elige tus fotos desde la galería.',
        );
      } else {
        setCamError(
          'No pudimos acceder a la cámara. Verifica que otra aplicación no la esté usando o elige tus fotos desde la galería.',
        );
      }
    } finally {
      startingRef.current = false;
    }
  };

  const toggleFacing = () => {
    if (startingRef.current || countdown !== null) return;
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    if (cameraActive) {
      void startCamera(next);
    }
  };

  const cycleTimer = () => {
    const order: Array<0 | 3 | 5 | 10> = [0, 3, 5, 10];
    const next = order[(order.indexOf(timerSec) + 1) % order.length];
    setTimerSec(next);
  };

  const activeFrames = frames.filter((f) => f.active).sort((a, b) => a.order - b.order);
  const stepFrame = (dir: -1 | 1) => {
    if (activeFrames.length <= 1) return;
    const idx = activeFrames.findIndex((f) => f.id === frame.id);
    const nextIdx = (idx + dir + activeFrames.length) % activeFrames.length;
    onSelectFrame(activeFrames[nextIdx]);
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(diff) > 42) {
      stepFrame(diff < 0 ? 1 : -1);
    }
  };

  const captureFrameNow = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const request = requestRef.current;
    const willComplete =
      filledCount + (capturedSlots[activeSlotIndex] ? 0 : 1) >= requiredSlots;

    canvas.toBlob(
      (blob) => {
        if (blob && request === requestRef.current) {
          // Mantener el lente activo entre tomas consecutivas; detener solo al completar
          if (willComplete) stopStream();
          onCaptured(blob, facingMode === 'user');
        }
      },
      'image/jpeg',
      0.92,
    );
  };

  const handleShutter = () => {
    if (!cameraActive) {
      void startCamera(facingMode);
      return;
    }
    if (timerSec === 0) {
      captureFrameNow();
      return;
    }
    setCountdown(timerSec);
    let left = timerSec;
    timerRef.current = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        if (timerRef.current !== null) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setCountdown(null);
        captureFrameNow();
      } else {
        setCountdown(left);
      }
    }, 1000);
  };

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    stopStream();
    if (onFilesPicked) {
      onFilesPicked(files);
    } else {
      onCaptured(files[0], false);
    }
  };

  const formatW = frame.kitFrameId ? frame.width : PHOTO_FORMATS[frame.format].width;
  const formatH = frame.kitFrameId ? frame.height : PHOTO_FORMATS[frame.format].height;

  return (
    <div className="flex flex-col items-center gap-3.5">
      {isWhatsAppBrowser && (
        <div className="w-full max-w-md rounded-2xl border border-amber-400/50 bg-amber-950/70 px-3.5 py-2.5 text-center text-[11px] text-amber-100">
          Si la cámara no abre desde este enlace, ábrelo en <strong>Chrome o Safari</strong> o elige fotografías de tu galería.
        </div>
      )}

      {/* Selector rápido de formato (Historia 9:16 / Retrato 3:4) sin perder las fotos */}
      {activeFormat && onChangeFormat && (
        <div
          role="group"
          aria-label="Formato de fotografía"
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 p-1 text-[11px]"
        >
          <button
            type="button"
            onClick={() => onChangeFormat('vertical_9_16')}
            aria-pressed={activeFormat === 'vertical_9_16'}
            className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
              activeFormat === 'vertical_9_16'
                ? 'bg-[#D9B66F] text-[#141210]'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Historia · 9:16
          </button>
          <button
            type="button"
            onClick={() => onChangeFormat('portrait_3_4')}
            aria-pressed={activeFormat === 'portrait_3_4'}
            className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
              activeFormat === 'portrait_3_4'
                ? 'bg-[#D9B66F] text-[#141210]'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Retrato · 3:4
          </button>
        </div>
      )}

      {/* Indicador de progreso y gestión por toma cuando el marco tiene múltiples espacios */}
      {requiredSlots > 1 && (
        <div className="w-full max-w-[360px] space-y-2 rounded-2xl border border-white/15 bg-white/5 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[#FAF8F3]">
              Toma {activeSlotIndex + 1} de {requiredSlots}
            </span>
            <span className="text-[#D9B66F]">
              {filledCount} de {requiredSlots} listas
            </span>
          </div>

          <div className="flex items-center gap-2">
            {Array.from({ length: requiredSlots }).map((_, idx) => {
              const slot = capturedSlots[idx];
              const isSelected = idx === activeSlotIndex;
              return (
                <div key={idx} className="relative flex-1">
                  <button
                    type="button"
                    onClick={() => onSelectSlot?.(idx)}
                    aria-label={
                      slot
                        ? `Repetir o reemplazar foto ${idx + 1}`
                        : `Seleccionar espacio ${idx + 1}`
                    }
                    className={`flex h-11 w-full items-center justify-center overflow-hidden rounded-xl border text-[11px] font-semibold transition ${
                      isSelected
                        ? 'border-[#D9B66F] bg-[#D9B66F]/20 text-[#FAF8F3]'
                        : slot
                          ? 'border-emerald-400/60 bg-black/30 text-emerald-200'
                          : 'border-white/15 bg-black/25 text-white/65 hover:border-white/35'
                    }`}
                  >
                    {slot ? (
                      <img
                        src={slot.previewUrl}
                        alt={`Foto ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </button>
                  {slot && onClearSlot && (
                    <button
                      type="button"
                      onClick={() => onClearSlot(idx)}
                      aria-label={`Borrar foto ${idx + 1}`}
                      title={`Repetir foto ${idx + 1}`}
                      className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-white ring-1 ring-white/30 hover:bg-rose-600"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>
              );
            })}

            {allSlotsReady && onReviewReady && (
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  onReviewReady();
                }}
                className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl bg-[#D9B66F] px-3 text-[11px] font-bold text-[#141210] shadow-md transition hover:bg-[#FAF8F3]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Ver</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Visor central con cambio de marco por deslizamiento */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative w-full max-w-[360px] touch-pan-y overflow-hidden rounded-[2rem] border border-[#E5D8C5]/60 bg-[#181614] shadow-2xl"
        style={{ aspectRatio: `${formatW} / ${formatH}`, maxHeight: '56vh' }}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`h-full w-full object-cover transition-opacity duration-300 ${
            facingMode === 'user' ? 'scale-x-[-1]' : ''
          } ${cameraActive ? 'opacity-100' : 'opacity-0'}`}
        />

        <FrameOverlay
          frame={frame}
          framePngUrl={framePngUrl}
          theme={theme}
          capturedSlots={capturedSlots}
          activeSlotIndex={activeSlotIndex}
        />

        {activeFrames.length > 1 && cameraActive && (
          <>
            <button
              type="button"
              onClick={() => stepFrame(-1)}
              aria-label="Marco anterior"
              className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/35 p-1.5 text-white/80 backdrop-blur-sm transition hover:bg-black/55"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => stepFrame(1)}
              aria-label="Siguiente marco"
              className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/35 p-1.5 text-white/80 backdrop-blur-sm transition hover:bg-black/55"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {!cameraActive && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#141210]/70 p-6 text-center text-[#FAF8F3] backdrop-blur-[2px]">
            <button
              type="button"
              onClick={() => void startCamera(facingMode)}
              className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-[#D9B66F] bg-[#1D1915]/90 text-[#D9B66F] transition hover:scale-105"
              aria-label="Activar cámara"
            >
              <Camera className="h-7 w-7" />
            </button>
            <p className="mt-3.5 font-serif text-xl font-medium tracking-wide">
              Toca para activar tu cámara
            </p>
            <p className="mt-1 max-w-[240px] text-[11px] text-[#EDE2D2]/85">
              {requiredSlots > 1
                ? `Este marco reúne ${requiredSlots} fotos. Puedes tomarlas seguidas o elegirlas de tu galería.`
                : 'Desliza para cambiar de marco o elige una foto desde tu galería.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                className="rounded-full bg-[#D9B66F] px-5 py-2.5 text-xs font-bold text-[#141210] shadow-lg transition hover:bg-[#FAF8F3]"
              >
                Activar cámara
              </button>
              {allowFileFallback && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/45 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-black/65"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[#D9B66F]" />
                  <span>{requiredSlots > 1 ? `Elegir ${requiredSlots} fotos` : 'Galería'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {countdown !== null && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/45">
            <span className="font-serif text-7xl font-bold text-[#FAF8F3] drop-shadow-lg">
              {countdown}
            </span>
          </div>
        )}
      </div>

      {camError && (
        <div
          role="alert"
          className="max-w-md rounded-2xl border border-amber-300/35 bg-amber-950/60 px-4 py-2.5 text-center text-xs leading-relaxed text-amber-100"
        >
          {camError}
        </div>
      )}

      {/* Selector horizontal táctil de marcos con miniaturas ligeras */}
      <div className="w-full max-w-lg space-y-1">
        <p className="text-center text-[10px] font-medium uppercase tracking-[0.2em] opacity-70">
          Desliza o elige un marco · {frame.name}
        </p>
        <FrameSelector
          frames={frames}
          selectedId={frame.id}
          onSelect={onSelectFrame}
          signedFrameUrls={signedFrameUrls}
          theme={theme}
          dark={dark}
        />
      </div>

      {/* Barra inferior de controles táctiles grandes */}
      <div className="flex w-full max-w-md items-center justify-between gap-3 px-2 pt-1">
        {allowFileFallback ? (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border transition ${
              dark
                ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                : 'border-[#68574A]/20 bg-white text-[#68574A]'
            }`}
            aria-label={
              requiredSlots > 1
                ? `Seleccionar hasta ${requiredSlots} fotografías de la galería`
                : 'Seleccionar fotografía existente'
            }
            title="Elegir de la galería"
          >
            <ImagePlus className="h-5 w-5" />
          </button>
        ) : (
          <span className="h-12 w-12" />
        )}

        <button
          type="button"
          onClick={cycleTimer}
          className={`flex h-12 min-w-[3rem] items-center justify-center gap-1 rounded-full border px-3 text-xs font-semibold transition ${
            timerSec > 0
              ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F7E9C4]'
              : dark
                ? 'border-white/20 bg-white/10 text-white/85 hover:bg-white/20'
                : 'border-[#68574A]/20 bg-white text-[#68574A]'
          }`}
          aria-label="Temporizador"
          title="Temporizador"
        >
          <Timer className="h-4 w-4" />
          <span>{timerSec === 0 ? 'Off' : `${timerSec}s`}</span>
        </button>

        {/* Botón principal de captura */}
        <button
          type="button"
          onClick={handleShutter}
          disabled={countdown !== null}
          aria-label={
            cameraActive
              ? requiredSlots > 1
                ? `Tomar fotografía ${activeSlotIndex + 1} de ${requiredSlots}`
                : 'Tomar fotografía'
              : 'Activar cámara'
          }
          className="flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-[#FAF8F3] bg-white/15 p-1.5 shadow-2xl transition active:scale-95 disabled:opacity-50"
        >
          <span className="h-full w-full rounded-full bg-[#FAF8F3] transition hover:bg-[#F5E6C4]" />
        </button>

        <button
          type="button"
          onClick={toggleFacing}
          className={`flex h-12 w-12 items-center justify-center rounded-full border transition ${
            dark
              ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
              : 'border-[#68574A]/20 bg-white text-[#68574A]'
          }`}
          aria-label="Cambiar cámara frontal o trasera"
          title="Cambiar cámara"
        >
          <RefreshCw className="h-5 w-5" />
        </button>

        <span className="w-12 text-center text-[10px] font-medium uppercase tracking-wider opacity-65">
          {facingMode === 'user' ? 'Frontal' : 'Trasera'}
        </span>

        {allowFileFallback && (
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple={requiredSlots > 1}
            onChange={handleFilePick}
            className="hidden"
          />
        )}
      </div>
    </div>
  );
}
