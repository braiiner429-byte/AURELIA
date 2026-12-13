import type { InvitationConfig, TemplateCategory, TemplateId } from '@/types/template.types';

export type SignatureMotionProfileId =
  | 'classic_romance'
  | 'royal_gold'
  | 'soft_celebration'
  | 'modern_party'
  | 'editorial_luxury'
  | 'corporate_elegance';

export interface SignatureMotionProfile {
  id: SignatureMotionProfileId;
  label: string;
  intensity: number;
  speedMultiplier: number;
  particleDensity: number;
  mobileParticleDensity: number;
  lightingRgb: string;
  revealStyle: 'mask' | 'curtain' | 'slide' | 'scale';
  depthParallaxPx: number;
  ambientBotanical: boolean;
  goldSweepEnabled: boolean;
}

export const SIGNATURE_MOTION_PROFILES: Record<SignatureMotionProfileId, SignatureMotionProfile> = {
  classic_romance: {
    id: 'classic_romance',
    label: 'Classic Romance',
    intensity: 0.85,
    speedMultiplier: 1.0,
    particleDensity: 14,
    mobileParticleDensity: 8,
    lightingRgb: '185, 154, 97',
    revealStyle: 'mask',
    depthParallaxPx: 14,
    ambientBotanical: true,
    goldSweepEnabled: true,
  },
  royal_gold: {
    id: 'royal_gold',
    label: 'Royal Gold',
    intensity: 1.0,
    speedMultiplier: 0.95,
    particleDensity: 18,
    mobileParticleDensity: 10,
    lightingRgb: '212, 175, 55',
    revealStyle: 'curtain',
    depthParallaxPx: 18,
    ambientBotanical: true,
    goldSweepEnabled: true,
  },
  soft_celebration: {
    id: 'soft_celebration',
    label: 'Soft Celebration',
    intensity: 0.65,
    speedMultiplier: 1.15,
    particleDensity: 10,
    mobileParticleDensity: 6,
    lightingRgb: '201, 162, 126',
    revealStyle: 'scale',
    depthParallaxPx: 10,
    ambientBotanical: true,
    goldSweepEnabled: true,
  },
  modern_party: {
    id: 'modern_party',
    label: 'Modern Party',
    intensity: 0.95,
    speedMultiplier: 0.82,
    particleDensity: 16,
    mobileParticleDensity: 9,
    lightingRgb: '223, 198, 156',
    revealStyle: 'slide',
    depthParallaxPx: 16,
    ambientBotanical: false,
    goldSweepEnabled: true,
  },
  editorial_luxury: {
    id: 'editorial_luxury',
    label: 'Editorial Luxury',
    intensity: 0.8,
    speedMultiplier: 1.05,
    particleDensity: 12,
    mobileParticleDensity: 7,
    lightingRgb: '185, 154, 101',
    revealStyle: 'mask',
    depthParallaxPx: 12,
    ambientBotanical: false,
    goldSweepEnabled: true,
  },
  corporate_elegance: {
    id: 'corporate_elegance',
    label: 'Corporate Elegance',
    intensity: 0.55,
    speedMultiplier: 0.9,
    particleDensity: 8,
    mobileParticleDensity: 4,
    lightingRgb: '198, 165, 107',
    revealStyle: 'mask',
    depthParallaxPx: 8,
    ambientBotanical: false,
    goldSweepEnabled: false,
  },
};

function inferProfileId(
  templateId: TemplateId,
  category?: TemplateCategory,
): SignatureMotionProfileId {
  const id = templateId as string;
  if (category === 'quinceanera' || id === 'royal_emerald' || id === 'royal_champagne' || id === 'xv_glam') {
    return 'royal_gold';
  }
  if (category === 'baby_shower' || id === 'sweet_bloom' || id === 'little_dream') {
    return 'soft_celebration';
  }
  if (category === 'birthday_vip' || id === 'golden_night') {
    return 'modern_party';
  }
  if (category === 'corporate' || id === 'executive_black' || id === 'modern_summit') {
    return 'corporate_elegance';
  }
  if (id === 'luxury_classic' || id === 'modern_pearl' || id === 'golden_achievement') {
    return 'editorial_luxury';
  }
  return 'classic_romance';
}

function hexToRgbTuple(hex: string): string | null {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return true;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.55;
}

/**
 * Resuelve la configuración de movimiento efectiva heredando el perfil,
 * colores, intensidad y preferencias de Studio sin duplicar lógica por plantilla.
 */
export function resolveSignatureMotionProfile(config: InvitationConfig): SignatureMotionProfile & {
  animationsEnabled: boolean;
  particlesEnabled: boolean;
  isLightTheme: boolean;
  accentInkColor: string;
} {
  const m = config.motion;
  const profileId =
    m?.signatureMotionProfile ?? inferProfileId(config.templateId, config.templateCategory);
  const base = SIGNATURE_MOTION_PROFILES[profileId];

  const speedFactor =
    m?.ambientSpeed === 'lively' ? 0.78 : m?.ambientSpeed === 'slow' ? 1.2 : base.speedMultiplier;
  const densityFactor =
    m?.particlesDensity === 'high' ? 1.2 : m?.particlesDensity === 'medium' ? 1.0 : 0.85;

  const isLightTheme = isLightHex(config.theme.backgroundColor);
  // Mejora de legibilidad: en fondos blancos/marfil oscurece sutilmente el tono de texto acento
  // manteniendo el oro metálico original para bordes, ornamentos y destellos.
  const accentInkColor = isLightTheme
    ? `color-mix(in srgb, ${config.theme.accentColor} 42%, ${config.theme.textColor})`
    : config.theme.accentColor;

  const animationsEnabled = m?.sectionTransition !== 'none';
  const particlesEnabled =
    animationsEnabled &&
    (m?.particlesEnabled !== false || profileId === 'royal_gold' || profileId === 'classic_romance');

  const lightingRgb =
    hexToRgbTuple(m?.lightingColor || config.theme.accentColor) ?? base.lightingRgb;

  return {
    ...base,
    speedMultiplier: speedFactor,
    particleDensity: Math.max(6, Math.round(base.particleDensity * densityFactor)),
    mobileParticleDensity: Math.max(4, Math.round(base.mobileParticleDensity * densityFactor)),
    lightingRgb,
    goldSweepEnabled: m?.goldSweepEnabled ?? base.goldSweepEnabled,
    animationsEnabled,
    particlesEnabled,
    isLightTheme,
    accentInkColor,
  };
}
