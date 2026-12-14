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
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '197, 160, 89';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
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
  enabled = true,
  style = 'signature',
  intensity = 1,
  variant,
}: AureviaLivingBackgroundProps) {
  const { reducedMotion } = useMotionPreferences();
  const { ref: rootRef, isVisible } = useViewportVisibility<HTMLDivElement>({
    once: false,
    threshold: 0.02,
  });
  const interactiveLayerRef = useRef<HTMLDivElement | null>(null);

  const profile = useMemo(() => {
    const accentRgb = hexToRgb(config.theme.accentColor || '#B99A65');
    const secondaryRgb = hexToRgb(config.theme.secondaryColor || '#E5D2B8');

    // Adaptación automática según ocasión si no hay variante explícita
    const occasionBoost =
      config.templateCategory === 'quinceanera'
        ? 1.15
        : config.templateCategory === 'baby_shower'
          ? 1.05
          : config.templateCategory === 'corporate'
            ? 0.72
            : 1.0;

    if (variant === 'luminous_elegance') {
      return {
        accentRgb,
        secondaryRgb,
        silkOpacity: 0.78,
        haloOpacity: 0.85,
        dustDensity: 24,
        reflections: true,
        interactive: false,
      };
    }
    if (variant === 'dazzling_sparkles') {
      return {
        accentRgb,
        secondaryRgb,
        silkOpacity: 0.88,
        haloOpacity: 0.92,
        dustDensity: 44,
        reflections: true,
        interactive: false,
      };
    }
    if (variant === 'interactive_cinema') {
      return {
        accentRgb,
        secondaryRgb,
        silkOpacity: 0.95,
        haloOpacity: 1,
        dustDensity: 34,
        reflections: true,
        interactive: true,
      };
    }

    const baseDensity =
      style === 'pure' ? 12 : style === 'ethereal' ? 22 : style === 'cinema' ? 38 : 30;

    return {
      accentRgb,
      secondaryRgb,
      silkOpacity: Math.min(1, (style === 'pure' ? 0.5 : 0.82) * intensity),
      haloOpacity: Math.min(1, 0.86 * intensity),
      dustDensity: Math.max(8, Math.round(baseDensity * intensity * occasionBoost)),
      reflections: style !== 'pure',
      interactive: style === 'signature' || style === 'cinema',
    };
  }, [config.theme.accentColor, config.theme.secondaryColor, config.templateCategory, style, intensity, variant]);

  // D. Interactive Atmosphere: respuesta suave al cursor y al scroll
  useEffect(() => {
    if (reducedMotion || !enabled || !isVisible || !profile.interactive) return;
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
  }, [reducedMotion, enabled, isVisible, profile.interactive]);

  if (!enabled || reducedMotion) return null;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const effectiveDensity = isMobile
    ? Math.max(12, Math.round(profile.dustDensity * 0.65))
    : profile.dustDensity;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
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
            background: `radial-gradient(circle, rgba(255,247,230,0.92) 0%, rgba(${profile.accentRgb},0.36) 46%, transparent 72%)`,
            animation: 'aureviaBokehFloat 10s ease-in-out infinite alternate',
          }}
        />
        <div
          className="absolute right-[-14%] top-[24%] h-[380px] w-[380px] rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, rgba(${profile.secondaryRgb},0.55) 0%, rgba(${profile.accentRgb},0.28) 52%, transparent 74%)`,
            animation: 'aureviaBokehFloat 13s ease-in-out 1.2s infinite alternate-reverse',
          }}
        />
        <div
          className="absolute -bottom-24 left-[16%] h-[390px] w-[390px] rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, rgba(255,247,230,0.85) 0%, rgba(${profile.accentRgb},0.3) 48%, transparent 74%)`,
            animation: 'aureviaBokehFloat 12s ease-in-out 0.6s infinite alternate',
          }}
        />
      </div>

      {/* B. LUMINOUS DUST — Partículas multicapa + destellos 4-puntas */}
      {isVisible && (
        <div className="absolute inset-0" style={{ opacity: profile.haloOpacity }}>
          <GoldenDust density={effectiveDensity} color={profile.accentRgb} />
        </div>
      )}

      {/* C. LIVING REFLECTIONS — Reflejos perlados cerca de portada, marco y cierre */}
      {profile.reflections && (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 65% 28% at 50% 24%, rgba(255,250,238,0.45) 0%, rgba(${profile.accentRgb},0.14) 55%, transparent 100%)`,
          }}
        />
      )}
    </div>
  );
}
