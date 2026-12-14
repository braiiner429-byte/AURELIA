import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import {
  getShowcaseByPreset,
  type NewCategoryStyleId,
} from '@/features/templates/data/newCategoryTemplates';
import {
  UNIVERSAL_STYLE_PRESETS,
  type StylePresetId,
} from '@/lib/stylePresets';
import {
  createDefaultInvitationConfig,
  type InvitationConfig,
} from '@/types/template.types';
import { DEMO_EVENTS, type DemoSlug } from './demoEventsData';

export type CelebrationCategoryId =
  | 'wedding'
  | 'quinceanera'
  | 'birthday'
  | 'baby_shower'
  | 'graduation'
  | 'corporate';

export type ExperienceCategoryFilterId = 'all' | CelebrationCategoryId;

export interface ExperienceFilterOption {
  id: ExperienceCategoryFilterId;
  label: string;
}

export const EXPERIENCE_CATEGORY_FILTERS: readonly ExperienceFilterOption[] = [
  { id: 'all', label: 'Todas' },
  { id: 'wedding', label: 'Bodas' },
  { id: 'quinceanera', label: 'XV años' },
  { id: 'birthday', label: 'Cumpleaños' },
  { id: 'baby_shower', label: 'Baby Shower' },
  { id: 'graduation', label: 'Graduaciones' },
  { id: 'corporate', label: 'Corporativos' },
] as const;

export interface CelebrationCategoryCard {
  id: CelebrationCategoryId;
  label: string;
  shortDescription: string;
  coverUrl: string;
  objectPosition?: string;
}

export const CELEBRATION_SHOWROOM_CATEGORIES: readonly CelebrationCategoryCard[] = [
  {
    id: 'wedding',
    label: 'Bodas',
    shortDescription: 'Elegancia atemporal para celebrar el comienzo de su historia juntos.',
    coverUrl: '/images/editorial/demo-wedding-cover.jpg',
    objectPosition: 'center 25%',
  },
  {
    id: 'quinceanera',
    label: 'XV años',
    shortDescription: 'Una noche mágica con identidad de gala y emoción inolvidable.',
    coverUrl: '/images/editorial/demo-xv-cover.jpg',
    objectPosition: 'center 18%',
  },
  {
    id: 'birthday',
    label: 'Cumpleaños',
    shortDescription: 'Celebraciones nocturnas y aniversarios llenos de carácter.',
    coverUrl: '/images/editorial/demo-birthday-cover.jpg',
    objectPosition: 'center center',
  },
  {
    id: 'baby_shower',
    label: 'Baby Shower',
    shortDescription: 'Ternura, calidez y detalles delicados para recibir una nueva vida.',
    coverUrl: '/images/editorial/baby-shower-cover.jpg',
    objectPosition: 'center center',
  },
  {
    id: 'graduation',
    label: 'Graduaciones',
    shortDescription: 'El orgullo de culminar una gran etapa junto a quienes más quieres.',
    coverUrl: '/images/editorial/graduation-cover.jpg',
    objectPosition: 'center 22%',
  },
  {
    id: 'corporate',
    label: 'Corporativos',
    shortDescription: 'Galas, lanzamientos y encuentros empresariales con sello ejecutivo.',
    coverUrl: '/images/editorial/corporate-cover.jpg',
    objectPosition: 'center center',
  },
] as const;

export const CELEBRATION_CATEGORY_LABELS: Record<CelebrationCategoryId, string> = {
  wedding: 'Bodas',
  quinceanera: 'XV años',
  birthday: 'Cumpleaños',
  baby_shower: 'Baby Shower',
  graduation: 'Graduaciones',
  corporate: 'Corporativos',
};

/* ── Compatibilidad intacta para DemoEventPortalPage y rutas previas ───────── */
export interface NewCategoryExperienceEntry {
  id: NewCategoryStyleId;
  categoryId: Extract<ExperienceCategoryFilterId, 'baby_shower' | 'graduation' | 'corporate'>;
  categoryBadge: string;
  presetName: string;
  moodSubtitle: string;
  commercialTitle: string;
  description: string;
  ctaLabel: string;
  demoSlug: Extract<
    DemoSlug,
    'baby-shower-emma' | 'graduacion-valentina' | 'aurevia-business-summit-2027'
  >;
  invitePath: string;
  screenPath?: string;
  recommendedPackageCode: 'memories' | 'experience' | 'signature';
  coverUrl: string;
  eventMetaLabel: string;
  cardBg: string;
  cardText: string;
  cardAccent: string;
  modulesPreview: string[];
  whatsappMessage: string;
}

function resolveCardFromStudioPreset(
  presetId: NewCategoryStyleId,
  overrides: Omit<
    NewCategoryExperienceEntry,
    'id' | 'presetName' | 'coverUrl' | 'cardBg' | 'cardText' | 'cardAccent'
  >,
): NewCategoryExperienceEntry {
  const preset = UNIVERSAL_STYLE_PRESETS[presetId];
  const showcase = getShowcaseByPreset(presetId);

  return {
    id: presetId,
    presetName: preset.name,
    coverUrl: showcase?.coverUrl ?? '/images/editorial/hero-celebration.jpg',
    cardBg: preset.theme.backgroundColor,
    cardText: preset.theme.textColor,
    cardAccent: preset.theme.accentColor,
    ...overrides,
  };
}

