import { useMemo } from 'react';
import {
  AmbientGlow,
  CinematicLight,
  CrystalLight,
  GoldenBokeh,
  GoldenDust,
  PetalFlow,
  SilkMotion,
} from '@/components/cinematic/LightingEffects';
import { useMotionPreferences, useViewportVisibility } from '@/components/cinematic/MotionContext';
import type { AmbientEffectId, InvitationConfig } from '@/types/template.types';

export interface AmbientEffectMeta {
  id: AmbientEffectId;
  label: string;
  subtitle: string;
  categoryHint: string;
}

export const AMBIENT_EFFECT_CATALOG: AmbientEffectMeta[] = [
  { id: 'none', label: 'Sin efecto', subtitle: 'Superficie limpia y serena.', categoryHint: 'Minimalista' },
  { id: 'golden_dust', label: 'Golden Dust', subtitle: 'Polvo dorado fino con desplazamiento orgánico.', categoryHint: 'Bodas · Galas' },
  { id: 'champagne_lights', label: 'Champagne Lights', subtitle: 'Reflejos cálidos y luces ambientales desenfocadas.', categoryHint: 'Bodas · Cumpleaños' },
  { id: 'silk_motion', label: 'Silk Motion', subtitle: 'Ondulaciones elegantes inspiradas en tejidos satinados.', categoryHint: 'Bodas · XV Años' },
  { id: 'floating_petals', label: 'Floating Petals', subtitle: 'Pétalos flotantes con rotación y caída orgánica.', categoryHint: 'Bodas · Floral' },
  { id: 'botanical_motion', label: 'Botanical Motion', subtitle: 'Hojas y trazos botánicos con movimiento natural.', categoryHint: 'Jardín · Campestre' },
  { id: 'crystal_glow', label: 'Crystal Glow', subtitle: 'Destellos nacarados y reflejos cristalinos.', categoryHint: 'XV Años · Gala' },
  { id: 'celestial_dreams', label: 'Celestial Dreams', subtitle: 'Estrellas suaves y destellos celestiales delicados.', categoryHint: 'Baby Shower · XV' },
  { id: 'floating_clouds', label: 'Floating Clouds', subtitle: 'Nubes etéreas con desplazamiento lento y profundidad.', categoryHint: 'Baby Shower' },
  { id: 'editorial_lines', label: 'Editorial Lines', subtitle: 'Líneas arquitectónicas con trazo geométrico refinado.', categoryHint: 'Corporativos · Moderno' },
  { id: 'aurora_light', label: 'Aurora Light', subtitle: 'Degradados luminosos suaves adaptados a la paleta.', categoryHint: 'Cumpleaños · Gala' },
  { id: 'pearl_reflections', label: 'Pearl Reflections', subtitle: 'Reflejos nacarados de perla sobre papel luminoso.', categoryHint: 'XV Años · Bodas' },
  { id: 'celebration_sparkle', label: 'Celebration Sparkle', subtitle: 'Destellos festivos sofisticados sin ruido visual.', categoryHint: 'Cumpleaños · Brindis' },
  { id: 'watercolor_motion', label: 'Watercolor Motion', subtitle: 'Velos suaves de acuarela orgánica en movimiento.', categoryHint: 'Baby Shower · Romántico' },
  { id: 'luxury_spotlight', label: 'Luxury Spotlight', subtitle: 'Iluminación ambiental escénica que recorre la portada.', categoryHint: 'Graduaciones · Gala' },
];

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return '185, 154, 97';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '185, 154, 97';
  return `${r}, ${g}, ${b}`;
}

