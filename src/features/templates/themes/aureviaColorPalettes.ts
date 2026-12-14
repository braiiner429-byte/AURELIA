import type {
  AnimationStyle,
  InvitationConfig,
  InvitationThemeTokens,
  IntroType,
} from '@/types/template.types';
import type { SignatureMotionProfileId } from '@/features/templates/motion/signatureMotionSystem';

export type AureviaColorPaletteId =
  | 'royal_emerald'
  | 'champagne_romance'
  | 'rose_elegance'
  | 'midnight_luxury'
  | 'lavender_dreams'
  | 'pearl_white'
  | 'burgundy_cinema'
  | 'golden_obsidian';

export interface AureviaColorPaletteSpec {
  id: AureviaColorPaletteId;
  name: string;
  character: string;
  isDark: boolean;
  theme: InvitationThemeTokens;
  animationStyle: AnimationStyle;
  introType: IntroType;
  particlesType: 'none' | 'golden_dust' | 'petals' | 'bokeh' | 'crystal';
  lightingEffect: 'none' | 'cinematic_light' | 'silk_motion' | 'crystal_light';
  signatureMotionProfile: SignatureMotionProfileId;
  ornamentStyle: 'classic' | 'botanical' | 'geometric' | 'minimal';
  backgroundPattern: 'solid' | 'radial_glow' | 'soft_gradient';
}

