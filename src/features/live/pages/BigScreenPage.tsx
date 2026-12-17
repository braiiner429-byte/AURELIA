import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Maximize2, Minimize2, Volume2, VolumeX, WifiOff } from 'lucide-react';
import { AureviaBrand } from '@/components/brand';
import { fetchBigScreenState } from '@/features/live/api/liveApi';
import { SceneRenderer } from '@/features/live/components/SceneRenderer';
import { useLiveRealtime } from '@/features/live/hooks/useLiveRealtime';
import type { BigScreenStatePayload, LiveProgramState } from '@/types/live.types';

export function BigScreenPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const deviceSecret = localStorage.getItem('aurevia_display_secret');

  const [screenData, setScreenData] = useState<BigScreenStatePayload | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [localMuted, setLocalMuted] = useState(false);
  const [showControls, setShowControls] = useState(false);

  const loadState = useCallback(async () => {
    if (!slug) return;
    try {
      const res = await fetchBigScreenState(slug, deviceSecret);
      setScreenData(res);
    } catch {
      // Mantiene la última escena segura en contingencia si falla la red
    }
  }, [slug, deviceSecret]);

  useEffect(() => {
    void loadState();
    const fallback = window.setInterval(() => void loadState(), 25000);
    return () => window.clearInterval(fallback);
  }, [loadState]);

  const handleProgramChange = useCallback(
    (next: LiveProgramState) => {
      setScreenData((prev) => (prev ? { ...prev, program_state: next } : prev));
      void loadState();
    },
    [loadState],
  );

  const { connectionState } = useLiveRealtime(
    screenData?.event?.id,
    handleProgramChange,
    loadState,
  );

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fallback silencioso si el navegador bloquea fullscreen sin gesto
    }
  };

  if (!screenData) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0C1713] text-[#FAF7F2]">
        <AureviaBrand variant="loader" tone="light" size="lg" caption="Aurevia Live" />
      </div>
    );
  }

  if (screenData.error) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0C1713] p-6 text-center text-[#FAF7F2]">
        <AureviaBrand variant="signature" tone="light" size="sm" caption="Aurevia Live" />
        <h1 className="mt-6 font-serif text-3xl font-bold text-[#B99A61]">
          {screenData.revoked ? 'Pantalla Desvinculada' : 'Pantalla en Espera'}
        </h1>
        <p className="mt-2 text-sm text-white/75">{screenData.error}</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={() => {
        setShowControls(true);
        window.setTimeout(() => setShowControls(false), 3500);
      }}
      className="relative h-screen w-screen overflow-hidden bg-black select-none"
    >
      <SceneRenderer data={screenData} />

      {/* Indicador discreto de contingencia si pierde conexión */}
      {connectionState === 'offline' && (
        <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-amber-900/80 px-3 py-1 text-xs font-semibold text-amber-100 backdrop-blur-md">
          <WifiOff className="h-3.5 w-3.5" />
          Reconectando · Escena segura activa
        </div>
      )}

      {/* Controles flotantes auto-ocultables */}
      <div
        className={`absolute right-4 top-4 flex items-center gap-2 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 hover:opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => setLocalMuted((m) => !m)}
          title={localMuted ? 'Activar audio' : 'Silenciar'}
          className="rounded-full bg-black/60 p-2.5 text-white/85 backdrop-blur-md hover:bg-black/80"
        >
          {localMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          title="Pantalla completa"
          className="rounded-full bg-black/60 p-2.5 text-white/85 backdrop-blur-md hover:bg-black/80"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