export const NEW_CATEGORY_EXPERIENCES: readonly NewCategoryExperienceEntry[] = [
  resolveCardFromStudioPreset('sweet_bloom', {
    categoryId: 'baby_shower',
    categoryBadge: 'Baby Shower · Sweet Bloom',
    moodSubtitle: 'Sweet Bloom · Crema cálido, rosa empolvado y detalles botánicos',
    commercialTitle: 'Una dulce bienvenida',
    description:
      'Celebra la llegada de una nueva vida con una invitación llena de ternura, detalles especiales y momentos inolvidables.',
    ctaLabel: 'Ver experiencia',
    demoSlug: 'baby-shower-emma',
    invitePath: '/demo/baby-shower',
    recommendedPackageCode: 'memories',
    eventMetaLabel: 'Baby Shower de Emma',
    modulesPreview: [
      'Apertura Delicada',
      'Música Suave',
      'Dulce Espera & Padres',
      'Confirmación Familiar',
      'Cabina Fotográfica',
      'Dedicatorias y Voz',
    ],
    whatsappMessage:
      'Hola AUREVIA, estuve viendo la experiencia de Baby Shower "Sweet Bloom" y quiero una invitación como esta para mi celebración.',
  }),
  resolveCardFromStudioPreset('golden_achievement', {
    categoryId: 'graduation',
    categoryBadge: 'Graduaciones · Golden Achievement',
    moodSubtitle: 'Golden Achievement · Negro gala, oro luminoso y celebración de honor',
    commercialTitle: 'Un logro que merece celebrarse',
    description:
      'Celebra el comienzo de una nueva etapa con una invitación elegante, personalizada y llena de emoción.',
    ctaLabel: 'Ver experiencia',
    demoSlug: 'graduacion-valentina',
    invitePath: '/demo/graduacion',
    screenPath: '/demo/graduacion/pantalla',
    recommendedPackageCode: 'experience',
    eventMetaLabel: 'Graduación de Valentina',
    modulesPreview: [
      'Apertura de Gala',
      'Logro Académico',
      'Mesas & Pase QR',
      'Cabina Fotográfica',
      'Juegos en Vivo',
      'Votaciones Musicales',
    ],
    whatsappMessage:
      'Hola AUREVIA, estuve viendo la experiencia de Graduación "Golden Achievement" y quiero una invitación como esta para celebrar mi grado.',
  }),
  resolveCardFromStudioPreset('executive_black', {
    categoryId: 'corporate',
    categoryBadge: 'Eventos Corporativos · Executive Black',
    moodSubtitle: 'Executive Black · Carbón ejecutivo, oro metálico y arquitectura moderna',
    commercialTitle: 'Eventos que dejan huella',
    description:
      'Presenta tu empresa y sorprende a tus asistentes con una experiencia digital profesional, moderna e interactiva.',
    ctaLabel: 'Ver experiencia',
    demoSlug: 'aurevia-business-summit-2027',
    invitePath: '/demo/corporativo',
    screenPath: '/demo/corporativo/pantalla',
    recommendedPackageCode: 'experience',
    eventMetaLabel: 'Aurevia Business Summit',
    modulesPreview: [
      'Apertura Ejecutiva',
      'Ponentes & Agenda',
      'Aliados & Marcas',
      'Acreditación QR',
      'Cabina Fotográfica',
      'Pantalla Gigante',
    ],
    whatsappMessage:
      'Hola AUREVIA, estuve viendo la experiencia Corporativa "Executive Black" y quiero una invitación como esta para nuestro evento empresarial.',
  }),
] as const;

export function getDemoCategoryWhatsAppUrl(
  slug: DemoSlug,
  categoryLabel: string,
  headline: string,
): string {
  const newEntry = NEW_CATEGORY_EXPERIENCES.find((item) => item.demoSlug === slug);
  if (newEntry) {
    return buildAureviaWhatsAppUrl(newEntry.whatsappMessage);
  }
  return buildAureviaWhatsAppUrl(
    `Hola AUREVIA, probé la experiencia "${headline}" (${categoryLabel}) y quiero una invitación como esta para mi evento.`,
  );
}

/* ── COLECCIÓN AUREVIA: FUENTE ÚNICA DESDE AUREVIA STUDIO ──────────────────── */
export type ShowroomStyleId = StylePresetId | 'xv_glam';

export interface ShowroomStyleEntry {
  id: ShowroomStyleId;
  name: string;
  category: CelebrationCategoryId;
  featured: boolean;
  attributes: [string, string];
  summary: string;
  chromaticDescription: string;
  paletteSwatches: Array<{ label: string; color: string }>;
  visualCharacteristics: string[];
  sampleHonorees: string;
  sampleOccasionLine: string;
  sampleDateVenue: string;
  sampleMonogram: string;
  portraitUrl: string;
  portraitPosition?: string;
  coverVariant?: 'editorial_frame' | 'editorial_arch' | 'full_bleed';
  demoPath?: string;
  demoScreenPath?: string;
  buildPreviewConfig: () => InvitationConfig;
}

function buildWeddingOrXvPresetConfig(
  presetId: StylePresetId,
  params: {
    baseDemoSlug: 'boda-valeria-alejandro' | 'xv-isabella' | 'cumpleanos-golden-night';
    title: string;
    subtitle: string;
    honorees: string;
    monogram: string;
    venueName: string;
    coverUrl: string;
  },
): InvitationConfig {
  const preset = UNIVERSAL_STYLE_PRESETS[presetId];
  const baseEvent = DEMO_EVENTS[params.baseDemoSlug].config;

  return {
    ...baseEvent,
    templateId: preset.baseTemplateId,
    stylePresetId: preset.id,
    templateCategory: preset.templateCategory,
    title: params.title,
    subtitle: params.subtitle,
    honorees: params.honorees,
    monogram: params.monogram,
    heroPhotoPath: params.coverUrl,
    theme: { ...preset.theme },
    identity: { ...preset.identity },
    location: {
      ...baseEvent.location,
      venueName: params.venueName,
    },
    motion: {
      ...(baseEvent.motion ?? {
        introFirstVisitOnly: false,
        introDurationMs: 2400,
        introHeadline: params.title,
        titleReveal: 'fade',
        photoMotion: 'ken_burns',
        particlesEnabled: true,
        particlesDensity: 'low',
        lightingIntensity: 'soft',
        sectionTransition: 'fade',
        buttonAnimation: 'lift',
        confettiEnabled: true,
        parallaxEnabled: false,
      }),
      introType: preset.recommendedMotion.introType,
      particlesType: preset.recommendedMotion.particlesType,
      particlesEnabled: preset.recommendedMotion.particlesType !== 'none',
      lightingEffect: preset.recommendedMotion.lightingEffect,
      lightingColor: preset.recommendedMotion.lightingColor,
    },
  };
}

