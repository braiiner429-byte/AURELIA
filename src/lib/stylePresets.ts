import type { EventType } from '@/types/event.types';
import type { InvitationThemeTokens, TemplateCategory, TemplateId } from '@/types/template.types';

export type StylePresetId =
  | 'romantic_ivory'
  | 'royal_emerald'
  | 'golden_night'
  | 'royal_sapphire'
  | 'rose_elegance'
  | 'modern_pearl'
  | 'burgundy_prestige'
  | 'botanical_essence'
  | 'sweet_bloom'
  | 'little_dream'
  | 'modern_baby'
  | 'golden_achievement'
  | 'future_motion'
  | 'academic_prestige'
  | 'executive_black'
  | 'business_pulse'
  | 'modern_summit';

export type StyleCategoryGroup = 'baby_shower' | 'graduation' | 'corporate' | 'wedding_xv';

export interface UniversalStylePreset {
  id: StylePresetId;
  name: string;
  subtitle: string;
  categoryGroup: StyleCategoryGroup;
  templateCategory: TemplateCategory;
  suggestedDbEventType: EventType;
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
  // ── BODAS, XV AÑOS Y GALA CLÁSICA (EXISTENTES) ───────────────────────────
  romantic_ivory: {
    id: 'romantic_ivory',
    name: 'Romantic Ivory',
    subtitle: 'Marfil cálido, oro champaña y suavidad editorial clásica.',
    categoryGroup: 'wedding_xv',
    templateCategory: 'wedding',
    suggestedDbEventType: 'wedding',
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
    categoryGroup: 'wedding_xv',
    templateCategory: 'quinceanera',
    suggestedDbEventType: 'quinceanera',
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
    categoryGroup: 'wedding_xv',
    templateCategory: 'birthday_vip',
    suggestedDbEventType: 'birthday_vip',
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
    categoryGroup: 'wedding_xv',
    templateCategory: 'quinceanera',
    suggestedDbEventType: 'quinceanera',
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
    categoryGroup: 'wedding_xv',
    templateCategory: 'wedding',
    suggestedDbEventType: 'wedding',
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
    categoryGroup: 'wedding_xv',
    templateCategory: 'wedding',
    suggestedDbEventType: 'wedding',
    baseTemplateId: 'luxury_classic',
    occasionHint: 'Bodas Contemporáneas',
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
    categoryGroup: 'wedding_xv',
    templateCategory: 'wedding',
    suggestedDbEventType: 'wedding',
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
    categoryGroup: 'wedding_xv',
    templateCategory: 'wedding',
    suggestedDbEventType: 'wedding',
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

  // ── A. BABY SHOWER (3 ESTILOS NUEVOS) ────────────────────────────────────
  sweet_bloom: {
    id: 'sweet_bloom',
    name: 'Sweet Bloom',
    subtitle: 'Rosa empolvado, crema, salvia y flores delicadas llenas de ternura.',
    categoryGroup: 'baby_shower',
    templateCategory: 'baby_shower',
    suggestedDbEventType: 'other',
    baseTemplateId: 'luxury_classic',
    occasionHint: 'Baby Shower Tierno y Floral',
    isDark: false,
    theme: {
      primaryColor: '#8C5259',
      secondaryColor: '#7A9484',
      accentColor: '#D4A574',
      backgroundColor: '#FDF8F4',
      surfaceColor: '#FFFFFF',
      textColor: '#3A2B2D',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    identity: {
      buttonStyle: 'pill',
      cardStyle: 'elevated',
      texture: 'silk',
      ornamentStyle: 'botanical',
      backgroundPattern: 'radial_glow',
    },
    recommendedMotion: {
      introType: 'photo_fade',
      particlesType: 'petals',
      lightingEffect: 'silk_motion',
      lightingColor: '#E8B8A2',
    },
  },
  little_dream: {
    id: 'little_dream',
    name: 'Little Dream',
    subtitle: 'Celeste etéreo, lila suave, marfil y estrellas flotantes de cuento.',
    categoryGroup: 'baby_shower',
    templateCategory: 'baby_shower',
    suggestedDbEventType: 'other',
    baseTemplateId: 'luxury_classic',
    occasionHint: 'Baby Shower Soñador y Estelar',
    isDark: false,
    theme: {
      primaryColor: '#486588',
      secondaryColor: '#8B7EB8',
      accentColor: '#C9A86A',
      backgroundColor: '#F3F7FC',
      surfaceColor: '#FFFFFF',
      textColor: '#253345',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Manrope',
    },
    identity: {
      buttonStyle: 'pill',
      cardStyle: 'glass',
      texture: 'silk',
      ornamentStyle: 'classic',
      backgroundPattern: 'soft_gradient',
    },
    recommendedMotion: {
      introType: 'monogram_reveal',
      particlesType: 'crystal',
      lightingEffect: 'ambient_glow',
      lightingColor: '#9AC0E8',
    },
  },
  modern_baby: {
    id: 'modern_baby',
    name: 'Modern Baby',
    subtitle: 'Arena cálido, verde seco, terracota suave y estética editorial neutra.',
    categoryGroup: 'baby_shower',
    templateCategory: 'baby_shower',
    suggestedDbEventType: 'other',
    baseTemplateId: 'royal_emerald',
    occasionHint: 'Baby Shower Minimalista Neutro',
    isDark: false,
    theme: {
      primaryColor: '#4A6356',
      secondaryColor: '#B87259',
      accentColor: '#C49A6C',
      backgroundColor: '#F8F4EE',
      surfaceColor: '#FFFDF9',
      textColor: '#2C2A27',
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
      particlesType: 'golden_dust',
      lightingEffect: 'cinematic_light',
      lightingColor: '#C49A6C',
    },
  },

  // ── B. GRADUACIONES (3 ESTILOS NUEVOS) ───────────────────────────────────
  golden_achievement: {
    id: 'golden_achievement',
    name: 'Golden Achievement',
    subtitle: 'Negro gala, oro luminoso y destellos de triunfo de alto impacto.',
    categoryGroup: 'graduation',
    templateCategory: 'graduation',
    suggestedDbEventType: 'other',
    baseTemplateId: 'golden_night',
    occasionHint: 'Gala de Graduación Nocturna',
    isDark: true,
    theme: {
      primaryColor: '#E6C674',
      secondaryColor: '#292E3A',
      accentColor: '#D4AF37',
      backgroundColor: '#0A0C10',
      surfaceColor: '#151821',
      textColor: '#FAF6EE',
      fontHeading: 'Cinzel',
      fontBody: 'Montserrat',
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
      particlesType: 'golden_dust',
      lightingEffect: 'ambient_glow',
      lightingColor: '#D4AF37',
    },
  },
  future_motion: {
    id: 'future_motion',
    name: 'Future Motion',
    subtitle: 'Azul profundo, plata y acentos cian dinámicos con energía joven.',
    categoryGroup: 'graduation',
    templateCategory: 'graduation',
    suggestedDbEventType: 'other',
    baseTemplateId: 'golden_night',
    occasionHint: 'Graduación Moderna & Fiesta',
    isDark: true,
    theme: {
      primaryColor: '#7DD3FC',
      secondaryColor: '#1D355E',
      accentColor: '#38BDF8',
      backgroundColor: '#091428',
      surfaceColor: '#112140',
      textColor: '#F4F8FF',
      fontHeading: 'Cinzel',
      fontBody: 'Manrope',
    },
    identity: {
      buttonStyle: 'pill',
      cardStyle: 'glass',
      texture: 'silk',
      ornamentStyle: 'geometric',
      backgroundPattern: 'soft_gradient',
    },
    recommendedMotion: {
      introType: 'number_reveal',
      particlesType: 'crystal',
      lightingEffect: 'crystal_light',
      lightingColor: '#38BDF8',
    },
  },
  academic_prestige: {
    id: 'academic_prestige',
    name: 'Academic Prestige',
    subtitle: 'Vino tinto, azul marino, beige y oro antiguo de tradición académica.',
    categoryGroup: 'graduation',
    templateCategory: 'graduation',
    suggestedDbEventType: 'other',
    baseTemplateId: 'luxury_classic',
    occasionHint: 'Ceremonia Formal & Reconocimiento',
    isDark: false,
    theme: {
      primaryColor: '#5C1927',
      secondaryColor: '#18294A',
      accentColor: '#B58D3D',
      backgroundColor: '#F8F4EC',
      surfaceColor: '#FFFFFF',
      textColor: '#1F2330',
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
      lightingEffect: 'silk_motion',
      lightingColor: '#B58D3D',
    },
  },

  // ── C. EVENTOS CORPORATIVOS (3 ESTILOS NUEVOS) ───────────────────────────
  executive_black: {
    id: 'executive_black',
    name: 'Executive Black',
    subtitle: 'Carbón ejecutivo, oro sutil y tipografía arquitectónica impecable.',
    categoryGroup: 'corporate',
    templateCategory: 'corporate',
    suggestedDbEventType: 'corporate',
    baseTemplateId: 'golden_night',
    occasionHint: 'Cenas de Gala y Premios Ejecutivos',
    isDark: true,
    theme: {
      primaryColor: '#F5F5F7',
      secondaryColor: '#2D313B',
      accentColor: '#C7B27C',
      backgroundColor: '#0F1115',
      surfaceColor: '#181B22',
      textColor: '#F5F5F7',
      fontHeading: 'Playfair Display',
      fontBody: 'Inter',
    },
    identity: {
      buttonStyle: 'outline_gold',
      cardStyle: 'glass',
      texture: 'none',
      ornamentStyle: 'minimal',
      backgroundPattern: 'radial_glow',
    },
    recommendedMotion: {
      introType: 'minimalist',
      particlesType: 'none',
      lightingEffect: 'crystal_light',
      lightingColor: '#C7B27C',
    },
  },
  business_pulse: {
    id: 'business_pulse',
    name: 'Business Pulse',
    subtitle: 'Azul corporativo, blanco limpio y acento tecnológico con ritmo visual.',
    categoryGroup: 'corporate',
    templateCategory: 'corporate',
    suggestedDbEventType: 'corporate',
    baseTemplateId: 'luxury_classic',
    occasionHint: 'Lanzamientos Tech y Conferencias',
    isDark: false,
    theme: {
      primaryColor: '#0F3A68',
      secondaryColor: '#334155',
      accentColor: '#0EA5E9',
      backgroundColor: '#F8FAFC',
      surfaceColor: '#FFFFFF',
      textColor: '#0F172A',
      fontHeading: 'Playfair Display',
      fontBody: 'Inter',
    },
    identity: {
      buttonStyle: 'pill',
      cardStyle: 'elevated',
      texture: 'none',
      ornamentStyle: 'geometric',
      backgroundPattern: 'soft_gradient',
    },
    recommendedMotion: {
      introType: 'photo_fade',
      particlesType: 'crystal',
      lightingEffect: 'crystal_light',
      lightingColor: '#0EA5E9',
    },
  },
  modern_summit: {
    id: 'modern_summit',
    name: 'Modern Summit',
    subtitle: 'Azul profundo, esmeralda corporativo y estructura enfocada en agenda.',
    categoryGroup: 'corporate',
    templateCategory: 'corporate',
    suggestedDbEventType: 'corporate',
    baseTemplateId: 'royal_emerald',
    occasionHint: 'Congresos, Summits y Networking',
    isDark: false,
    theme: {
      primaryColor: '#0E2439',
      secondaryColor: '#134E4A',
      accentColor: '#10B981',
      backgroundColor: '#F5F7FA',
      surfaceColor: '#FFFFFF',
      textColor: '#102030',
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
      introType: 'monogram_reveal',
      particlesType: 'none',
      lightingEffect: 'cinematic_light',
      lightingColor: '#10B981',
    },
  },
};

export const UNIVERSAL_STYLE_LIST = Object.values(UNIVERSAL_STYLE_PRESETS);

export const STYLE_CATEGORY_LABELS: Record<StyleCategoryGroup, string> = {
  baby_shower: 'Baby Shower',
  graduation: 'Graduaciones',
  corporate: 'Eventos Corporativos',
  wedding_xv: 'Bodas, XV Años y Galas',
};

export function getPresetsByCategory(group: StyleCategoryGroup): UniversalStylePreset[] {
  return UNIVERSAL_STYLE_LIST.filter((p) => p.categoryGroup === group);
}
