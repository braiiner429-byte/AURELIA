import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  ImagePlus,
  RefreshCw,
  Timer,
} from 'lucide-react';
import { FrameOverlay, FrameSelector } from './FrameOverlay';
import { PHOTO_FORMATS, type PhotoFrameDefinition } from '@/features/photo-live/types';

interface CameraCaptureProps {
  frames: PhotoFrameDefinition[];
  frame: PhotoFrameDefinition;
  framePngUrl?: string;
  signedFrameUrls?: Record<string, string>;
  theme: { primaryColor: string; accentColor: string };
  allowFileFallback?: boolean;
  dark?: boolean;
  onSelectFrame: (frame: PhotoFrameDefinition) => void;
  onCaptured: (source: Blob, wasFrontMirror: boolean) => void;
}

export function CameraCapture({
  frames,
  frame,
  framePngUrl,
  signedFrameUrls = {},
  theme,
  allowFileFallback = true,
  dark = true,
  onSelectFrame,
  onCaptured,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [timerSec, setTimerSec] = useState<0 | 3 | 5 | 10>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [camError, setCamError] = useState<string | null>(null);

  const isWhatsAppBrowser =
    typeof navigator !== 'undefined' && /WhatsApp/i.test(navigator.userAgent);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, []);

  const startCamera = async (mode: 'user' | 'environment' = facingMode) => {
    setCamError(null);
    stopStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCamError(
        'Tu navegador no permite cámara web directa. Usa el selector de fotografía abajo.',
      );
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
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraActive(true);
    } catch {
      setCamError(
        isWhatsAppBrowser
          ? 'El navegador de WhatsApp restringió la cámara. Abre en Safari/Chrome o elige una foto de tu galería.'
          : 'No se otorgó permiso de cámara o no hay cámara disponible. Puedes elegir una foto existente abajo.',
      );
    }
  };

  const toggleFacing = () => {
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

  const captureFrameNow = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          stopStream();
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
    const id = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(id);
        setCountdown(null);
        captureFrameNow();
      } else {
        setCountdown(left);
      }
    }, 1000);
  };

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    stopStream();
    onCaptured(file, false);
  };

  const formatSpec = PHOTO_FORMATS[frame.format];

  return (
    <div className="flex flex-col items-center gap-4">
      {isWhatsAppBrowser && (
        <div className="w-full max-w-md rounded-2xl border border-amber-400/50 bg-amber-950/70 px-3.5 py-2.5 text-center text-[11px] text-amber-100">
          Si la cámara no abre dentro de WhatsApp, abre en <strong>Chrome / Safari</strong> o elige una foto abajo.
        </div>
      )}

      {/* Visor central con marco superpuesto exacto */}
      <div
        className="relative w-full max-w-[360px] overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#0C0E12] shadow-2xl"
        style={{ aspectRatio: `${formatSpec.width} / ${formatSpec.height}`, maxHeight: '56vh' }}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`h-full w-full object-cover ${
            facingMode === 'user' ? 'scale-x-[-1]' : ''
          } ${cameraActive ? 'opacity-100' : 'opacity-0'}`}
        />

        <FrameOverlay frame={frame} framePngUrl={framePngUrl} theme={theme} />

        {!cameraActive && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/55 p-6 text-center text-[#FAF8F3] backdrop-blur-[2px]">
            <button
              type="button"
              onClick={() => void startCamera(facingMode)}
              className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-black/50 text-[#D4AF37] transition hover:scale-105"
              aria-label="Activar cámara"
            >
              <Camera className="h-7 w-7" />
            </button>
            <p className="mt-4 font-serif text-xl font-medium tracking-wide">
              Toca para activar tu cámara
            </p>
            <p className="mt-1 max-w-[240px] text-[11px] text-white/75">
              Solo solicitamos acceso al lente, nunca al micrófono.
            </p>
            <button
              type="button"
              onClick={() => void startCamera(facingMode)}
              className="mt-4 rounded-full bg-[#FAF8F3] px-5 py-2.5 text-xs font-semibold text-[#14261F] shadow-lg transition hover:bg-[#D4AF37]"
            >
              Activar cámara
            </button>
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
        <p className="max-w-md text-center text-xs text-amber-200">{camError}</p>
      )}

      {/* Selector visual de marcos */}
      <div className="w-full max-w-lg">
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
                : 'border-[#193B32]/20 bg-white text-[#193B32]'
            }`}
            aria-label="Seleccionar fotografía existente"
            title="Elegir foto existente"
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
                : 'border-[#193B32]/20 bg-white text-[#193B32]'
          }`}
          aria-label="Temporizador"
          title="Temporizador"
        >
          <Timer className="h-4 w-4" />
          <span>{timerSec === 0 ? 'Off' : `${timerSec}s`}</span>
        </button>

        {/* Botón principal de captura (protagonista) */}
        <button
          type="button"
          onClick={handleShutter}
          disabled={countdown !== null}
          aria-label={cameraActive ? 'Tomar fotografía' : 'Activar cámara'}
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
              : 'border-[#193B32]/20 bg-white text-[#193B32]'
          }`}
          aria-label="Cambiar cámara frontal o trasera"
          title="Cambiar cámara"
        >
          <RefreshCw className="h-5 w-5" />
        </button>

        <span className="w-12 text-center text-[10px] font-medium uppercase tracking-wider text-white/60">
          {facingMode === 'user' ? 'Frontal' : 'Trasera'}
        </span>

        {allowFileFallback && (
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFilePick}
            className="hidden"
          />
        )}
      </div>
    </div>
  );
}
