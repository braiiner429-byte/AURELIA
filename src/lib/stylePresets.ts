import type { InvitationThemeTokens, TemplateId } from '@/types/template.types';

export type StylePresetId =
  | 'romantic_ivory'
  | 'royal_emerald'
  | 'golden_night'
  | 'royal_sapphire'
  | 'rose_elegance'
  | 'modern_pearl'
  | 'burgundy_prestige'
  | 'botanical_essence';

export interface UniversalStylePreset {
  id: StylePresetId;
  name: string;
  subtitle: string;
  baseTemplateId: TemplateId;
  occasionHint: string;
  isDark: boolean;
  theme: InvitationThemeTokens;
  identity: {
    buttonStyle: 'pill' | 'editorial' | 'outline_gold';
    cardStyle: 'elevated' | 'bordered' | 'glass';
    texture: 'none' | 'linen' | 'silk' | 'marble';
    ornamentStyle: 'classic' | 'botanical' | 'geometric' | 'minimal';
    backgroundPattern: 'solid' | 'radial_glow' | 'soft_gradient';
  };
  recommendedMotion: {
    introType:
      | 'envelope_seal'
      | 'monogram_reveal'
      | 'silk_curtains'
      | 'cinematic_light'
      | 'number_reveal'
      | 'photo_fade'
      | 'minimalist';
    particlesType: 'golden_dust' | 'petals' | 'bokeh' | 'crystal' | 'none';
    lightingEffect: 'ambient_glow' | 'cinematic_light' | 'silk_motion' | 'crystal_light' | 'none';
    lightingColor: string;
  };
}

