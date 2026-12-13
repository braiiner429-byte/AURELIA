import { useEffect, useState, type RefObject } from 'react';

export type MotionPreferenceMode = 'auto' | 'full' | 'reduced';

export interface InertialScrollState {
  mode: MotionPreferenceMode;
  setMode: (mode: MotionPreferenceMode) => void;
  reducedMotion: boolean;
  scrollDirection: 'up' | 'down';
  isScrolled: boolean;
}

function isLowPowerHardware(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData) || cores <= 2;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Motor de desplazamiento inercial sin re-renders de React:
 * Interpola (lerp) el progreso de cada sub-escena y la velocidad del marquee directamente
 * sobre custom properties CSS en el contenedor raíz a 60fps, sin bloquear jamás el scroll nativo.
 */
export function useInertialScrollEngine(
  rootRef: RefObject<HTMLElement | null>,
  heroRef: RefObject<HTMLElement | null>,
  mosaicRef: RefObject<HTMLElement | null>,
  epilogueRef: RefObject<HTMLElement | null>,
): InertialScrollState {
  const [sysReduced, setSysReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [lowPower] = useState<boolean>(() => isLowPowerHardware());
  const [mode, setMode] = useState<MotionPreferenceMode>('auto');
  const [scrollDirection, setScrollDirection] = useState<'up' | 'down'>('up');
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setSysReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const reducedMotion = mode === 'reduced' || (mode === 'auto' && (sysReduced || lowPower));

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof window === 'undefined') return;

    if (reducedMotion) {
      root.style.setProperty('--an-hero-p', '0');
      root.style.setProperty('--an-mosaic-p', '0.65');
      root.style.setProperty('--an-epilogue-p', '1');
      root.style.setProperty('--an-marquee-shift', '0%');
      return;
    }

    let rafId = 0;
    let lastScrollY = window.scrollY;
    let dirRef: 'up' | 'down' = 'up';
    let scrolledRef = window.scrollY > 48;

    let currentHero = 0;
    let currentMosaic = 0;
    let currentEpilogue = 0;
    let marqueeOffset = 0;
    let scrollVelocity = 0;

    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastScrollY;
      lastScrollY = y;
      scrollVelocity = Math.max(-42, Math.min(42, dy));

      if (Math.abs(dy) > 4) {
        const nextDir: 'up' | 'down' = dy > 0 && y > 90 ? 'down' : 'up';
        if (nextDir !== dirRef) {
          dirRef = nextDir;
          setScrollDirection(nextDir);
        }
      }
      const nextScrolled = y > 48;
      if (nextScrolled !== scrolledRef) {
        scrolledRef = nextScrolled;
        setIsScrolled(nextScrolled);
      }
    };

    const tick = () => {
      const vh = Math.max(1, window.innerHeight);

      // 1. Progreso Hero [0..1]
      let targetHero = 0;
      if (heroRef.current) {
        const r = heroRef.current.getBoundingClientRect();
        targetHero = clamp01(-r.top / Math.max(1, r.height * 0.85));
      }

      // 2. Progreso Mosaico 3D [0..1]
      let targetMosaic = 0;
      if (mosaicRef.current) {
        const r = mosaicRef.current.getBoundingClientRect();
        const total = Math.max(1, r.height - vh * 0.35);
        targetMosaic = clamp01((vh * 0.85 - r.top) / total);
      }

      // 3. Progreso Epílogo [0..1]
      let targetEpilogue = 0;
      if (epilogueRef.current) {
        const r = epilogueRef.current.getBoundingClientRect();
        targetEpilogue = clamp01((vh * 0.9 - r.top) / Math.max(1, vh * 0.85));
      }

      // Interpolación física suave (lerp 0.11)
      currentHero += (targetHero - currentHero) * 0.11;
      currentMosaic += (targetMosaic - currentMosaic) * 0.11;
      currentEpilogue += (targetEpilogue - currentEpilogue) * 0.12;

      // Marquee cinético continuo + aceleración según dirección del scroll
      scrollVelocity *= 0.9;
      marqueeOffset = (marqueeOffset - 0.032 - scrollVelocity * 0.018) % 50;

      root.style.setProperty('--an-hero-p', currentHero.toFixed(4));
      root.style.setProperty('--an-mosaic-p', currentMosaic.toFixed(4));
      root.style.setProperty('--an-epilogue-p', currentEpilogue.toFixed(4));
      root.style.setProperty('--an-marquee-shift', `${marqueeOffset.toFixed(3)}%`);

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [rootRef, heroRef, mosaicRef, epilogueRef, reducedMotion]);

  return {
    mode,
    setMode,
    reducedMotion,
    scrollDirection,
    isScrolled,
  };
}
