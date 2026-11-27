import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  ImagePlus,
  RefreshCw,
  Timer,
  VideoOff,
} from 'lucide-react';
import { FrameOverlay } from './FrameOverlay';
import { PHOTO_FORMATS, type PhotoFrameDefinition } from '@/features/photo-live/types';

interface CameraCaptureProps {
  frame: PhotoFrameDefinition;
  framePngUrl?: string;
  theme: { primaryColor: string; accentColor: string };
  allowFileFallback?: boolean;
  onCaptured: (source: Blob, wasFrontMirror: boolean) => void;
}

export function CameraCapture({
  frame,
  framePngUrl,
  theme,
  allowFileFallback = true,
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
        'Tu navegador no permite cámara web directa. Usa "Elegir o tomar foto" abajo.',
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
          ? 'El navegador interno de WhatsApp bloqueó la cámara. Toca los 3 puntos y elige "Abrir en Chrome / Safari", o usa el botón de subir foto abajo.'
          : 'No se otorgó permiso de cámara o no hay cámara disponible. Puedes usar "Elegir o tomar foto".',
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
    <div className="space-y-4">
      {isWhatsAppBrowser && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          Estás abriendo esto dentro de WhatsApp. Si la cámara en vivo no abre, toca el menú superior y elige{' '}
          <strong>Abrir en navegador (Safari / Chrome)</strong> o usa el botón de subir foto.
        </div>
      )}

      {/* Visor con proporción real del marco */}
      <div
        className="relative mx-auto w-full max-w-sm overflow-hidden rounded-[2rem] border-2 border-[#B99A61]/50 bg-[#0C0E12] shadow-2xl"
        style={{ aspectRatio: `${formatSpec.width} / ${formatSpec.height}` }}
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
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/65 p-6 text-center text-[#FAF8F3]">
            <Camera className="h-10 w-10 text-[#B99A61]" />
            <p className="mt-3 font-serif text-xl font-semibold">
              Cabina Fotográfica Lista
            </p>
            <p className="mt-1 text-xs text-white/80">
              Activa tu cámara para tomarte una foto con el marco "{frame.name}".
            </p>
            <button
              type="button"
              onClick={() => void startCamera(facingMode)}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#B99A61] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#193B32] shadow-lg transition hover:bg-[#FAF8F3]"
            >
              <Camera className="h-4 w-4" />
              Activar cámara
            </button>
          </div>
        )}

        {countdown !== null && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40">
            <span className="font-display text-7xl font-bold text-[#FAF8F3] drop-shadow-lg">
              {countdown}
            </span>
          </div>
        )}
      </div>

      {camError && (
        <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-center text-xs font-semibold text-rose-800">
          {camError}
        </p>
      )}

      {/* Controles de cámara */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {cameraActive && (
          <>
            <button
              type="button"
              onClick={handleShutter}
              disabled={countdown !== null}
              className="inline-flex items-center gap-2 rounded-full bg-[#193B32] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FAF8F3] shadow-lg transition hover:bg-[#235044]"
            >
              <Camera className="h-4 w-4 text-[#B99A61]" />
              {countdown !== null ? `Capturando en ${countdown}...` : 'Tomar fotografía'}
            </button>

            <button
              type="button"
              onClick={toggleFacing}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EDE5D8] bg-white px-4 py-2.5 text-xs font-semibold text-[#193B32]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {facingMode === 'user' ? 'Cámara trasera' : 'Cámara frontal'}
            </button>

            <button
              type="button"
              onClick={() =>
                setTimerSec((t) => (t === 0 ? 3 : t === 3 ? 5 : t === 5 ? 10 : 0))
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EDE5D8] bg-white px-4 py-2.5 text-xs font-semibold text-[#193B32]"
            >
              <Timer className="h-3.5 w-3.5 text-[#826735]" />
              {timerSec === 0 ? 'Sin temporizador' : `${timerSec}s`}
            </button>

            <button
              type="button"
              onClick={stopStream}
              className="inline-flex items-center gap-1 rounded-full border border-[#EDE5D8] bg-white px-3 py-2.5 text-xs text-[#585E58]"
              title="Apagar cámara"
            >
              <VideoOff className="h-3.5 w-3.5" />
            </button>
          </>
        )}

        {allowFileFallback && (
          <>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#193B32]/25 bg-white px-4 py-2.5 text-xs font-semibold text-[#193B32] hover:bg-[#EDE5D8]/50"
            >
              <ImagePlus className="h-4 w-4 text-[#826735]" />
              Elegir o tomar foto
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFilePick}
              className="hidden"
            />
          </>
        )}
      </div>
    </div>
  );
}