function buildXvGlamPreviewConfig(): InvitationConfig {
  return createDefaultInvitationConfig('xv_glam', {
    title: 'Mis XV Años',
    subtitle: 'Una noche dorada, íntima e inolvidable junto a quienes más amo.',
    honorees: 'Isabella Restrepo',
    monogram: 'XV · I',
    eventType: 'quinceanera',
    eventDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60).toISOString(),
    timezone: 'America/Bogota',
    heroPhotoPath: '/images/demo/xv-glam-portrait.jpg',
    location: {
      venueName: 'Club Campestre El Arrayán',
      address: 'Km 4 Vía Las Palmas, Salón Imperial, Medellín',
      googleMapsUrl: 'https://maps.google.com/?q=Medellin+Colombia',
      wazeUrl: 'https://waze.com/ul?ll=6.2442,-75.5812&navigate=yes',
    },
    ceremonyLocation: {
      enabled: true,
      title: 'Ceremonia de Acción de Gracias',
      timeLabel: '5:30 PM',
      venueName: 'Capilla Santa María de los Ángeles',
      address: 'Calle 10 Sur # 42-20, El Poblado, Medellín',
      googleMapsUrl: 'https://maps.google.com/?q=Medellin+Colombia',
      wazeUrl: 'https://waze.com/ul?ll=6.2088,-75.5681&navigate=yes',
    },
    familySection: {
      enabled: true,
      parentsTitle: 'Mis Padres',
      parentsNames: 'Andrés Restrepo & Carolina Gómez',
      godparentsTitle: 'Mis Padrinos',
      godparentsNames: 'Julián Mejía & Paula Arango',
    },
  });
}

function fromStudioPreset(
  presetId: StylePresetId,
  meta: {
    category: CelebrationCategoryId;
    featured?: boolean;
    attributes: [string, string];
    chromaticDescription: string;
    visualCharacteristics: string[];
    sampleHonorees: string;
    sampleOccasionLine: string;
    sampleDateVenue: string;
    sampleMonogram: string;
    portraitUrl: string;
    portraitPosition?: string;
    coverVariant?: 'editorial_frame' | 'editorial_arch' | 'full_bleed';
    demoPath?: string;
    demoScreenPath?: string;
    customConfig?: () => InvitationConfig;
  },
): ShowroomStyleEntry {
  const preset = UNIVERSAL_STYLE_PRESETS[presetId];
  const showcase = getShowcaseByPreset(presetId);

  return {
    id: presetId,
    name: preset.name,
    category: meta.category,
    featured: Boolean(meta.featured),
    attributes: meta.attributes,
    summary: preset.subtitle,
    chromaticDescription: meta.chromaticDescription,
    paletteSwatches: [
      { label: 'Fondo', color: preset.theme.backgroundColor },
      { label: 'Superficie', color: preset.theme.surfaceColor },
      { label: 'Principal', color: preset.theme.primaryColor },
      { label: 'Acento', color: preset.theme.accentColor },
    ],
    visualCharacteristics: meta.visualCharacteristics,
    sampleHonorees: showcase?.config.honorees ?? meta.sampleHonorees,
    sampleOccasionLine: showcase?.config.title ?? meta.sampleOccasionLine,
    sampleDateVenue: meta.sampleDateVenue,
    sampleMonogram: showcase?.config.monogram ?? meta.sampleMonogram,
    portraitUrl: showcase?.coverUrl ?? meta.portraitUrl,
    portraitPosition: meta.portraitPosition,
    coverVariant: meta.coverVariant,
    demoPath: meta.demoPath,
    demoScreenPath: meta.demoScreenPath,
    buildPreviewConfig: () => {
      if (showcase) return showcase.config;
      if (meta.customConfig) return meta.customConfig();
      return DEMO_EVENTS['boda-valeria-alejandro'].config;
    },
  };
}