export function resolveEffectiveAmbientEffects(config: InvitationConfig): {
  primary: AmbientEffectId;
  secondary: AmbientEffectId;
  color: string;
  opacity: number;
  density: 'low' | 'medium' | 'high';
  speedMs: number;
} {
  const m = config.motion;
  const color = m?.lightingColor || config.theme.accentColor || '#B99A65';
  const opacity = m?.ambientOpacity ?? (m?.lightingIntensity === 'medium' ? 0.88 : 0.65);
  const density = m?.particlesDensity ?? 'low';
  const speedMs = m?.ambientSpeed === 'lively' ? 5000 : m?.ambientSpeed === 'slow' ? 11000 : 8000;

  let primary: AmbientEffectId = m?.ambientPrimaryEffect ?? 'none';
  if (primary === 'none') {
    if (m?.particlesEnabled) {
      if (m.particlesType === 'golden_dust') primary = 'golden_dust';
      else if (m.particlesType === 'petals') primary = 'floating_petals';
      else if (m.particlesType === 'bokeh') primary = 'champagne_lights';
      else if (m.particlesType === 'crystal') primary = 'crystal_glow';
    }
    if (primary === 'none') {
      if (m?.lightingEffect === 'cinematic_light') primary = 'luxury_spotlight';
      else if (m?.lightingEffect === 'silk_motion') primary = 'silk_motion';
      else if (m?.lightingEffect === 'crystal_light') primary = 'crystal_glow';
      else if (m?.lightingEffect === 'ambient_glow') primary = 'aurora_light';
    }
  }

  const secondary: AmbientEffectId =
    m?.ambientSecondaryEffect && m.ambientSecondaryEffect !== primary
      ? m.ambientSecondaryEffect
      : 'none';

  return { primary, secondary, color, opacity, density, speedMs };
}

