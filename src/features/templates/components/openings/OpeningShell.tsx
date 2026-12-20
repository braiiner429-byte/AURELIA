import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useMotionPreferences } from '@/components/cinematic/MotionContext';
import type { InvitationConfig } from '@/types/template.types';

export interface OpeningRuntimeContext {
  config: InvitationConfig;
  bg: string;
  accent: string;
  primary: string;
  secondary: string;
  textColor: string;
  darkBg: boolean;
  fontHeading: string;
  monogram: string;
  honorees: string;
  title: string;
  heroUrl?: string;
  galleryUrls: string[];
  intensity: 'sutil' | 'elegante' | 'deslumbrante';
  durationMs: number;
  reducedMotion: boolean;
  phase: 'idle' | 'animating';
  triggerOpen: (withSound: boolean) => void;
  finish: () => void;
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

export function resolveOpeningPhotoUrl(
  path: string | null | undefined,
  signedUrls: Record<string, string>,
): string | undefined {
  if (!path) return undefined;
  if (signedUrls[path]) return signedUrls[path];
  if (path.startsWith('/') || path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return undefined;
}

interface OpeningShellProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  defaultDurationMs?: number;
  onOpeningStart?: (withSound: boolean) => void;
  onEnter: (withSound: boolean) => void;
  children: (ctx: OpeningRuntimeContext) => ReactNode;
}

export function OpeningShell({
  config,
  signedUrls,
  defaultDurationMs = 2400,
  onOpeningStart,
  onEnter,
  children,
}: OpeningShellProps) {
  const { reducedMotion } = useMotionPreferences();
  const [phase, setPhase] = useState<'idle' | 'animating'>('idle');
  const [lockedDurationMs, setLockedDurationMs] = useState<number | null>(null);
  const animatingRef = useRef(false);
  const finishedRef = useRef(false);
  const soundChoiceRef = useRef(false);
  const safetyTimerRef = useRef<number>(0);
  const onEnterRef = useRef(onEnter);
  const onOpeningStartRef = useRef(onOpeningStart);

  useEffect(() => {
    onEnterRef.current = onEnter;
  }, [onEnter]);

  useEffect(() => {
    onOpeningStartRef.current = onOpeningStart;
  }, [onOpeningStart]);

  const motion = config.motion;
  const computedDurationMs = Math.max(
    1400,
    Math.min(5000, motion?.introDurationMs || defaultDurationMs),
  );
  const durationMs = lockedDurationMs ?? computedDurationMs;
  const intensity = motion?.gommageIntensity ?? 'elegante';
  const bg = config.theme.backgroundColor || '#FAF7F2';
  const accent = config.theme.accentColor || '#B99A65';
  const primary = config.theme.primaryColor || '#342D27';
  const secondary = config.theme.secondaryColor || '#E5D2B8';
  const textColor = config.theme.textColor || '#342D27';
  const darkBg = isDarkHex(bg);

  const hasAudio = Boolean(
    config.audio?.enabled && (config.audio.customTrackPath || config.audio.trackId),
  );

  const heroUrl = resolveOpeningPhotoUrl(config.heroPhotoPath, signedUrls);
  const galleryUrls = useMemo(() => {
    const urls: string[] = [];
    if (heroUrl) urls.push(heroUrl);
    for (const item of config.galleryPhotos ?? []) {
      const resolved = resolveOpeningPhotoUrl(item.storagePath, signedUrls);
      if (resolved && !urls.includes(resolved)) urls.push(resolved);
    }
    return urls;
  }, [heroUrl, config.galleryPhotos, signedUrls]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    window.clearTimeout(safetyTimerRef.current);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    onEnterRef.current(soundChoiceRef.current);
  }, []);

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(safetyTimerRef.current);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  const triggerOpen = (withSound: boolean) => {
    if (animatingRef.current || phase === 'animating') return;
    animatingRef.current = true;
    soundChoiceRef.current = withSound;
    setLockedDurationMs(computedDurationMs);
    // Iniciar música sincrónicamente dentro del gesto de clic/toque (política de autoplay móvil)
    onOpeningStartRef.current?.(withSound);
    if (reducedMotion) {
      finish();
      return;
    }
    setPhase('animating');
    // Tiempo máximo de seguridad obligatorio para evitar bloqueos
    safetyTimerRef.current = window.setTimeout(finish, computedDurationMs + 1100);
  };

  const skipImmediately = () => {
    soundChoiceRef.current = false;
    finish();
  };

  const runtime: OpeningRuntimeContext = {
    config,
    bg,
    accent,
    primary,
    secondary,
    textColor,
    darkBg,
    fontHeading: config.theme.fontHeading || 'Cormorant Garamond',
    monogram: config.monogram?.trim() || config.honorees?.slice(0, 2) || 'A',
    honorees: motion?.introHeadline?.trim() || config.honorees || config.title || 'Aurevia',
    title: config.title || 'Invitación Exclusiva',
    heroUrl,
    galleryUrls,
    intensity,
    durationMs,
    reducedMotion,
    phase,
    triggerOpen,
    finish,
  };

  return (
    <div
      className="fixed inset-0 z-[70] overflow-hidden select-none touch-manipulation"
      style={{
        color: textColor,
        backgroundColor: phase === 'idle' ? bg : 'transparent',
      }}
      onClick={() => {
        if (phase === 'idle') triggerOpen(hasAudio);
      }}
    >
      {children(runtime)}

      {/* Controles accesibles compartidos (estado inicial) */}
      {phase === 'idle' && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-10 z-30 flex flex-col items-center gap-3 px-5 sm:bottom-14"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
            {hasAudio ? (
              <>
                <button
                  type="button"
                  onClick={() => triggerOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] shadow-lg transition hover:scale-[1.02]"
                  style={{ backgroundColor: accent, color: '#FFFDFA' }}
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Abrir con música</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerOpen(false)}
                  className="inline-flex items-center gap-2 rounded-full border px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] backdrop-blur-sm transition hover:opacity-85"
                  style={{
                    borderColor: `${accent}80`,
                    backgroundColor: darkBg ? 'rgba(20,17,15,0.55)' : 'rgba(255,253,250,0.72)',
                    color: darkBg ? '#FAF7F2' : primary,
                  }}
                >
                  <VolumeX className="h-4 w-4" />
                  <span>Abrir sin música</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => triggerOpen(false)}
                className="inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.22em] shadow-lg transition hover:scale-[1.02]"
                style={{ backgroundColor: accent, color: '#FFFDFA' }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Abrir invitación</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={skipImmediately}
            className="pointer-events-auto text-[11px] font-medium uppercase tracking-[0.2em] opacity-70 transition hover:opacity-100"
            style={{ color: darkBg ? '#FAF7F2' : primary }}
          >
            Omitir apertura
          </button>
        </div>
      )}

      {/* Botón discreto de omisión durante la animación */}
      {phase === 'animating' && (
        <button
          type="button"
          onClick={skipImmediately}
          className="fixed bottom-6 right-6 z-40 rounded-full border border-white/25 bg-black/40 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-white/95 backdrop-blur-sm transition hover:bg-black/60"
        >
          Omitir
        </button>
      )}
    </div>
  );
}
