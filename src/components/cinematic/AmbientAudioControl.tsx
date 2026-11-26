import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

export type AudioMood = 'commercial' | 'wedding' | 'quinceanera' | 'golden_night';

const AUDIO_CATALOG: Record<
  AudioMood,
  { label: string; src: string; genre: string }
> = {
  commercial: {
    label: 'Ambient Lounge',
    src: '/audio/aurevia-commercial-lounge.mp3',
    genre: 'Ambient lounge sofisticado',
  },
  wedding: {
    label: 'Piano & Cuerdas',
    src: '/audio/aurevia-wedding-piano.mp3',
    genre: 'Piano romántico y cuerdas suaves',
  },
  quinceanera: {
    label: 'Orquesta Cinematográfica',
    src: '/audio/aurevia-xv-orchestral.mp3',
    genre: 'Instrumental cinematográfico emotivo',
  },
  golden_night: {
    label: 'Lounge Nocturno',
    src: '/audio/aurevia-golden-night.mp3',
    genre: 'Lounge moderno sofisticado',
  },
};

/**
 * Control discreto de música ambiental opcional.
 * - Nunca inicia automáticamente sin interacción del usuario.
 * - Implementa fade-in gradual, fade-out, bucle suave, control de volumen y limpieza al salir.
 * - Verifica si existe el archivo de audio autorizado en /public/audio/;
 *   si no está presente, informa con transparencia que la pista autorizada está pendiente de carga.
 */
export function AmbientAudioControl({
  mood,
  dark = false,
  autoRequestPlay = false,
}: {
  mood: AudioMood;
  dark?: boolean;
  autoRequestPlay?: boolean;
}) {
  const track = AUDIO_CATALOG[mood];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [trackAvailable, setTrackAvailable] = useState<boolean | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);

  // Verificar disponibilidad de la pista autorizada sin reproducir automáticamente
  useEffect(() => {
    let cancelled = false;
    fetch(track.src, { method: 'HEAD' })
      .then((res) => {
        if (cancelled) return;
        const contentType = res.headers.get('content-type') ?? '';
        const isAudio = res.ok && !contentType.includes('text/html');
        setTrackAvailable(isAudio);
      })
      .catch(() => {
        if (!cancelled) setTrackAvailable(false);
      });

    return () => {
      cancelled = true;
    };
  }, [track.src]);

  // Limpiar audio y timers al desmontar o cambiar de experiencia
  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current = null;
      }
    };
  }, [track.src]);

  const fadeTo = (targetVol: number, onComplete?: () => void) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);

    const step = (targetVol - audio.volume) / 10;
    let count = 0;
    fadeTimerRef.current = window.setInterval(() => {
      count += 1;
      if (!audioRef.current) return;
      if (count >= 10) {
        audioRef.current.volume = Math.max(0, Math.min(1, targetVol));
        if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
        onComplete?.();
      } else {
        audioRef.current.volume = Math.max(
          0,
          Math.min(1, audioRef.current.volume + step),
        );
      }
    }, 60);
  };

  const startPlayback = async () => {
    if (!trackAvailable) {
      setShowTooltip(true);
      window.setTimeout(() => setShowTooltip(false), 4500);
      return;
    }
    try {
      if (!audioRef.current) {
        const audio = new Audio(track.src);
        audio.loop = true;
        audio.volume = 0;
        audioRef.current = audio;
      }
      await audioRef.current.play();
      setIsPlaying(true);
      fadeTo(volume);
    } catch {
      setTrackAvailable(false);
      setShowTooltip(true);
    }
  };

  const stopPlayback = () => {
    if (!audioRef.current) {
      setIsPlaying(false);
      return;
    }
    fadeTo(0, () => {
      audioRef.current?.pause();
      setIsPlaying(false);
    });
  };

  // Si el usuario explícitamente eligió "Entrar con música" en una intro
  useEffect(() => {
    if (autoRequestPlay && trackAvailable === true && !isPlaying) {
      void startPlayback();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRequestPlay, trackAvailable]);

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    if (audioRef.current && isPlaying) {
      audioRef.current.volume = nextVol;
    }
  };

  return (
    <div className="relative inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => {
          if (isPlaying) stopPlayback();
          else void startPlayback();
        }}
        title={
          trackAvailable === false
            ? `${track.genre} — pista autorizada pendiente de carga`
            : isPlaying
              ? 'Silenciar música ambiental'
              : `Activar música: ${track.label}`
        }
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
          dark
            ? isPlaying
              ? 'border-[#B99A61] bg-[#B99A61]/20 text-[#FAF8F3]'
              : 'border-white/20 bg-black/25 text-white/85 hover:bg-black/45'
            : isPlaying
              ? 'border-[#193B32] bg-[#193B32] text-[#FAF8F3]'
              : 'border-[#EDE5D8] bg-white/90 text-[#193B32] hover:border-[#B99A61]'
        }`}
      >
        {isPlaying ? (
          <Volume2 className="h-3.5 w-3.5 text-[#B99A61]" />
        ) : (
          <VolumeX className="h-3.5 w-3.5 opacity-75" />
        )}
        <span className="hidden sm:inline">
          {isPlaying ? track.label : 'Música'}
        </span>
      </button>

      {isPlaying && (
        <input
          type="range"
          min={0.05}
          max={0.85}
          step={0.05}
          value={volume}
          onChange={(e) => handleVolumeChange(Number(e.target.value))}
          aria-label="Volumen de música ambiental"
          className="hidden h-1 w-16 cursor-pointer accent-[#B99A61] sm:block"
        />
      )}

      {showTooltip && trackAvailable === false && (
        <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] p-3 text-[11px] leading-relaxed text-[#202320] shadow-xl">
          <p className="font-semibold text-[#193B32]">{track.genre}</p>
          <p className="mt-1 text-[#585E58]">
            Control sonoro listo. Pista musical con licencia pendiente de incorporar en{' '}
            <code className="text-[10px]">{track.src}</code>.
          </p>
        </div>
      )}
    </div>
  );
}