export const STUDIO_SHOWROOM_STYLES: readonly ShowroomStyleEntry[] = [
  // ── BODAS (6 estilos reales de Aurevia Studio, incluye Marble Signature) ───
  fromStudioPreset('marble_signature', {
    category: 'wedding',
    featured: true,
    attributes: ['Editorial', 'Mármol'],
    chromaticDescription: 'Mármol marfil con vetas champaña, portadas fotográficas inclinadas y 6 paletas adaptables.',
    visualCharacteristics: [
      'Portada editorial con fotografía inclinada y tipografía caligráfica',
      'Fondo vivo de mármol con vetas orgánicas y destellos dorados',
      'Álbum interactivo tipo coverflow y apertura Sobre Signature',
    ],
    sampleHonorees: 'Valeria & Alejandro',
    sampleOccasionLine: 'Nuestra Boda · Marble Signature',
    sampleDateVenue: '19 Dic · Hacienda San Rafael, Medellín',
    sampleMonogram: 'V & A',
    portraitUrl: '/images/editorial/demo-wedding-cover.webp',
    portraitPosition: 'center 22%',
    coverVariant: 'editorial_frame',
    demoPath: '/demo/marble-signature',
    demoScreenPath: '/boda/pantalla',
    customConfig: () => DEMO_EVENTS['marble-signature'].config,
  }),
  fromStudioPreset('romantic_ivory', {
    category: 'wedding',
    featured: true,
    attributes: ['Clásico', 'Luminoso'],
    chromaticDescription: 'Marfil cálido, verde bosque profundo y acentos en oro champaña.',
    visualCharacteristics: [
      'Tipografía editorial Cormorant Garamond con ritmo sereno',
      'Apertura sugerida en sobre sellado con caída sutil de pétalos',
      'Tarjetas luminosas de acabado sedoso y lectura cálida',
    ],
    sampleHonorees: 'Valeria & Alejandro',
    sampleOccasionLine: 'Nuestra Boda',
    sampleDateVenue: '19 Dic · Villa Campestre, Medellín',
    sampleMonogram: 'V & A',
    portraitUrl: '/images/editorial/demo-wedding-cover.jpg',
    portraitPosition: 'center 22%',
    coverVariant: 'editorial_arch',
    demoPath: '/boda',
    demoScreenPath: '/boda/pantalla',
    customConfig: () =>
      buildWeddingOrXvPresetConfig('romantic_ivory', {
        baseDemoSlug: 'boda-valeria-alejandro',
        title: 'Nuestra Boda',
        subtitle: 'Nos casamos para celebrar una vida juntos',
        honorees: 'Valeria & Alejandro',
        monogram: 'V & A',
        venueName: 'Villa Campestre Santa Elena',
        coverUrl: '/images/editorial/demo-wedding-cover.jpg',
      }),
  }),
  fromStudioPreset('rose_elegance', {
    category: 'wedding',
    attributes: ['Romántico', 'Delicado'],
    chromaticDescription: 'Rosa empolvado, porcelana suave, vino rosado y oro cálido.',
    visualCharacteristics: [
      'Composición romántica con bordes redondeados y transiciones suaves',
      'Cortina de seda sugerida con brillos florales discretos',
      'Ideal para bodas de tarde, jardines y celebraciones íntimas',
    ],
    sampleHonorees: 'Camila & Mateo',
    sampleOccasionLine: 'Unimos Nuestras Vidas',
    sampleDateVenue: '14 Feb · Jardín Botánico',
    sampleMonogram: 'C & M',
    portraitUrl: '/images/steps/step-2-personalizamos.jpg',
    portraitPosition: 'center 25%',
    coverVariant: 'editorial_arch',
    customConfig: () =>
      buildWeddingOrXvPresetConfig('rose_elegance', {
        baseDemoSlug: 'boda-valeria-alejandro',
        title: 'Unimos Nuestras Vidas',
        subtitle: 'Con la bendición de nuestras familias',
        honorees: 'Camila & Mateo',
        monogram: 'C & M',
        venueName: 'Hacienda Los Rosales',
        coverUrl: '/images/editorial/demo-wedding-cover.jpg',
      }),
  }),
  fromStudioPreset('modern_pearl', {
    category: 'wedding',
    attributes: ['Minimalista', 'Contemporáneo'],
    chromaticDescription: 'Blanco perla, grafito arquitectónico y destellos champaña.',
    visualCharacteristics: [
      'Líneas limpias inspiradas en revistas de diseño editorial',
      'Encabezados Playfair Display de alto contraste y gran legibilidad',
      'Ideal para bodas civiles, hoteles boutique y galerías urbanas',
    ],
    sampleHonorees: 'Sofía & Nicolás',
    sampleOccasionLine: 'Celebración Nupcial',
    sampleDateVenue: '08 Ago · Club El Nogal, Bogotá',
    sampleMonogram: 'S · N',
    portraitUrl: '/images/editorial/hero-celebration.jpg',
    portraitPosition: 'center 30%',
    coverVariant: 'editorial_frame',
    customConfig: () =>
      buildWeddingOrXvPresetConfig('modern_pearl', {
        baseDemoSlug: 'boda-valeria-alejandro',
        title: 'Celebración Nupcial',
        subtitle: 'Una velada contemporánea junto a nuestra gente favorita',
        honorees: 'Sofía & Nicolás',
        monogram: 'S · N',
        venueName: 'Salón Panorámico · Bogotá',
        coverUrl: '/images/editorial/hero-celebration.jpg',
      }),
  }),
  fromStudioPreset('burgundy_prestige', {
    category: 'wedding',
    attributes: ['Distinguido', 'Solemne'],
    chromaticDescription: 'Borgoña reserva, marfil lino y oro envejecido de etiqueta.',
    visualCharacteristics: [
      'Contraste profundo de etiqueta formal para bodas nocturnas',
      'Ornamentación clásica con sello de lacre y polvo dorado',
      'Transmite calidez señorial en haciendas y salones históricos',
    ],
    sampleHonorees: 'Mariana & Felipe',
    sampleOccasionLine: 'Boda de Etiqueta',
    sampleDateVenue: '22 Nov · Claustro Colonial, Cartagena',
    sampleMonogram: 'M & F',
    portraitUrl: '/images/steps/step-5-conserva.jpg',
    portraitPosition: 'center 28%',
    coverVariant: 'full_bleed',
    customConfig: () =>
      buildWeddingOrXvPresetConfig('burgundy_prestige', {
        baseDemoSlug: 'boda-valeria-alejandro',
        title: 'Boda de Etiqueta',
        subtitle: 'El inicio de nuestro siempre',
        honorees: 'Mariana & Felipe',
        monogram: 'M & F',
        venueName: 'Claustro San Pedro, Cartagena',
        coverUrl: '/images/editorial/demo-wedding-cover.jpg',
      }),
  }),
  fromStudioPreset('botanical_essence', {
    category: 'wedding',
    attributes: ['Orgánico', 'Campestre'],
    chromaticDescription: 'Verde salvia natural, lino fresco y toques dorados suaves.',
    visualCharacteristics: [
      'Acentos botánicos pensados para bodas al aire libre y fincas',
      'Textura visual de lino con fotografía luminosa protagonista',
      'Armonía fresca y relajada sin perder sofisticación',
    ],
    sampleHonorees: 'Laura & Daniel',
    sampleOccasionLine: 'Boda Campestre',
    sampleDateVenue: '17 May · Hacienda San Gabriel, Rionegro',
    sampleMonogram: 'L & D',
    portraitUrl: '/images/steps/step-4-disfruta.jpg',
    portraitPosition: 'center 30%',
    coverVariant: 'editorial_frame',
    customConfig: () =>
      buildWeddingOrXvPresetConfig('botanical_essence', {
        baseDemoSlug: 'boda-valeria-alejandro',
        title: 'Boda Campestre',
        subtitle: 'Bajo el cielo abierto y rodeados de quienes amamos',
        honorees: 'Laura & Daniel',
        monogram: 'L & D',
        venueName: 'Hacienda San Gabriel, Llanogrande',
        coverUrl: '/images/editorial/demo-wedding-cover.jpg',
      }),
  }),

  // ── XV AÑOS (3 estilos reales de Aurevia Studio) ───────────────────────────
  fromStudioPreset('royal_emerald', {
    category: 'quinceanera',
    featured: true,
    attributes: ['Elegante', 'Majestuoso'],
    chromaticDescription: 'Esmeralda profundo, marfil luminoso y oro imperial.',
    visualCharacteristics: [
      'Tipografía Cinzel de porte real combinada con detalles botánicos',
      'Revelación numérica XV e iluminación cinematográfica dorada',
      'Equilibrio ideal entre frescura juvenil y gala inolvidable',
    ],
    sampleHonorees: 'Isabella Restrepo',
    sampleOccasionLine: 'Mis XV Años',
    sampleDateVenue: '24 Oct · Palacio de Cristal, Cali',
    sampleMonogram: 'I · R',
    portraitUrl: '/images/editorial/demo-xv-cover.jpg',
    demoPath: '/xv',
    demoScreenPath: '/xv/pantalla',
    customConfig: () =>
      buildWeddingOrXvPresetConfig('royal_emerald', {
        baseDemoSlug: 'xv-isabella',
        title: 'Mis XV Años',
        subtitle: 'Una noche mágica para brillar junto a ti',
        honorees: 'Isabella Restrepo',
        monogram: 'I · R',
        venueName: 'Club Campestre · Salón Esmeralda',
        coverUrl: '/images/editorial/demo-xv-cover.jpg',
      }),
  }),
  {
    id: 'xv_glam',
    name: 'XV Glam',
    category: 'quinceanera',
    featured: false,
    attributes: ['Nocturno', 'Deslumbrante'],
    summary: 'Negro cálido, marfil sedoso y filigrana dorada de inspiración Art Déco.',
    chromaticDescription: 'Obsidiana cálida, oro champaña luminoso y marfil editorial.',
    paletteSwatches: [
      { label: 'Fondo', color: '#0B0B0D' },
      { label: 'Superficie', color: '#151419' },
      { label: 'Principal', color: '#D4AF37' },
      { label: 'Texto', color: '#FAF6EE' },
    ],
    visualCharacteristics: [
      'Sobre oscuro con sello XV dorado y apertura musical envolvente',
      'Secciones dedicadas a padres, padrinos, ceremonia y recepción',
      'Estética de alfombra roja para recepciones nocturnas de gala',
    ],
    sampleHonorees: 'Isabella Restrepo',
    sampleOccasionLine: 'Gala de XV Años',
    sampleDateVenue: '15 Nov · Club El Arrayán, Medellín',
    sampleMonogram: 'XV',
    portraitUrl: '/images/demo/xv-glam-portrait.jpg',
    demoPath: '/demo/invita',
    buildPreviewConfig: buildXvGlamPreviewConfig,
  },
  fromStudioPreset('royal_sapphire', {
    category: 'quinceanera',
    attributes: ['Nocturno', 'Cristalino'],
    chromaticDescription: 'Azul zafiro de medianoche, destellos cristal y oro pálido.',
    visualCharacteristics: [
      'Atmósfera estelar con partículas cristalinas sobre fondo nocturno',
      'Marcos translúcidos que realzan retratos de vestido de gala',
      'Ideal para temáticas de noche estrellada o invierno real',
    ],
    sampleHonorees: 'Luciana Vargas',
    sampleOccasionLine: 'Noche de Zafiro · XV',
    sampleDateVenue: '06 Sep · Gran Salón Imperial',
    sampleMonogram: 'L · V',
    portraitUrl: '/images/demo/xv-glam-gala.jpg',
    customConfig: () =>
      buildWeddingOrXvPresetConfig('royal_sapphire', {
        baseDemoSlug: 'xv-isabella',
        title: 'Mis XV Años',
        subtitle: 'Bajo un cielo de estrellas y sueños cumplidos',
        honorees: 'Luciana Vargas',
        monogram: 'L · V',
        venueName: 'Gran Salón Imperial, Bucaramanga',
        coverUrl: '/images/demo/xv-glam-gala.jpg',
      }),
  }),

  // ── CUMPLEAÑOS (Estilo real de Aurevia Studio) ─────────────────────────────
  fromStudioPreset('golden_night', {
    category: 'birthday',
    featured: true,
    attributes: ['Nocturno', 'Sofisticado'],
    chromaticDescription: 'Grafito profundo, negro gala y destellos de oro metálico.',
    visualCharacteristics: [
      'Diseño de fiesta nocturna privada con bokeh dorado envolvente',
      'Botones perfilados en oro sobre superficies oscuras elegantes',
      'Perfecto para 30, 40, 50 años y celebraciones de aniversario',
    ],
    sampleHonorees: 'Sebastián Montoya',
    sampleOccasionLine: 'Edición Especial · XL',
    sampleDateVenue: '30 Nov · Rooftop Mirador, Bogotá',
    sampleMonogram: 'S · M',
    portraitUrl: '/images/editorial/demo-birthday-cover.jpg',
    demoPath: '/cumpleanos',
    demoScreenPath: '/cumpleanos/pantalla',
    customConfig: () => DEMO_EVENTS['cumpleanos-golden-night'].config,
  }),

  // ── BABY SHOWER (3 estilos reales de Aurevia Studio) ───────────────────────
  fromStudioPreset('sweet_bloom', {
    category: 'baby_shower',
    featured: true,
    attributes: ['Tierno', 'Botánico'],
    chromaticDescription: 'Rosa empolvado, crema cálido, salvia suave y acento miel.',
    visualCharacteristics: [
      'Iluminación sedosa con ilustraciones y detalles florales sutiles',
      'Espacios dedicados para nombre del bebé, padres y mesa de regalos',
      'Transmite cercanía, dulzura y calidez familiar desde el primer toque',
    ],
    sampleHonorees: 'Bienvenida Emma',
    sampleOccasionLine: 'Baby Shower',
    sampleDateVenue: '12 Abr · Casa Jardín Provenza',
    sampleMonogram: 'E',
    portraitUrl: '/images/editorial/baby-shower-cover.jpg',
    demoPath: '/demo/baby-shower',
  }),
  fromStudioPreset('little_dream', {
    category: 'baby_shower',
    attributes: ['Etéreo', 'Soñador'],
    chromaticDescription: 'Celeste nube, lavanda tenue, marfil luminoso y oro suave.',
    visualCharacteristics: [
      'Atmósfera delicada de cuento con destellos sutiles y tonos serenos',
      'Tarjetas ligeras de gran claridad para compartir en familia',
      'Ideal para revelaciones de género o celebraciones matutinas',
    ],
    sampleHonorees: 'Dulce Espera · Matías',
    sampleOccasionLine: 'Baby Shower',
    sampleDateVenue: '25 May · Terraza del Parque',
    sampleMonogram: 'M',
    portraitUrl: '/images/editorial/baby-shower-cover.jpg',
    portraitPosition: 'center 35%',
    coverVariant: 'editorial_frame',
  }),
  fromStudioPreset('modern_baby', {
    category: 'baby_shower',
    attributes: ['Cálido', 'Editorial'],
    chromaticDescription: 'Arena natural, verde olivo suave y terracota contemporánea.',
    visualCharacteristics: [
      'Estética neutra contemporánea sin clichés infantiles tradicionales',
      'Tipografía Playfair Display sobre paleta orgánica de lino y tierra',
      'Favorito de padres que buscan sobriedad y calidez moderna',
    ],
    sampleHonorees: 'Bebé Restrepo Vega',
    sampleOccasionLine: 'Celebración de Bienvenida',
    sampleDateVenue: '19 Jul · Invernadero Botánico',
    sampleMonogram: 'R · V',
    portraitUrl: '/images/editorial/baby-shower-cover.jpg',
    portraitPosition: 'center 55%',
    coverVariant: 'editorial_frame',
  }),

  // ── GRADUACIONES (3 estilos reales de Aurevia Studio) ──────────────────────
  fromStudioPreset('golden_achievement', {
    category: 'graduation',
    featured: true,
    attributes: ['Triunfal', 'Luminoso'],
    chromaticDescription: 'Negro de gala, oro brillante y marfil de ceremonia.',
    visualCharacteristics: [
      'Presentación de alto impacto que destaca título, carrera e institución',
      'Espacio especial para dedicatoria de agradecimiento familiar',
      'Pensado para cenas de grado y fiestas de promoción memorables',
    ],
    sampleHonorees: 'Valentina Gómez',
    sampleOccasionLine: 'Gala de Graduación',
    sampleDateVenue: '28 Jun · Club Unión, Medellín',
    sampleMonogram: 'V · G',
    portraitUrl: '/images/editorial/graduation-cover.jpg',
    demoPath: '/demo/graduacion',
    demoScreenPath: '/demo/graduacion/pantalla',
  }),
  fromStudioPreset('future_motion', {
    category: 'graduation',
    attributes: ['Vanguardista', 'Dinámico'],
    chromaticDescription: 'Azul profundo nocturno, plata fría y destellos celestes.',
    visualCharacteristics: [
      'Energía moderna con geometría limpia e iluminación cristalina',
      'Ideal para grados de ingeniería, arquitectura, diseño y negocios',
      'Combina formalidad académica con ambiente de celebración joven',
    ],
    sampleHonorees: 'Santiago Herrera',
    sampleOccasionLine: 'Promoción de Grado',
    sampleDateVenue: '18 Jul · Centro de Eventos Ágora',
    sampleMonogram: 'S · H',
    portraitUrl: '/images/editorial/graduation-cover.jpg',
  }),
  fromStudioPreset('academic_prestige', {
    category: 'graduation',
    attributes: ['Clásico', 'Académico'],
    chromaticDescription: 'Vino reserva, azul marino institucional, crema y oro antiguo.',
    visualCharacteristics: [
      'Inspirado en escudos universitarios clásicos y diplomas de honor',
      'Fondo claro editorial ideal para almuerzos y brindis familiares',
      'Destaca menciones honoríficas, posgrados y especializaciones',
    ],
    sampleHonorees: 'Dra. Natalia Pineda',
    sampleOccasionLine: 'Brindis de Grado',
    sampleDateVenue: '09 Ago · Jockey Club, Bogotá',
    sampleMonogram: 'N · P',
    portraitUrl: '/images/editorial/graduation-cover.jpg',
  }),

  // ── CORPORATIVOS (3 estilos reales de Aurevia Studio) ──────────────────────
  fromStudioPreset('executive_black', {
    category: 'corporate',
    featured: true,
    attributes: ['Ejecutivo', 'Arquitectónico'],
    chromaticDescription: 'Carbón ejecutivo, platino claro y acento champaña sobrio.',
    visualCharacteristics: [
      'Presencia institucional impecable para juntas, premios y aniversarios',
      'Agenda estructurada, ponentes destacados y acreditación con QR',
      'Proyecta autoridad de marca desde el primer contacto con el asistente',
    ],
    sampleHonorees: 'Aurevia Business Summit',
    sampleOccasionLine: 'Encuentro Anual Directivo',
    sampleDateVenue: '14 Oct · Hotel JW Marriott, Bogotá',
    sampleMonogram: 'A · S',
    portraitUrl: '/images/editorial/corporate-cover.jpg',
    demoPath: '/demo/corporativo',
    demoScreenPath: '/demo/corporativo/pantalla',
  }),
  fromStudioPreset('business_pulse', {
    category: 'corporate',
    attributes: ['Innovador', 'Corporativo'],
    chromaticDescription: 'Azul corporativo profundo, blanco nítido y acento cian.',
    visualCharacteristics: [
      'Claridad diurna pensada para lanzamientos de producto y foros',
      'Lectura ejecutiva veloz de cronograma, salón, mapa y registro',
      'Se adapta con limpieza a la identidad de empresas y aliados',
    ],
    sampleHonorees: 'Foro Innovación Andina',
    sampleOccasionLine: 'Lanzamiento & Cóctel',
    sampleDateVenue: '05 Nov · Plaza Mayor, Medellín',
    sampleMonogram: 'F · I',
    portraitUrl: '/images/editorial/corporate-cover.jpg',
  }),
  fromStudioPreset('modern_summit', {
    category: 'corporate',
    attributes: ['Sobrio', 'Institucional'],
    chromaticDescription: 'Azul petróleo, verde esmeralda ejecutivo y gris perla.',
    visualCharacteristics: [
      'Diseño editorial estructurado para congresos, cumbres y ruedas de negocio',
      'Jerarquía enfocada en horarios, acreditación ágil y networking',
      'Equilibrio sobrio entre cercanía hospitalaria y rigor empresarial',
    ],
    sampleHonorees: 'Cumbre Empresarial 2027',
    sampleOccasionLine: 'Cena de Aliados',
    sampleDateVenue: '20 Nov · Club Campestre, Cali',
    sampleMonogram: 'C · E',
    portraitUrl: '/images/editorial/corporate-cover.jpg',
  }),
];

