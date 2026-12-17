import { useCallback, useEffect, useState } from 'react';
import { AureviaBrand } from '@/components/brand';

const INTRO_SESSION_KEY = 'aurevia_ceremonia_veil_seen_v2';

interface CinematicEntryVeilProps {
  reducedMotion: boolean;
  replayNonce?: number;
}

/**
 * Velo cinematográfico de entrada basado en la firma animada oficial AUREVIA Ceremonia.
 * No bloquea el acceso (botón saltar siempre visible) y respeta prefers-reduced-motion.
 */
export function CinematicEntryVeil({
  reducedMotion,
  replayNonce = 0,
}: CinematicEntryVeilProps) {
  const [visible, setVisible] = useState<boolean>(() => {
    if (reducedMotion || typeof window === 'undefined') return false;
    try {
      return !window.sessionStorage.getItem(INTRO_SESSION_KEY);
    } catch {
      return false;
    }
  });
  const [fading, setFading] = useState(false);

  const dismiss = useCallback(() => {
    setFading(true);
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    window.setTimeout(() => setVisible(false), 420);
  }, []);

  useEffect(() => {
    if (replayNonce > 0 && !reducedMotion) {
      setFading(false);
      setVisible(true);
    }
  }, [replayNonce, reducedMotion]);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(dismiss, 2400);
    return () => window.clearTimeout(timer);
  }, [visible, dismiss]);

  if (!visible || reducedMotion) return null;

  return (
    <div
      role="dialog"
      aria-label="Bienvenida AUREVIA"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#193B32] px-6 transition-opacity duration-500 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-[520px]">
        <AureviaBrand
          variant="animated"
          tone="light"
          size="lg"
          speed={1.2}
          autoplay
          reducedMotion={reducedMotion}
        />
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="mt-8 border border-[#B99A61]/45 px-4 py-1.5 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F3]/80 transition hover:border-[#B99A61] hover:text-[#FAF8F3]"
      >
        Continuar
      </button>
    </div>
  );
}