export const AUREVIA_COLOR_PALETTES: Record<AureviaColorPaletteId, AureviaColorPaletteSpec> = {
  royal_emerald: {
    id: 'royal_emerald',
    name: 'Royal Emerald',
    character: 'Verde esmeralda y dorado · elegante y cinematográfica',
    isDark: true,
    theme: {
      primaryColor: '#F5E3B3',
      secondaryColor: '#2A5C4D',
      accentColor: '#D4AF37',
      backgroundColor: '#0E241E',
      surfaceColor: '#15332A',
      textColor: '#FAF7F2',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    animationStyle: 'gold_shimmer',
    introType: 'cinematic_light',
    particlesType: 'golden_dust',
    lightingEffect: 'cinematic_light',
    signatureMotionProfile: 'royal_gold',
    ornamentStyle: 'botanical',
    backgroundPattern: 'radial_glow',
  },
  champagne_romance: {
    id: 'champagne_romance',
    name: 'Champagne Romance',
    character: 'Champaña, beige y marfil · cálida y atemporal',
    isDark: false,
    theme: {
      primaryColor: '#4B3D33',
      secondaryColor: '#D9C8B3',
      accentColor: '#B99A65',
      backgroundColor: '#FAF7F2',
      surfaceColor: '#FFFDFA',
      textColor: '#342D27',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    animationStyle: 'editorial_reveal',
    introType: 'monogram_reveal',
    particlesType: 'golden_dust',
    lightingEffect: 'silk_motion',
    signatureMotionProfile: 'classic_romance',
    ornamentStyle: 'classic',
    backgroundPattern: 'soft_gradient',
  },
  rose_elegance: {
    id: 'rose_elegance',
    name: 'Rose Elegance',
    character: 'Rosa antiguo y oro suave · delicada y luminosa',
    isDark: false,
    theme: {
      primaryColor: '#5B3D41',
      secondaryColor: '#D9B6B4',
      accentColor: '#C29B6B',
      backgroundColor: '#FBF6F5',
      surfaceColor: '#FFFDFA',
      textColor: '#3D2B2E',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    animationStyle: 'editorial_reveal',
    introType: 'floral_reveal',
    particlesType: 'petals',
    lightingEffect: 'silk_motion',
    signatureMotionProfile: 'classic_romance',
    ornamentStyle: 'botanical',
    backgroundPattern: 'soft_gradient',
  },
  midnight_luxury: {
    id: 'midnight_luxury',
    name: 'Midnight Luxury',
    character: 'Azul profundo y dorado · intensa y sofisticada',
    isDark: true,
    theme: {
      primaryColor: '#F3DFAA',
      secondaryColor: '#243A66',
      accentColor: '#D4AF37',
      backgroundColor: '#091224',
      surfaceColor: '#111E38',
      textColor: '#F5F7FC',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    animationStyle: 'gold_shimmer',
    introType: 'monogram_reveal',
    particlesType: 'golden_dust',
    lightingEffect: 'cinematic_light',
    signatureMotionProfile: 'royal_gold',
    ornamentStyle: 'classic',
    backgroundPattern: 'radial_glow',
  },
  lavender_dreams: {
    id: 'lavender_dreams',
    name: 'Lavender Dreams',
    character: 'Lavanda, malva y plata · etérea y suave',
    isDark: false,
    theme: {
      primaryColor: '#483954',
      secondaryColor: '#C8B8D6',
      accentColor: '#9C8AA8',
      backgroundColor: '#F8F6FA',
      surfaceColor: '#FFFDFF',
      textColor: '#352A3D',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    animationStyle: 'subtle_fade',
    introType: 'photo_fade',
    particlesType: 'bokeh',
    lightingEffect: 'crystal_light',
    signatureMotionProfile: 'soft_celebration',
    ornamentStyle: 'classic',
    backgroundPattern: 'soft_gradient',
  },
  pearl_white: {
    id: 'pearl_white',
    name: 'Pearl Champagne',
    character: 'Blanco perla y champaña · luminosa y minimalista',
    isDark: false,
    theme: {
      primaryColor: '#2D2723',
      secondaryColor: '#EDE2D2',
      accentColor: '#B99A65',
      backgroundColor: '#FFFDFA',
      surfaceColor: '#FAF7F2',
      textColor: '#342D27',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    animationStyle: 'editorial_reveal',
    introType: 'minimalist',
    particlesType: 'golden_dust',
    lightingEffect: 'silk_motion',
    signatureMotionProfile: 'editorial_luxury',
    ornamentStyle: 'minimal',
    backgroundPattern: 'soft_gradient',
  },
  burgundy_cinema: {
    id: 'burgundy_cinema',
    name: 'Burgundy Cinema',
    character: 'Burdeos y dorado cálido · dramática y editorial',
    isDark: true,
    theme: {
      primaryColor: '#F5DFAA',
      secondaryColor: '#6D2433',
      accentColor: '#D4AF37',
      backgroundColor: '#1C0A0F',
      surfaceColor: '#2A1017',
      textColor: '#FAF5F0',
      fontHeading: 'Cinzel',
      fontBody: 'Manrope',
    },
    animationStyle: 'gold_shimmer',
    introType: 'cinematic_light',
    particlesType: 'bokeh',
    lightingEffect: 'cinematic_light',
    signatureMotionProfile: 'editorial_luxury',
    ornamentStyle: 'classic',
    backgroundPattern: 'radial_glow',
  },
  golden_obsidian: {
    id: 'golden_obsidian',
    name: 'Golden Obsidian',
    character: 'Negro y dorado metálico · sobria y majestuosa',
    isDark: true,
    theme: {
      primaryColor: '#F6E0A2',
      secondaryColor: '#262933',
      accentColor: '#D4AF37',
      backgroundColor: '#0A0B0E',
      surfaceColor: '#13151B',
      textColor: '#FAF6EE',
      fontHeading: 'Cinzel',
      fontBody: 'Manrope',
    },
    animationStyle: 'gold_shimmer',
    introType: 'particle_reveal',
    particlesType: 'golden_dust',
    lightingEffect: 'cinematic_light',
    signatureMotionProfile: 'modern_party',
    ornamentStyle: 'geometric',
    backgroundPattern: 'radial_glow',
  },
};

export const AUREVIA_COLOR_PALETTE_LIST: AureviaColorPaletteSpec[] =
  Object.values(AUREVIA_COLOR_PALETTES);

export function applyColorPaletteToConfig(
  config: InvitationConfig,
  paletteId: AureviaColorPaletteId,
): InvitationConfig {
  const palette = AUREVIA_COLOR_PALETTES[paletteId];
  return {
    ...config,
    animationStyle: palette.animationStyle,
    theme: { ...palette.theme },
    identity: {
      buttonStyle: config.identity?.buttonStyle ?? 'pill',
      cardStyle: config.identity?.cardStyle ?? 'elevated',
      texture: config.identity?.texture ?? 'none',
      ornamentStyle: palette.ornamentStyle,
      backgroundPattern: palette.backgroundPattern,
    },
    motion: {
      ...config.motion,
      introFirstVisitOnly: config.motion?.introFirstVisitOnly ?? true,
      introDurationMs: config.motion?.introDurationMs ?? 2600,
      introHeadline: config.motion?.introHeadline ?? config.honorees,
      titleReveal: config.motion?.titleReveal ?? 'fade',
      photoMotion: config.motion?.photoMotion ?? 'soft_zoom',
      particlesDensity: config.motion?.particlesDensity ?? 'low',
      ambientSpeed: config.motion?.ambientSpeed ?? 'balanced',
      ambientOpacity: config.motion?.ambientOpacity ?? 0.48,
      ambientParticleSize: config.motion?.ambientParticleSize ?? 'md',
      ambientDirection: config.motion?.ambientDirection ?? 'up',
      ambientDepth: config.motion?.ambientDepth ?? 'layered',
      lightingIntensity: config.motion?.lightingIntensity ?? 'soft',
      sectionTransition: config.motion?.sectionTransition ?? 'fade',
      buttonAnimation: config.motion?.buttonAnimation ?? 'shine',
      confettiEnabled: config.motion?.confettiEnabled ?? false,
      parallaxEnabled: config.motion?.parallaxEnabled ?? true,
      introType: palette.introType,
      particlesEnabled: palette.particlesType !== 'none',
      particlesType: palette.particlesType,
      lightingEffect: palette.lightingEffect,
      lightingColor: config.motion?.ambientAutoColor === false ? config.motion.lightingColor : palette.theme.accentColor,
      signatureMotionProfile: palette.signatureMotionProfile,
      goldSweepEnabled: true,
    },
  };
}