/* ── DEMOSTRACIONES INTERACTIVAS POR CELEBRACIÓN (SIN MEZCLAR CON PRECIOS) ─── */
export interface InteractiveDemoEntry {
  id: string;
  category: CelebrationCategoryId;
  styleId: ShowroomStyleId;
  styleName: string;
  title: string;
  occasionLabel: string;
  description: string;
  coverUrl: string;
  invitePath: string;
  screenPath?: string;
  includedCapabilities: string[];
}

export const INTERACTIVE_DEMOS_SHOWCASE: readonly InteractiveDemoEntry[] = [
  {
    id: 'demo-wedding-full',
    category: 'wedding',
    styleId: 'romantic_ivory',
    styleName: 'Romantic Ivory',
    title: 'Boda de Valeria & Alejandro',
    occasionLabel: 'Bodas · Experiencia Completa',
    description:
      'Recorre cómo un invitado abre el sobre lacrado, confirma su asistencia familiar, consulta su mesa con QR, toma fotografías con marco y participa en vivo.',
    coverUrl: '/images/editorial/demo-wedding-cover.jpg',
    invitePath: '/boda',
    screenPath: '/boda/pantalla',
    includedCapabilities: [
      'Apertura animada y música',
      'Confirmación familiar y alergias',
      'Consulta de mesa y pase QR',
      'Cabina fotográfica y álbum en vivo',
      'Juegos, música y pantalla gigante',
    ],
  },
  {
    id: 'demo-xv-full',
    category: 'quinceanera',
    styleId: 'royal_emerald',
    styleName: 'Royal Emerald',
    title: 'Los XV de Isabella · Gala Interactiva',
    occasionLabel: 'XV Años · Celebración Interactiva',
    description:
      'Experimenta una fiesta de XV años donde todas las mesas compiten, comparten recuerdos con marcos dorados, votan canciones y proyectan en pantalla gigante.',
    coverUrl: '/images/editorial/demo-xv-cover.jpg',
    invitePath: '/xv',
    screenPath: '/xv/pantalla',
    includedCapabilities: [
      'Invitación real con cuenta regresiva',
      'Pases QR y asignación de mesas',
      'Cabina de fotos con marcos de gala',
      'Trivias, retos y votaciones al DJ',
      'Proyección sincronizada en salón',
    ],
  },
  {
    id: 'demo-xv-invita',
    category: 'quinceanera',
    styleId: 'xv_glam',
    styleName: 'XV Glam',
    title: 'Los XV de Isabella · Edición Invitación',
    occasionLabel: 'XV Años · Enfoque en Invitación Digital',
    description:
      'Ideal para apreciar el alcance centrado exclusivamente en una invitación de lujo con sobre Art Déco, padres y padrinos, ceremonia, recepción y confirmación.',
    coverUrl: '/images/demo/xv-glam-portrait.jpg',
    invitePath: '/demo/invita',
    includedCapabilities: [
      'Sobre Art Déco con sello XV',
      'Melodía de bienvenida',
      'Padres, padrinos y código de vestuario',
      'Mapas de ceremonia y recepción',
      'Confirmación de asistencia en línea',
    ],
  },
  {
    id: 'demo-birthday-full',
    category: 'birthday',
    styleId: 'golden_night',
    styleName: 'Golden Night',
    title: 'Celebración Golden Night',
    occasionLabel: 'Cumpleaños · Fiesta Nocturna',
    description:
      'Explora una recepción nocturna con estética grafito y oro, confirmación ágil, galería colaborativa, dinámicas entre amigos y pantalla para la hora loca.',
    coverUrl: '/images/editorial/demo-birthday-cover.jpg',
    invitePath: '/cumpleanos',
    screenPath: '/cumpleanos/pantalla',
    includedCapabilities: [
      'Invitación nocturna en negro y oro',
      'Confirmación e ingreso con QR',
      'Álbum colaborativo y dedicatorias',
      'Competencia entre mesas y ruleta',
      'Pantalla en vivo para el salón',
    ],
  },
  {
    id: 'demo-baby-shower',
    category: 'baby_shower',
    styleId: 'sweet_bloom',
    styleName: 'Sweet Bloom',
    title: 'Baby Shower de Emma',
    occasionLabel: 'Baby Shower · Recuerdos en Familia',
    description:
      'Vive una invitación tierna donde los familiares confirman su asistencia, toman fotografías con marcos delicados y graban mensajes de voz para el bebé.',
    coverUrl: '/images/editorial/baby-shower-cover.jpg',
    invitePath: '/demo/baby-shower',
    includedCapabilities: [
      'Invitación floral personalizada',
      'Detalles de padres y lista de regalos',
      'Confirmación de invitados',
      'Cabina de fotos con marcos tiernos',
      'Mensajes de voz y libro de deseos',
    ],
  },
  {
    id: 'demo-graduation',
    category: 'graduation',
    styleId: 'golden_achievement',
    styleName: 'Golden Achievement',
    title: 'Graduación de Valentina',
    occasionLabel: 'Graduaciones · Noche de Triunfo',
    description:
      'Conoce cómo presentar el logro académico con elegancia, organizar las mesas de familiares y amigos, capturar fotografías y animar el brindis.',
    coverUrl: '/images/editorial/graduation-cover.jpg',
    invitePath: '/demo/graduacion',
    screenPath: '/demo/graduacion/pantalla',
    includedCapabilities: [
      'Portada de honor y dedicatoria',
      'Consulta de mesa y acreditación QR',
      'Fotografías en vivo con marco',
      'Trivias y solicitudes musicales',
      'Pantalla gigante de celebración',
    ],
  },
  {
    id: 'demo-corporate',
    category: 'corporate',
    styleId: 'executive_black',
    styleName: 'Executive Black',
    title: 'Aurevia Business Summit',
    occasionLabel: 'Corporativos · Encuentro Empresarial',
    description:
      'Prueba una experiencia ejecutiva con agenda de conferencias, perfiles de ponentes, marcas aliadas, registro QR de asistentes y proyección institucional.',
    coverUrl: '/images/editorial/corporate-cover.jpg',
    invitePath: '/demo/corporativo',
    screenPath: '/demo/corporativo/pantalla',
    includedCapabilities: [
      'Agenda ejecutiva y ponentes',
      'Presencia de marca y aliados',
      'Registro y acreditación con QR',
      'Galería institucional moderada',
      'Pantalla 16:9 para auditorio o gala',
    ],
  },
];