export const UNIVERSAL_STYLE_PRESETS: Record<StylePresetId, UniversalStylePreset> = {
  romantic_ivory: {
    id: 'romantic_ivory',
    name: 'Romantic Ivory',
    subtitle: 'Marfil cálido, oro champaña y suavidad editorial clásica.',
    baseTemplateId: 'luxury_classic',
    occasionHint: 'Bodas y Aniversarios',
    isDark: false,
    theme: {
      primaryColor: '#193B32',
      secondaryColor: '#585E58',
      accentColor: '#B99A61',
      backgroundColor: '#FAF8F3',
      surfaceColor: '#FFFFFF',
      textColor: '#202320',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    identity: {
      buttonStyle: 'pill',
      cardStyle: 'elevated',
      texture: 'silk',
      ornamentStyle: 'classic',
      backgroundPattern: 'radial_glow',
    },
    recommendedMotion: {
      introType: 'envelope_seal',
      particlesType: 'petals',
      lightingEffect: 'silk_motion',
      lightingColor: '#B99A61',
    },
  },
  royal_emerald: {
    id: 'royal_emerald',
    name: 'Royal Emerald',
    subtitle: 'Esmeralda profundo, oro metálico y detalles botánicos.',
    baseTemplateId: 'royal_emerald',
    occasionHint: 'XV Años y Galas',
    isDark: false,
    theme: {
      primaryColor: '#193B32',
      secondaryColor: '#235044',
      accentColor: '#B99A61',
      backgroundColor: '#FAF8F3',
      surfaceColor: '#FFFFFF',
      textColor: '#14261F',
      fontHeading: 'Cinzel',
      fontBody: 'Manrope',
    },
    identity: {
      buttonStyle: 'editorial',
      cardStyle: 'bordered',
      texture: 'marble',
      ornamentStyle: 'botanical',
      backgroundPattern: 'soft_gradient',
    },
    recommendedMotion: {
      introType: 'number_reveal',
      particlesType: 'golden_dust',
      lightingEffect: 'cinematic_light',
      lightingColor: '#D4AF37',
    },
  },
  golden_night: {
    id: 'golden_night',
    name: 'Golden Night',
    subtitle: 'Grafito nocturno, negro profundo y destellos de oro metálico.',
    baseTemplateId: 'golden_night',
    occasionHint: 'Cumpleaños VIP y Fiestas de Noche',
    isDark: true,
    theme: {
      primaryColor: '#D4AF37',
      secondaryColor: '#252A34',
      accentColor: '#D4AF37',
      backgroundColor: '#0C0E12',
      surfaceColor: '#161922',
      textColor: '#FAF8F3',
      fontHeading: 'Cinzel',
      fontBody: 'Manrope',
    },
    identity: {
      buttonStyle: 'outline_gold',
      cardStyle: 'glass',
      texture: 'none',
      ornamentStyle: 'geometric',
      backgroundPattern: 'radial_glow',
    },
    recommendedMotion: {
      introType: 'cinematic_light',
      particlesType: 'bokeh',
      lightingEffect: 'ambient_glow',
      lightingColor: '#D4AF37',
    },
  },
  royal_sapphire: {
    id: 'royal_sapphire',
    name: 'Royal Sapphire',
    subtitle: 'Azul zafiro nocturno con reflejos cristalinos y plata dorada.',
    baseTemplateId: 'golden_night',
    occasionHint: 'Galas de Noche y XV Años',
    isDark: true,
    theme: {
      primaryColor: '#93C5FD',
      secondaryColor: '#1E3A5F',
      accentColor: '#D4AF37',
      backgroundColor: '#0B1628',
      surfaceColor: '#13223B',
      textColor: '#F4F7FB',
      fontHeading: 'Cinzel',
      fontBody: 'Manrope',
    },
    identity: {
      buttonStyle: 'outline_gold',
      cardStyle: 'glass',
      texture: 'silk',
      ornamentStyle: 'geometric',
      backgroundPattern: 'radial_glow',
    },
    recommendedMotion: {
      introType: 'monogram_reveal',
      particlesType: 'crystal',
      lightingEffect: 'crystal_light',
      lightingColor: '#93C5FD',
    },
  },
  rose_elegance: {
    id: 'rose_elegance',
    name: 'Rose Elegance',
    subtitle: 'Rosa empolvado, marfil suave y oro rosado delicado.',
    baseTemplateId: 'luxury_classic',
    occasionHint: 'Bodas Románticas y XV Años',
    isDark: false,
    theme: {
      primaryColor: '#7A3E48',
      secondaryColor: '#A66E76',
      accentColor: '#C59B76',
      backgroundColor: '#FCF8F7',
      surfaceColor: '#FFFFFF',
      textColor: '#3A2327',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    identity: {
      buttonStyle: 'pill',
      cardStyle: 'elevated',
      texture: 'silk',
      ornamentStyle: 'classic',
      backgroundPattern: 'soft_gradient',
    },
    recommendedMotion: {
      introType: 'silk_curtains',
      particlesType: 'petals',
      lightingEffect: 'ambient_glow',
      lightingColor: '#C59B76',
    },
  },
  modern_pearl: {
    id: 'modern_pearl',
    name: 'Modern Pearl',
    subtitle: 'Minimalismo blanco perla, arena suave y líneas arquitectónicas.',
    baseTemplateId: 'luxury_classic',
    occasionHint: 'Bodas Contemporáneas y Corporativos',
    isDark: false,
    theme: {
      primaryColor: '#202320',
      secondaryColor: '#6B7280',
      accentColor: '#B99A61',
      backgroundColor: '#F8F7F4',
      surfaceColor: '#FFFFFF',
      textColor: '#202320',
      fontHeading: 'Playfair Display',
      fontBody: 'Inter',
    },
    identity: {
      buttonStyle: 'editorial',
      cardStyle: 'bordered',
      texture: 'linen',
      ornamentStyle: 'minimal',
      backgroundPattern: 'solid',
    },
    recommendedMotion: {
      introType: 'minimalist',
      particlesType: 'none',
      lightingEffect: 'crystal_light',
      lightingColor: '#B99A61',
    },
  },
  burgundy_prestige: {
    id: 'burgundy_prestige',
    name: 'Burgundy Prestige',
    subtitle: 'Borgoña profundo, crema cálida y oro envejecido de etiqueta.',
    baseTemplateId: 'luxury_classic',
    occasionHint: 'Bodas de Invierno y Aniversarios',
    isDark: false,
    theme: {
      primaryColor: '#5B1A24',
      secondaryColor: '#7E2B37',
      accentColor: '#C5A059',
      backgroundColor: '#FAF5F2',
      surfaceColor: '#FFFFFF',
      textColor: '#2C1418',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Montserrat',
    },
    identity: {
      buttonStyle: 'editorial',
      cardStyle: 'elevated',
      texture: 'linen',
      ornamentStyle: 'classic',
      backgroundPattern: 'radial_glow',
    },
    recommendedMotion: {
      introType: 'envelope_seal',
      particlesType: 'golden_dust',
      lightingEffect: 'ambient_glow',
      lightingColor: '#C5A059',
    },
  },
  botanical_essence: {
    id: 'botanical_essence',
    name: 'Botanical Essence',
    subtitle: 'Verde salvia natural, lino marfil y frescura al aire libre.',
    baseTemplateId: 'royal_emerald',
    occasionHint: 'Bodas Campestres y Haciendas',
    isDark: false,
    theme: {
      primaryColor: '#2D4A3E',
      secondaryColor: '#5B7A6B',
      accentColor: '#B99A61',
      backgroundColor: '#F7F8F4',
      surfaceColor: '#FFFFFF',
      textColor: '#1F2F28',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    identity: {
      buttonStyle: 'pill',
      cardStyle: 'bordered',
      texture: 'linen',
      ornamentStyle: 'botanical',
      backgroundPattern: 'soft_gradient',
    },
    recommendedMotion: {
      introType: 'photo_fade',
      particlesType: 'petals',
      lightingEffect: 'silk_motion',
      lightingColor: '#B99A61',
    },
  },
};

export const UNIVERSAL_STYLE_LIST = Object.values(UNIVERSAL_STYLE_PRESETS);
