import { useEffect, useMemo, useRef } from 'react';
import { GoldenDust } from '@/components/cinematic/LightingEffects';
import { useMotionPreferences, useViewportVisibility } from '@/components/cinematic/MotionContext';
import type { InvitationConfig } from '@/types/template.types';

export type LivingBackgroundStyle = 'pure' | 'ethereal' | 'signature' | 'cinema';

export type LivingBackgroundTestVariant =
  | 'luminous_elegance' // A. Elegancia luminosa
  | 'dazzling_sparkles' // B. Destellos deslumbrantes
  | 'interactive_cinema'; // C. Iluminación cinematográfica interactiva

interface AureviaLivingBackgroundProps {
  config: InvitationConfig;
  enabled?: boolean;
  style?: LivingBackgroundStyle;
  intensity?: number; // 0.4 - 1.4
  variant?: LivingBackgroundTestVariant;
  className?: string;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [197, 160, 89];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function hexToRgb(hex: string): string {
  const [r, g, b] = parseHexRgb(hex);
  return `${r}, ${g}, ${b}`;
}

function isDarkHex(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

function ensureVisibleDustRgb(accentHex: string, secondaryHex: string, darkBg: boolean): string {
  const [r, g, b] = parseHexRgb(accentHex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (darkBg && lum < 0.35) {
    const [sr, sg, sb] = parseHexRgb(secondaryHex);
    const sLum = (0.299 * sr + 0.587 * sg + 0.114 * sb) / 255;
    if (sLum >= 0.45) return `${sr}, ${sg}, ${sb}`;
    return '232, 212, 162';
  }
  return `${r}, ${g}, ${b}`;
}

/**
 * AureviaLivingBackground — Componente ambiental único y reutilizable.
 * Combina:
 * A. Silk Flow (ondas de luz orgánica)
 * B. Luminous Dust (partículas multicapa + destellos 4-puntas)
 * C. Living Reflections (resplandores cerca de portada, marco y secciones)
 * D. Interactive Atmosphere (respuesta sutil al cursor/scroll sin bloquear interacción)
 */
export function AureviaLivingBackground({
  config,
  enabled,
  style = 'signature',
  intensity,
  variant,
  className = 'fixed inset-0 z-0',
}: AureviaLivingBackgroundProps) {
  const { reducedMotion } = useMotionPreferences();
  const { ref: rootRef, isVisible } = useViewportVisibility<HTMLDivElement>({
    once: false,
    threshold: 0.02,
  });
  const interactiveLayerRef = useRef<HTMLDivElement | null>(null);

  const motion = config.motion;
  const explicitlyDisabled = Boolean(
    motion &&
      motion.ambientPrimaryEffect === 'none' &&
      (motion.ambientSecondaryEffect ?? 'none') === 'none' &&
      !motion.particlesEnabled &&
      motion.lightingEffect === 'none',
  );
  const isEnabled = enabled ?? !explicitlyDisabled;

  const effectiveIntensity = useMemo(() => {
    if (typeof intensity === 'number') return intensity;
    if (typeof motion?.ambientOpacity === 'number') {
      return Math.max(0.45, Math.min(1.4, motion.ambientOpacity * 2));
    }
    if (motion?.particlesDensity === 'high') return 1.24;
    return 1;
  }, [intensity, motion?.ambientOpacity, motion?.particlesDensity]);

  const profile = useMemo(() => {
    const darkBg = isDarkHex(config.theme.backgroundColor || '#FDF9F3');
    const accentHex =
      motion?.lightingColor && motion.lightingColor !== '#B99A61'
        ? motion.lightingColor
        : config.theme.accentColor || '#B99A65';
    const secondaryHex = config.theme.secondaryColor || '#E5D2B8';
    const accentRgb = hexToRgb(accentHex);
    const secondaryRgb = hexToRgb(secondaryHex);
    const dustRgb = ensureVisibleDustRgb(accentHex, secondaryHex, darkBg);

    if (variant === 'luminous_elegance') {
      return {
        darkBg,
        accentRgb,
        secondaryRgb,
        dustRgb,
        silkOpacity: 0.78,
        haloOpacity: 0.85,
        dustDensity: 24,
        reflections: true,
        interactive: false,
      };
    }
    if (variant === 'dazzling_sparkles') {
      return {
        darkBg,
        accentRgb,
        secondaryRgb,
        dustRgb,
        silkOpacity: 0.88,
        haloOpacity: 0.92,
        dustDensity: 44,
        reflections: true,
        interactive: false,
      };
    }
    if (variant === 'interactive_cinema') {
      return {
        darkBg,
        accentRgb,
        secondaryRgb,
        dustRgb,
        silkOpacity: 0.95,
        haloOpacity: 1,
        dustDensity: 34,
        reflections: true,
        interactive: true,
      };
    }

    // Intensidad predeterminada calibrada al resultado aprobado de Baby Emma
    const baseDensity =
      style === 'pure' ? 16 : style === 'ethereal' ? 24 : style === 'cinema' ? 40 : 34;

    return {
      darkBg,
      accentRgb,
      secondaryRgb,
      dustRgb,
      silkOpacity: Math.min(1, (style === 'pure' ? 0.55 : 0.95) * effectiveIntensity),
      haloOpacity: Math.min(1, 1 * effectiveIntensity),
      dustDensity: Math.max(10, Math.round(baseDensity * effectiveIntensity)),
      reflections: style !== 'pure',
      interactive: style === 'signature' || style === 'cinema',
    };
  }, [
    config.theme.backgroundColor,
    config.theme.accentColor,
    config.theme.secondaryColor,
    motion?.lightingColor,
    style,
    effectiveIntensity,
    variant,
  ]);

  // D. Interactive Atmosphere: respuesta suave al cursor y al scroll
  useEffect(() => {
    if (reducedMotion || !isEnabled || !isVisible || !profile.interactive) return;
    const layer = interactiveLayerRef.current;
    if (!layer) return;

    let targetX = 0;
    let targetY = 0;
    let currX = 0;
    let currY = 0;
    let raf = 0;

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 28;
      targetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 22;
    };

    const onScroll = () => {
      targetY = ((window.scrollY % 600) / 600 - 0.5) * 18;
    };

    const tick = () => {
      currX += (targetX - currX) * 0.06;
      currY += (targetY - currY) * 0.06;
      layer.style.transform = `translate3d(${currX.toFixed(1)}px, ${currY.toFixed(1)}px, 0)`;
      raf = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    raf = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(raf);
    };
  }, [reducedMotion, isEnabled, isVisible, profile.interactive]);

  if (!isEnabled || reducedMotion) return null;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const effectiveDensity = isMobile
    ? Math.max(12, Math.round(profile.dustDensity * 0.65))
    : profile.dustDensity;

  const blobPrimaryCore = profile.darkBg
    ? `rgba(${profile.secondaryRgb}, 0.24)`
    : 'rgba(255,247,230,0.92)';
  const blobBottomCore = profile.darkBg
    ? `rgba(${profile.secondaryRgb}, 0.2)`
    : 'rgba(255,247,230,0.85)';
  const reflectionCore = profile.darkBg
    ? `rgba(${profile.secondaryRgb}, 0.16)`
    : 'rgba(255,250,238,0.45)';

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden ${className}`}
    >
      {/* A. SILK FLOW — Ondas orgánicas de luz perlada y champaña */}
      <div
        ref={interactiveLayerRef}
        className="absolute inset-0 will-change-transform"
        style={{ opacity: profile.silkOpacity }}
      >
        <div
          className="absolute -left-24 -top-20 h-[420px] w-[420px] rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, ${blobPrimaryCore} 0%, rgba(${profile.accentRgb},0.36) 46%, transparent 72%)`,
            animation: 'aureviaBokehFloat 10s ease-in-out infinite alternate',
          }}
        />
        <div
          className="absolute right-[-14%] top-[24%] h-[380px] w-[380px] rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, rgba(${profile.secondaryRgb},${profile.darkBg ? 0.24 : 0.55}) 0%, rgba(${profile.accentRgb},0.28) 52%, transparent 74%)`,
            animation: 'aureviaBokehFloat 13s ease-in-out 1.2s infinite alternate-reverse',
          }}
        />
        <div
          className="absolute -bottom-24 left-[16%] h-[390px] w-[390px] rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, ${blobBottomCore} 0%, rgba(${profile.accentRgb},0.3) 48%, transparent 74%)`,
            animation: 'aureviaBokehFloat 12s ease-in-out 0.6s infinite alternate',
          }}
        />
      </div>

      {/* B. LUMINOUS DUST — Partículas multicapa + destellos 4-puntas */}
      {isVisible && (
        <div className="absolute inset-0" style={{ opacity: profile.haloOpacity }}>
          <GoldenDust density={effectiveDensity} color={profile.dustRgb} />
        </div>
      )}

      {/* C. LIVING REFLECTIONS — Reflejos perlados cerca de portada, marco y cierre */}
      {profile.reflections && (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 65% 28% at 50% 24%, ${reflectionCore} 0%, rgba(${profile.accentRgb},0.14) 55%, transparent 100%)`,
          }}
        />
      )}
    </div>
  );
}