/* ── SECCIÓN EDITORIAL: MUCHO MÁS QUE UNA INVITACIÓN ───────────────────────── */
export interface ExperiencePillarItem {
  id: string;
  eyebrow: string;
  title: string;
  benefit: string;
  details: string;
  imageUrl: string;
  demoLabel: string;
  demoPath: string;
}

export const AUREVIA_EXPERIENCE_PILLARS: readonly ExperiencePillarItem[] = [
  {
    id: 'pillar-invitations',
    eyebrow: 'Primera Impresión',
    title: 'Invitaciones digitales',
    benefit: 'Emociona a tus invitados desde el instante en que reciben tu enlace por WhatsApp.',
    details:
      'Cada invitación se abre con música, animaciones delicadas, cuenta regresiva, historia de los homenajeados, código de vestuario y mapas directos en Google Maps y Waze, sin instalar ninguna aplicación.',
    imageUrl: '/images/demo/xv-glam-portrait.jpg',
    demoLabel: 'Probar invitación en vivo',
    demoPath: '/demo/invita',
  },
  {
    id: 'pillar-guests',
    eyebrow: 'Tranquilidad y Orden',
    title: 'Confirmación de asistencia y organización de invitados',
    benefit: 'Conoce con exactitud quiénes te acompañarán y recibe a cada familia sin filas.',
    details:
      'Asigna cupos exactos por invitación, recibe observaciones alimentarias en tiempo real, organiza las mesas del salón y entrega pases individuales con código QR para una bienvenida impecable.',
    imageUrl: '/images/steps/step-3-comparte.jpg',
    demoLabel: 'Ver confirmación y pase QR',
    demoPath: '/boda',
  },
  {
    id: 'pillar-memories',
    eyebrow: 'Aurevia Social · Red Privada',
    title: 'Fotografías, historias y recuerdos compartidos',
    benefit: 'Reúne la mirada de todos tus invitados en un espacio privado que conservarás siempre.',
    details:
      'Desde la cámara de su propio celular, tus asistentes toman fotografías con marcos diseñados a la medida de tu evento, comparten historias, reaccionan, comentan y escriben dedicatorias firmadas.',
    imageUrl: '/images/editorial/demo-wedding-cover.jpg',
    demoLabel: 'Explorar Aurevia Social',
    demoPath: '/demo/social',
  },
  {
    id: 'pillar-games',
    eyebrow: 'Participación Real',
    title: 'Juegos interactivos',
    benefit: 'Rompe el hielo entre las mesas y convierte a cada asistente en parte de la celebración.',
    details:
      'Preguntas personalizadas sobre los protagonistas, retos fotográficos, sorteos, dinámicas grupales y votaciones musicales para que el DJ conozca qué quiere bailar el salón.',
    imageUrl: '/images/demo/xv-glam-gala.jpg',
    demoLabel: 'Probar dinámicas de fiesta',
    demoPath: '/demo/celebra',
  },
  {
    id: 'pillar-screen',
    eyebrow: 'Impacto en el Salón',
    title: 'Experiencias en pantalla gigante',
    benefit: 'Conecta los celulares con las pantallas del evento para vivir momentos memorables juntos.',
    details:
      'Proyecta en vivo el mural de fotografías aprobadas, mensajes especiales, clasificaciones por mesas y la cuenta regresiva audiovisual que enciende la hora loca.',
    imageUrl: '/images/demo/xv-glam-closing.jpg',
    demoLabel: 'Abrir pantalla gigante',
    demoPath: '/xv/pantalla',
  },
];