function SingleAmbientEffect({
  effect,
  color,
  density,
  speedMs,
  active,
}: {
  effect: AmbientEffectId;
  color: string;
  density: 'low' | 'medium' | 'high';
  speedMs: number;
  active: boolean;
}) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const countScale = isMobile ? 0.65 : 1;
  const baseCount = density === 'high' ? 26 : density === 'medium' ? 18 : 11;
  const scaled = Math.max(5, Math.round(baseCount * countScale));
  const rgb = hexToRgbTuple(color);

  if (effect === 'none' || !active) return null;

  switch (effect) {
    case 'golden_dust':
      return <GoldenDust density={scaled} color={rgb} />;
    case 'champagne_lights':
      return <GoldenBokeh count={Math.min(7, Math.max(3, Math.round(scaled / 3)))} tone="champagne" />;
    case 'silk_motion':
      return <SilkMotion tone="ivory" />;
    case 'floating_petals':
      return <PetalFlow count={Math.min(14, Math.max(5, Math.round(scaled * 0.7)))} />;
    case 'crystal_glow':
      return <CrystalLight />;
    case 'aurora_light':
      return <AmbientGlow color={`${color}42`} position="center" />;
    case 'luxury_spotlight':
      return <CinematicLight intensity={density === 'high' ? 'medium' : 'soft'} />;
    case 'botanical_motion':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <svg
              key={i}
              width="36"
              height="36"
              viewBox="0 0 36 36"
              fill="none"
              className="absolute opacity-35"
              style={{
                left: `${12 + i * 24}%`,
                top: `${16 + (i % 2) * 44}%`,
                color,
                animation: `aureviaFloatSlow ${speedMs / 1000 + i}s ease-in-out ${i * 0.6}s infinite`,
              }}
            >
              <path
                d="M8 28C12 18 19 11 28 8C25 18 18 25 8 28Z"
                stroke="currentColor"
                strokeWidth="1.2"
                fill="currentColor"
                fillOpacity="0.12"
              />
            </svg>
          ))}
        </div>
      );
    case 'celestial_dreams':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <svg
              key={i}
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              className="absolute opacity-45"
              style={{
                left: `${(i * 17 + 8) % 88}%`,
                top: `${(i * 23 + 10) % 78}%`,
                color,
                animation: `aureviaFloatSlow ${5 + (i % 3)}s ease-in-out ${i * 0.5}s infinite`,
              }}
            >
              <path
                d="M12 2L14 9.5L21.5 12L14 14.5L12 22L10 14.5L2.5 12L10 9.5L12 2Z"
                stroke="currentColor"
                strokeWidth="1.2"
                fill="currentColor"
                fillOpacity="0.18"
              />
            </svg>
          ))}
        </div>
      );
    case 'floating_clouds':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="absolute rounded-full blur-2xl"
              style={{
                left: `${10 + i * 32}%`,
                top: `${12 + (i % 2) * 28}%`,
                width: 180 + i * 30,
                height: 70 + i * 12,
                background: `radial-gradient(ellipse, rgba(255,253,250,0.75) 0%, ${color}22 65%, transparent 100%)`,
                animation: `aureviaBokehFloat ${speedMs / 1000 + i * 2}s ease-in-out infinite alternate`,
              }}
            />
          ))}
        </div>
      );
    case 'editorial_lines':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div
            className="absolute inset-x-8 top-6 h-px opacity-30"
            style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
          />
          <div
            className="absolute inset-x-8 bottom-6 h-px opacity-30"
            style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
          />
          <div
            className="absolute inset-y-8 left-6 w-px opacity-25"
            style={{ background: `linear-gradient(180deg, transparent, ${color}, transparent)` }}
          />
          <div
            className="absolute inset-y-8 right-6 w-px opacity-25"
            style={{ background: `linear-gradient(180deg, transparent, ${color}, transparent)` }}
          />
        </div>
      );
    case 'pearl_reflections':
      return (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at 20% 20%, rgba(255,253,250,0.75) 0%, transparent 45%), radial-gradient(circle at 80% 75%, ${color}24 0%, transparent 50%)`,
          }}
        />
      );
    case 'celebration_sparkle':
      return <GoldenDust density={Math.min(28, scaled + 6)} color={rgb} />;
    case 'watercolor_motion':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div
            className="absolute -left-16 -top-16 h-80 w-80 rounded-full blur-3xl opacity-55"
            style={{
              background: `radial-gradient(circle, ${color}62, rgba(247,225,205,0.45) 50%, transparent 72%)`,
              animation: `aureviaBokehFloat ${speedMs / 1000 + 2}s ease-in-out infinite alternate`,
            }}
          />
          <div
            className="absolute right-[-12%] top-[22%] h-72 w-72 rounded-full blur-3xl opacity-45"
            style={{
              background: `radial-gradient(circle, rgba(237,226,210,0.72), ${color}42 55%, transparent 74%)`,
              animation: `aureviaBokehFloat ${speedMs / 1000 + 3.5}s ease-in-out 1s infinite alternate-reverse`,
            }}
          />
          <div
            className="absolute -bottom-16 -right-12 h-80 w-80 rounded-full blur-3xl opacity-50"
            style={{
              background: `radial-gradient(circle, ${color}55, rgba(255,244,224,0.42) 52%, transparent 72%)`,
              animation: `aureviaBokehFloat ${speedMs / 1000 + 4}s ease-in-out 0.5s infinite alternate`,
            }}
          />
        </div>
      );
    default:
      return null;
  }
}

/**
 * Motor compartido de Ambientación Visual.
 * - Respeta prefers-reduced-motion.
 * - Se pausa automáticamente fuera del viewport.
 * - No captura eventos táctiles (pointer-events-none).
 */
export function AmbientSceneLayer({
  config,
  className = '',
}: {
  config: InvitationConfig;
  className?: string;
}) {
  const { reducedMotion } = useMotionPreferences();
  const { ref, isVisible } = useViewportVisibility<HTMLDivElement>({ once: false, threshold: 0.02 });
  const resolved = useMemo(() => resolveEffectiveAmbientEffects(config), [config]);

  if (reducedMotion || (resolved.primary === 'none' && resolved.secondary === 'none')) {
    return null;
  }

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${className}`}
      style={{ opacity: resolved.opacity }}
    >
      <SingleAmbientEffect
        effect={resolved.primary}
        color={resolved.color}
        density={resolved.density}
        speedMs={resolved.speedMs}
        active={isVisible}
      />
      {resolved.secondary !== 'none' && (
        <SingleAmbientEffect
          effect={resolved.secondary}
          color={resolved.color}
          density="low"
          speedMs={resolved.speedMs}
          active={isVisible}
        />
      )}
    </div>
  );
}