/* ── EXPERIENCIAS EXCLUSIVAS (SIMPLIFICACIÓN PREMIUM DE /EXPERIENCIAS) ─────── */
export interface ExclusiveExperienceItem {
  id: 'social' | 'play' | 'live';
  name: string;
  tagline: string;
  description: string;
  imageUrl: string;
  demoPath: string;
}

export const AUREVIA_EXCLUSIVE_EXPERIENCES: readonly ExclusiveExperienceItem[] = [
  {
    id: 'social',
    name: 'Aurevia Social',
    tagline: 'Una celebración, cientos de historias.',
    description:
      'Red social privada donde tus invitados comparten historias, fotografías con marcos personalizados, reacciones y dedicatorias.',
    imageUrl: '/images/editorial/demo-wedding-cover.jpg',
    demoPath: '/social/valeria-alejandro',
  },
  {
    id: 'play',
    name: 'Aurevia Play',
    tagline: 'Cuatro desafíos, un campeón.',
    description:
      'Dinámicas interactivas en tiempo real desde el celular para conectar a todas las mesas y animar la recepción.',
    imageUrl: '/images/demo/xv-glam-gala.jpg',
    demoPath: '/play/valeria-alejandro',
  },
  {
    id: 'live',
    name: 'Aurevia Live',
    tagline: 'Tus mejores momentos en pantalla gigante.',
    description:
      'Proyección sincronizada de fotografías autorizadas, dedicatorias, ranking y momentos especiales en el salón.',
    imageUrl: '/images/demo/xv-glam-closing.jpg',
    demoPath: '/boda/pantalla',
  },
];

