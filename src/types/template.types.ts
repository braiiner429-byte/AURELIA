import { z } from 'zod';
import type { EventRecord, EventType } from './event.types';
import { playV2ConfigSchema } from '@/features/play-v2/types';
import { socialConfigSchema } from '@/features/social/types';
import { normalizeEventDate } from '@/lib/eventDate.mjs';

export type TemplateId = 'luxury_classic' | 'royal_emerald' | 'golden_night' | 'xv_glam';
export type TemplateCategory =
  | 'wedding'
  | 'quinceanera'
  | 'birthday_vip'
  | 'baby_shower'
  | 'graduation'
  | 'corporate';
export type AnimationStyle = 'none' | 'subtle_fade' | 'editorial_reveal' | 'gold_shimmer';
export type SectionId =
  | 'cover'
  | 'countdown'
  | 'message'
  | 'location'
  | 'schedule'
  | 'dress_code'
  | 'gift_info'
  | 'gallery'
  | 'rsvp'
  | 'footer';

export const SECTION_LABELS: Record<SectionId, string> = {
  cover: 'Portada Principal',
  countdown: 'Cuenta Regresiva',
  message: 'Mensaje Personalizado',
  location: 'Ubicación y Mapas',
  schedule: 'Cronograma',
  dress_code: 'Código de Vestimenta',
  gift_info: 'Información de Regalos',
  gallery: 'Galería de Portada',
  rsvp: 'Confirmación RSVP (Extensión Fase 3)',
  footer: 'Pie de Invitación',
};

export const invitationThemeSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido'),
  secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido'),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido'),
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido'),
  surfaceColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido'),
  textColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido'),
  fontHeading: z.string().min(2).max(80),
  fontBody: z.string().min(2).max(80),
});

export type InvitationThemeTokens = z.infer<typeof invitationThemeSchema>;

const safeUrlSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || v.startsWith('https://') || v.startsWith('http://'), {
    message: 'La URL debe comenzar con https:// o http://',
  });

export const scheduleItemSchema = z.object({
  id: z.string().min(1),
  time: z.string().trim().min(1).max(30),
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(220).default(''),
});

export const galleryPhotoSchema = z.object({
  id: z.string().min(1),
  storagePath: z.string().min(1),
  caption: z.string().trim().max(120).default(''),
});

export const sectionConfigItemSchema = z.object({
  id: z.enum([
    'cover',
    'countdown',
    'message',
    'location',
    'schedule',
    'dress_code',
    'gift_info',
    'gallery',
    'rsvp',
    'footer',
  ]),
  enabled: z.boolean(),
});

export const introTypeSchema = z.enum([
  'none',
  'envelope_seal',
  'monogram_reveal',
  'silk_curtains',
  'cinematic_light',
  'number_reveal',
  'photo_fade',
  'minimalist',
  'floral_reveal',
  'particle_reveal',
  'signature_gommage',
  'liquid_luxury',
  'kinetic_editorial',
  'crystal_refraction',
  'silk_motion',
  'cinematic_aperture',
  'spatial_memories',
  'light_sculpture',
  'focus_reveal',
  'aurora_veil',
]);

export type IntroType = z.infer<typeof introTypeSchema>;

export const ambientEffectSchema = z.enum([
  'none',
  'golden_dust',
  'champagne_lights',
  'silk_motion',
  'floating_petals',
  'botanical_motion',
  'crystal_glow',
  'celestial_dreams',
  'floating_clouds',
  'editorial_lines',
  'aurora_light',
  'pearl_reflections',
  'celebration_sparkle',
  'watercolor_motion',
  'luxury_spotlight',
]);

export type AmbientEffectId = z.infer<typeof ambientEffectSchema>;

export const identityConfigSchema = z.object({
  buttonStyle: z.enum(['pill', 'editorial', 'outline_gold']).default('pill'),
  cardStyle: z.enum(['elevated', 'bordered', 'glass']).default('elevated'),
  texture: z.enum(['none', 'linen', 'silk', 'marble']).default('none'),
  ornamentStyle: z.enum(['classic', 'botanical', 'geometric', 'minimal']).default('classic'),
  backgroundPattern: z.enum(['solid', 'radial_glow', 'soft_gradient']).default('solid'),
});

export const signatureSceneSchema = z.object({
  intensity: z.enum(['sutil', 'elegante', 'deslumbrante']).default('elegante'),
  effects: z.object({
    particles: z.boolean().default(true), light: z.boolean().default(true),
    reflections: z.boolean().default(true), parallax: z.boolean().default(true),
    interaction: z.boolean().default(true), reveals: z.boolean().default(true),
  }).prefault({}),
  scenes: z.record(z.string(), z.enum(['automatica', 'tranquila', 'protagonista', 'estatica'])).default({}),
  composition: z.enum(['arco', 'editorial', 'panoramica']).default('arco'),
  speed: z.enum(['slow', 'balanced', 'lively']).default('balanced'),
});
export type SignatureScene = z.infer<typeof signatureSceneSchema>;

export const motionConfigSchema = z.object({
  introType: introTypeSchema.default('none'),
  introFirstVisitOnly: z.boolean().default(true),
  introDurationMs: z.number().min(800).max(8000).default(2800),
  introHeadline: z.string().trim().max(120).default(''),
  titleReveal: z.enum(['none', 'fade', 'slide', 'scale']).default('fade'),
  photoMotion: z.enum(['none', 'ken_burns', 'soft_zoom']).default('soft_zoom'),
  particlesEnabled: z.boolean().default(false),
  particlesType: z.enum(['none', 'golden_dust', 'petals', 'bokeh', 'crystal']).default('none'),
  particlesDensity: z.enum(['low', 'medium', 'high']).default('low'),
  lightingEffect: z
    .enum(['none', 'ambient_glow', 'cinematic_light', 'silk_motion', 'crystal_light'])
    .default('ambient_glow'),
  lightingColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#B99A61'),
  lightingIntensity: z.enum(['soft', 'medium']).default('soft'),
  sectionTransition: z.enum(['none', 'fade', 'slide', 'scale']).default('fade'),
  buttonAnimation: z.enum(['subtle', 'shine', 'lift']).default('lift'),
  confettiEnabled: z.boolean().default(true),
  parallaxEnabled: z.boolean().default(false),
  // Motor ampliado de Ambientación Visual (compatibilidad total con eventos previos)
  ambientPrimaryEffect: ambientEffectSchema.optional(),
  ambientSecondaryEffect: ambientEffectSchema.optional(),
  ambientSpeed: z.enum(['slow', 'balanced', 'lively']).optional(),
  ambientAutoColor: z.boolean().optional(),
  ambientOpacity: z.number().min(0.1).max(1).optional(),
  ambientParticleSize: z.enum(['sm', 'md', 'lg']).optional(),
  ambientDirection: z.enum(['up', 'down', 'diagonal', 'radial']).optional(),
  ambientDepth: z.enum(['flat', 'layered', 'cinematic']).optional(),
  signatureMotionProfile: z
    .enum([
      'classic_romance',
      'royal_gold',
      'soft_celebration',
      'modern_party',
      'editorial_luxury',
      'corporate_elegance',
    ])
    .optional(),
  goldSweepEnabled: z.boolean().optional(),
  signatureScene: signatureSceneSchema.optional(),
  gommageElement: z.enum(['monogram', 'name', 'logo']).optional(),
  gommageIntensity: z.enum(['sutil', 'elegante', 'deslumbrante']).optional(),
});

export const audioConfigSchema = z.object({
  enabled: z.boolean().default(false),
  trackId: z.string().nullable().default(null),
  customTrackPath: z.string().nullable().default(null),
  customTrackName: z.string().nullable().default(null),
  volume: z.number().min(0.05).max(1).default(0.35),
  loop: z.boolean().default(true),
  fadeIn: z.boolean().default(true),
  fadeOut: z.boolean().default(true),
  introSoundEnabled: z.boolean().default(true),
  awardSoundEnabled: z.boolean().default(true),
  countdownSoundEnabled: z.boolean().default(true),
});

export const sectionOverrideSchema = z.object({
  customTitle: z.string().trim().max(120).optional(),
  presentationStyle: z.enum(['default', 'editorial', 'card']).default('default'),
});

export const linkSettingsSchema = z.object({
  previousSlugs: z.array(z.string()).max(15).default([]),
  ogTitle: z.string().trim().max(120).default(''),
  ogDescription: z.string().trim().max(260).default(''),
  ogImagePath: z.string().nullable().default(null),
  ogShowDate: z.boolean().default(true),
  ogIsPrivateGeneric: z.boolean().default(false),
  whatsappMessages: z.record(z.string(), z.string().max(600)).default({}),
});

export type LinkSettingsConfig = z.infer<typeof linkSettingsSchema>;

export const photoFrameSchema = z.object({
  id: z.string(),
  name: z.string().max(80),
  format: z.enum(['vertical_9_16', 'portrait_3_4', 'square_1_1', 'landscape_4_3', 'landscape_16_9']),
  width: z.number(),
  height: z.number(),
  storagePath: z.string().nullable().default(null),
  family: z
    .enum([
      'signature',
      'royal_celebration',
      'golden_night',
      'editorial',
      'botanical',
      'photo_stories',
      'memories_collection',
    ])
    .optional(),
  presetStyle: z.enum(['wedding_ivory', 'xv_emerald', 'birthday_gold', 'minimal_gold']).optional(),
  order: z.number().default(1),
  active: z.boolean().default(true),
  isDefault: z.boolean().optional(),
  safeArea: z
    .object({
      topPct: z.number().default(6),
      rightPct: z.number().default(6),
      bottomPct: z.number().default(14),
      leftPct: z.number().default(6),
    })
    .default({ topPct: 6, rightPct: 6, bottomPct: 14, leftPct: 6 }),
  editableText: z.string().max(120).default(''),
  subtitleDate: z.string().max(80).optional(),
  monogram: z.string().max(24).optional(),
  primaryColor: z.string().max(24).optional(),
  accentColor: z.string().max(24).optional(),
  textPosition: z.enum(['top', 'bottom']).optional(),
  version: z.number().default(1),
});

export const photoLiveSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  availability: z.enum(['always', 'before', 'during', 'after']).optional().default('always'),
  maxResolutionPx: z.number().min(1200).max(2560).default(1920),
  allowFileFallback: z.boolean().default(true),
  allowDownloads: z.boolean().default(true),
  frames: z.array(photoFrameSchema).max(20).default([]),
});

export const rsvpFieldsConfigSchema = z.object({
  allergies: z.boolean().default(true),
  dietaryRestrictions: z.boolean().default(true),
  specialMenu: z.boolean().default(true),
  accessibilityNeeds: z.boolean().default(true),
  observations: z.boolean().default(true),
});

export const guestRsvpConfigSchema = z.object({
  mode: z.enum(['simple', 'advanced']),
  allowCompanions: z.boolean().default(true),
  requireCompanionNames: z.boolean().default(true),
  maxPeoplePerRsvp: z.number().int().min(1).max(9).nullable().default(null),
  plannedCapacity: z.number().int().min(1).max(10000).nullable().default(null),
  thankYouMessage: z.string().trim().max(240).default('Gracias por responder. Nos alegra saber de ti.'),
});

export const assistantFaqItemSchema = z.object({
  id: z.string(),
  label: z.string().trim().min(1).max(40),
  question: z.string().trim().min(1).max(160),
  answer: z.string().trim().max(500),
});

export const assistantConfigSchema = z.object({
  enabled: z.boolean().default(true),
  title: z.string().trim().max(80).default('Asistente del Evento'),
  welcomeMessage: z
    .string()
    .trim()
    .max(260)
    .default('¡Hola! Selecciona una consulta rápida para ver la información oficial del evento.'),
  customFaqs: z.array(assistantFaqItemSchema).max(12).default([]),
});

export const navigationConfigSchema = z.object({
  enabled: z.boolean().default(true),
  stage: z.enum(['before', 'during', 'after']).default('during'),
  modules: z
    .object({
      photos: z.boolean().default(true),
      camera: z.boolean().default(true),
      games: z.boolean().default(true),
      messages: z.boolean().default(true),
      voice: z.boolean().default(true),
      table: z.boolean().default(true),
      dj: z.boolean().default(true),
    })
    .default({
      photos: true,
      camera: true,
      games: true,
      messages: true,
      voice: true,
      table: true,
      dj: true,
    }),
});

export const voiceMemoriesConfigSchema = z.object({
  enabled: z.boolean().default(true),
  maxDurationSeconds: z.number().int().min(10).max(300).default(60),
});

export type IdentityConfig = z.infer<typeof identityConfigSchema>;
export type MotionConfig = z.infer<typeof motionConfigSchema>;
export type AudioConfig = z.infer<typeof audioConfigSchema>;
export type RsvpFieldsConfig = z.infer<typeof rsvpFieldsConfigSchema>;
export type AssistantConfig = z.infer<typeof assistantConfigSchema>;
export type NavigationConfig = z.infer<typeof navigationConfigSchema>;

export const familySectionSchema = z.object({
  enabled: z.boolean().default(true),
  parentsTitle: z.string().trim().max(60).default('Mis Padres'),
  parentsNames: z.string().trim().max(180).default(''),
  godparentsTitle: z.string().trim().max(60).default('Mis Padrinos'),
  godparentsNames: z.string().trim().max(180).default(''),
});

export const ceremonyLocationSchema = z.object({
  enabled: z.boolean().default(false),
  title: z.string().trim().max(80).default('Ceremonia Religiosa'),
  timeLabel: z.string().trim().max(60).default('5:30 PM'),
  venueName: z.string().trim().max(160).default(''),
  address: z.string().trim().max(240).default(''),
  googleMapsUrl: safeUrlSchema.default(''),
  wazeUrl: safeUrlSchema.default(''),
});

export const bankTransferSchema = z.object({
  enabled: z.boolean().default(false),
  showEnvelopeRain: z.boolean().default(true),
  bankName: z.string().trim().max(80).default(''),
  accountHolder: z.string().trim().max(120).default(''),
  accountTypeAndNumber: z.string().trim().max(120).default(''),
  note: z.string().trim().max(220).default(''),
});

export const closingSectionSchema = z.object({
  title: z.string().trim().max(80).default('Te Espero'),
  message: z.string().trim().max(300).default('Será un honor compartir contigo esta noche inolvidable.'),
  photoPath: z.string().nullable().default(null),
});

export const categoryMetaSchema = z.object({
  babyName: z.string().max(100).optional(),
  parentsNames: z.string().max(140).optional(),
  activitiesNote: z.string().max(260).optional(),
  graduateName: z.string().max(120).optional(),
  degreeOrAchievement: z.string().max(140).optional(),
  institutionName: z.string().max(140).optional(),
  familyDedication: z.string().max(300).optional(),
  companyName: z.string().max(140).optional(),
  ctaLabel: z.string().max(60).optional(),
  ctaUrl: z.string().max(240).optional(),
  officialWebsite: z.string().max(240).optional(),
  contactEmail: z.string().max(120).optional(),
  materialsNote: z.string().max(240).optional(),
  sponsors: z.array(z.string().max(80)).max(12).optional(),
  speakers: z
    .array(
      z.object({
        name: z.string().max(80),
        role: z.string().max(100),
        topic: z.string().max(140).optional(),
      }),
    )
    .max(12)
    .optional(),
});

export type CategoryMetaConfig = z.infer<typeof categoryMetaSchema>;

export const invitationConfigSchema = z.object({
  templateId: z.enum(['luxury_classic', 'royal_emerald', 'golden_night', 'xv_glam']),
  honorees: z.string().trim().min(2, 'Ingresa el nombre de los homenajeados').max(120),
  title: z.string().trim().min(2, 'Ingresa el título del evento').max(140),
  subtitle: z.string().trim().max(160).default(''),
  description: z.string().trim().max(600).default(''),
  eventType: z.enum(['wedding', 'quinceanera', 'birthday_vip', 'corporate', 'other']),
  eventDate: z.string().nullable().default(null),
  timezone: z.string().min(2).default('America/Bogota'),
  monogram: z.string().trim().max(12).default(''),
  heroPhotoFocalPoint: z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) }).optional(),
  heroPhotoPath: z.string().nullable().default(null),
  logoPath: z.string().nullable().default(null),
  theme: invitationThemeSchema,
  location: z.object({
    venueName: z.string().trim().max(160).default(''),
    address: z.string().trim().max(240).default(''),
    googleMapsUrl: safeUrlSchema.default(''),
    wazeUrl: safeUrlSchema.default(''),
  }),
  dressCode: z.object({
    title: z.string().trim().max(120).default('Etiqueta Formal'),
    description: z.string().trim().max(300).default(''),
    paletteNotes: z.string().trim().max(220).default(''),
    recommendedColors: z.array(z.string()).max(6).optional(),
  }),
  giftInfo: z.object({
    title: z.string().trim().max(120).default('Mesa de Regalos / Lluvia de Sobres'),
    description: z.string().trim().max(320).default(''),
    note: z.string().trim().max(240).default(''),
  }),
  schedule: z.array(scheduleItemSchema).max(12),
  customMessages: z.object({
    welcomeTitle: z.string().trim().max(120).default('Bienvenidos a Nuestra Celebración'),
    welcomeBody: z.string().trim().max(600).default(''),
    footerNote: z.string().trim().max(200).default('Con cariño, esperamos contar con tu presencia.'),
  }),
  galleryPhotos: z.array(galleryPhotoSchema).max(12),
  animationStyle: z.enum(['none', 'subtle_fade', 'editorial_reveal', 'gold_shimmer']),
  sections: z.array(sectionConfigItemSchema),
  stylePresetId: z
    .enum([
      'marble_signature',
      'romantic_ivory',
      'royal_emerald',
      'golden_night',
      'royal_sapphire',
      'rose_elegance',
      'modern_pearl',
      'burgundy_prestige',
      'botanical_essence',
      'sweet_bloom',
      'little_dream',
      'modern_baby',
      'golden_achievement',
      'future_motion',
      'academic_prestige',
      'executive_black',
      'business_pulse',
      'modern_summit',
      'something_blue',
      'tuscan_romance',
      'crystal_blue',
      'royal_champagne',
      'rose_diamond',
      'emerald_pearl',
      'vanilla_celebration',
      'coral_sunset',
      'lilac_party',
      'blue_celebration',
      'milestone_editorial',
      'butter_baby',
      'little_safari',
      'moon_stars',
      'silver_diploma',
      'legacy_burgundy',
      'new_horizons',
      'innovation_blue',
      'architectural_silver',
      'corporate_aqua',
      'luxury_brand',
    ])
    .optional(),
  templateCategory: z
    .enum(['wedding', 'quinceanera', 'birthday_vip', 'baby_shower', 'graduation', 'corporate'])
    .optional(),
  categoryMeta: categoryMetaSchema.optional(),
  identity: identityConfigSchema.optional(),
  motion: motionConfigSchema.optional(),
  audio: audioConfigSchema.optional(),
  sectionOverrides: z.record(z.string(), sectionOverrideSchema).optional(),
  linkSettings: linkSettingsSchema.optional(),
  photoLive: photoLiveSettingsSchema.optional(),
  rsvpFields: rsvpFieldsConfigSchema.optional(),
  guestRsvp: guestRsvpConfigSchema.optional(),
  assistant: assistantConfigSchema.optional(),
  navigation: navigationConfigSchema.optional(),
  voiceMemories: voiceMemoriesConfigSchema.optional(),
  familySection: familySectionSchema.optional(),
  ceremonyLocation: ceremonyLocationSchema.optional(),
  bankTransfer: bankTransferSchema.optional(),
  closingSection: closingSectionSchema.optional(),
  playV2: playV2ConfigSchema.optional(),
  social: socialConfigSchema.optional(),
});

export type InvitationConfig = z.infer<typeof invitationConfigSchema>;

export const DEFAULT_SECTIONS_ORDER: Array<{ id: SectionId; enabled: boolean }> = [
  { id: 'cover', enabled: true },
  { id: 'countdown', enabled: true },
  { id: 'message', enabled: true },
  { id: 'location', enabled: true },
  { id: 'schedule', enabled: true },
  { id: 'dress_code', enabled: true },
  { id: 'gift_info', enabled: true },
  { id: 'gallery', enabled: true },
  { id: 'rsvp', enabled: true },
  { id: 'footer', enabled: true },
];

export type TemplatePresetDefinition = {
  id: TemplateId;
  name: string;
  occasion: string;
  description: string;
  suggestedEventType: EventType;
  hasBotanicalAccents: boolean;
  isDarkTheme: boolean;
  theme: InvitationThemeTokens;
  defaultCopy: {
    title: string;
    subtitle: string;
    honorees: string;
    monogram: string;
    welcomeTitle: string;
    welcomeBody: string;
    dressCodeTitle: string;
    dressCodeDescription: string;
    giftTitle: string;
    giftDescription: string;
  };
};

export const TEMPLATE_PRESETS: Record<TemplateId, TemplatePresetDefinition> = {
  luxury_classic: {
    id: 'luxury_classic',
    name: 'Luxury Classic',
    occasion: 'Bodas',
    description: 'Estética editorial en marfil, oro champaña y tipografía serif clásica.',
    suggestedEventType: 'wedding',
    hasBotanicalAccents: false,
    isDarkTheme: false,
    theme: {
      primaryColor: '#1F2421',
      secondaryColor: '#5C6660',
      accentColor: '#C5A059',
      backgroundColor: '#FAF7F2',
      surfaceColor: '#FFFFFF',
      textColor: '#1F2421',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Montserrat',
    },
    defaultCopy: {
      title: 'Nuestra Boda',
      subtitle: 'Uniendo nuestras vidas para siempre',
      honorees: 'Sofía & Sebastián',
      monogram: 'S & S',
      welcomeTitle: 'El Comienzo de Nuestro Siempre',
      welcomeBody:
        'Hay momentos en la vida que merecen ser compartidos con quienes más amamos. Acompáñanos a celebrar el día en que decimos sí para toda la vida.',
      dressCodeTitle: 'Etiqueta Rigurosa / Formal',
      dressCodeDescription: 'Traje formal oscuro o vestido largo de noche.',
      giftTitle: 'Lluvia de Sobres',
      giftDescription:
        'Tu presencia es nuestro mejor regalo. Si deseas brindarnos un detalle adicional, habrá un cofre especial en la recepción.',
    },
  },
  royal_emerald: {
    id: 'royal_emerald',
    name: 'Royal Emerald',
    occasion: 'XV Años',
    description: 'Verde esmeralda profundo, dorado metálico y detalles botánicos discretos.',
    suggestedEventType: 'quinceanera',
    hasBotanicalAccents: true,
    isDarkTheme: false,
    theme: {
      primaryColor: '#14261F',
      secondaryColor: '#1F3A30',
      accentColor: '#D4AF37',
      backgroundColor: '#FAF7F2',
      surfaceColor: '#FFFFFF',
      textColor: '#14261F',
      fontHeading: 'Cinzel',
      fontBody: 'Montserrat',
    },
    defaultCopy: {
      title: 'Mis XV Años',
      subtitle: 'Una Noche Real e Inolvidable',
      honorees: 'Valentina Morales',
      monogram: 'XV · V',
      welcomeTitle: 'Una Nueva Etapa Comienza',
      welcomeBody:
        'Con la bendición de Dios y el amor de mi familia, te invito a vivir conmigo una noche llena de magia, música y alegría.',
      dressCodeTitle: 'Gala / Etiqueta Juvenil',
      dressCodeDescription:
        'Vestimenta formal elegante. Reservamos el verde esmeralda para la quinceañera.',
      giftTitle: 'Cofre de Deseos',
      giftDescription:
        'Tu compañía hace mágica esta noche; si deseas obsequiar un detalle, dispondremos de lluvia de sobres.',
    },
  },
  golden_night: {
    id: 'golden_night',
    name: 'Golden Night',
    occasion: 'Cumpleaños y Aniversarios',
    description: 'Atmósfera nocturna en negro, grafito y dorado metálico elegante.',
    suggestedEventType: 'birthday_vip',
    hasBotanicalAccents: false,
    isDarkTheme: true,
    theme: {
      primaryColor: '#D4AF37',
      secondaryColor: '#252A34',
      accentColor: '#D4AF37',
      backgroundColor: '#0C0E12',
      surfaceColor: '#161922',
      textColor: '#F5F2EB',
      fontHeading: 'Cinzel',
      fontBody: 'Montserrat',
    },
    defaultCopy: {
      title: 'Celebración Golden Night',
      subtitle: 'Gala de Aniversario & Cumpleaños',
      honorees: 'Roberto Morales · 50 Años',
      monogram: '50 · RM',
      welcomeTitle: 'Brindemos por Medio Siglo',
      welcomeBody:
        'Una trayectoria de vida, sueños cumplidos y grandes amistades merece celebrarse en grande bajo las luces de una noche inolvidable.',
      dressCodeTitle: 'Black Tie / Cóctel Nocturno',
      dressCodeDescription: 'Traje oscuro, cóctel elegante o acentos dorados.',
      giftTitle: 'Tu Presencia es el Mejor Brindis',
      giftDescription:
        'No se requiere obsequio material; el verdadero regalo es compartir la pista y la copa en alto.',
    },
  },
  xv_glam: {
    id: 'xv_glam',
    name: 'Aurevia XV Glam',
    occasion: 'XV Años (Plan Invita)',
    description: 'Negro cálido Art Deco, dorado champaña metálico, marfil y elegancia editorial.',
    suggestedEventType: 'quinceanera',
    hasBotanicalAccents: false,
    isDarkTheme: true,
    theme: {
      primaryColor: '#D4AF37',
      secondaryColor: '#C5A059',
      accentColor: '#E7C873',
      backgroundColor: '#0B0B0D',
      surfaceColor: '#131317',
      textColor: '#FAF6EE',
      fontHeading: 'Cinzel',
      fontBody: 'Montserrat',
    },
    defaultCopy: {
      title: 'Mis XV Años',
      subtitle: 'Una Noche Dorada e Inolvidable',
      honorees: 'Isabella Restrepo',
      monogram: 'XV · I',
      welcomeTitle: 'El Comienzo de un Nuevo Capítulo',
      welcomeBody:
        'Con inmensa alegría te invito a celebrar conmigo una noche de gala, luces cálidas y recuerdos eternos.',
      dressCodeTitle: 'Etiqueta Formal / Gala',
      dressCodeDescription:
        'Vestido largo de noche o traje formal oscuro. Con cariño, reservamos el dorado champaña para la quinceañera.',
      giftTitle: 'Un Detalle con Cariño',
      giftDescription:
        'Tu compañía es mi mayor regalo. Si deseas tener un detalle adicional, contaremos con lluvia de sobres en la recepción.',
    },
  },
};

export function createDefaultInvitationConfig(
  templateId: TemplateId = 'luxury_classic',
  overrides?: Partial<InvitationConfig>,
): InvitationConfig {
  const preset = TEMPLATE_PRESETS[templateId];
  return {
    templateId,
    honorees: overrides?.honorees ?? preset.defaultCopy.honorees,
    title: overrides?.title ?? preset.defaultCopy.title,
    subtitle: overrides?.subtitle ?? preset.defaultCopy.subtitle,
    description: overrides?.description ?? '',
    eventType: overrides?.eventType ?? preset.suggestedEventType,
    eventDate: overrides?.eventDate ?? null,
    timezone: overrides?.timezone ?? 'America/Bogota',
    monogram: overrides?.monogram ?? preset.defaultCopy.monogram,
    heroPhotoPath: overrides?.heroPhotoPath ?? null,
    logoPath: overrides?.logoPath ?? null,
    theme: overrides?.theme ?? { ...preset.theme },
    location: overrides?.location ?? {
      venueName: '',
      address: '',
      googleMapsUrl: '',
      wazeUrl: '',
    },
    dressCode: overrides?.dressCode ?? {
      title: preset.defaultCopy.dressCodeTitle,
      description: preset.defaultCopy.dressCodeDescription,
      paletteNotes: '',
    },
    giftInfo: overrides?.giftInfo ?? {
      title: preset.defaultCopy.giftTitle,
      description: preset.defaultCopy.giftDescription,
      note: '',
    },
    schedule: overrides?.schedule ?? [
      { id: 'sch-1', time: '18:00', title: 'Recepción de Invitados', description: 'Cóctel de bienvenida en jardín.' },
      { id: 'sch-2', time: '19:30', title: 'Ceremonia & Brindis', description: 'Momento central de la noche.' },
      { id: 'sch-3', time: '21:00', title: 'Cena y Celebración', description: 'Música en vivo y pista abierta.' },
    ],
    customMessages: overrides?.customMessages ?? {
      welcomeTitle: preset.defaultCopy.welcomeTitle,
      welcomeBody: preset.defaultCopy.welcomeBody,
      footerNote: 'Gracias por formar parte de este capítulo tan especial.',
    },
    galleryPhotos: overrides?.galleryPhotos ?? [],
    animationStyle: overrides?.animationStyle ?? 'subtle_fade',
    sections: overrides?.sections ?? DEFAULT_SECTIONS_ORDER.map((s) => ({ ...s })),
    stylePresetId:
      overrides?.stylePresetId ??
      (templateId === 'royal_emerald'
        ? 'royal_emerald'
        : templateId === 'golden_night'
          ? 'golden_night'
          : 'romantic_ivory'),
    templateCategory: overrides?.templateCategory,
    categoryMeta: overrides?.categoryMeta,
    identity: overrides?.identity ?? identityConfigSchema.parse({}),
    motion: overrides?.motion ?? motionConfigSchema.parse({}),
    audio: overrides?.audio ?? audioConfigSchema.parse({}),
    guestRsvp: overrides?.guestRsvp ?? {
      mode: 'simple',
      allowCompanions: true,
      requireCompanionNames: true,
      maxPeoplePerRsvp: null,
      plannedCapacity: null,
      thankYouMessage: 'Gracias por responder. Nos alegra saber de ti.',
    },
    sectionOverrides: overrides?.sectionOverrides ?? {},
    linkSettings: overrides?.linkSettings ?? linkSettingsSchema.parse({}),
    familySection: overrides?.familySection,
    ceremonyLocation: overrides?.ceremonyLocation,
    bankTransfer: overrides?.bankTransfer,
    closingSection: overrides?.closingSection,
    playV2: overrides?.playV2,
    social: overrides?.social,
  };
}

export function resolveInvitationConfig(
  event: Pick<
    EventRecord,
    | 'template_id'
    | 'title'
    | 'subtitle'
    | 'event_type'
    | 'event_date'
    | 'timezone'
    | 'venue_name'
    | 'venue_address'
    | 'maps_url'
    | 'dress_code'
    | 'theme_config'
  >,
  rawConfig?: Record<string, unknown> | null,
): InvitationConfig {
  const tid = ((rawConfig?.templateId as TemplateId | undefined) ??
    event.template_id ??
    'luxury_classic') as TemplateId;
  const base = createDefaultInvitationConfig(tid, {
    title: event.title,
    subtitle: event.subtitle,
    honorees: event.title.replace(/^\[TEST\]\s*/i, ''),
    eventType: event.event_type,
    eventDate: normalizeEventDate(event.event_date),
    timezone: event.timezone,
    location: {
      venueName: event.venue_name,
      address: event.venue_address,
      googleMapsUrl: event.maps_url,
      wazeUrl: '',
    },
    dressCode: {
      title: event.dress_code || TEMPLATE_PRESETS[tid].defaultCopy.dressCodeTitle,
      description: TEMPLATE_PRESETS[tid].defaultCopy.dressCodeDescription,
      paletteNotes: '',
    },
    theme: {
      ...TEMPLATE_PRESETS[tid].theme,
      primaryColor: event.theme_config?.primaryColor || TEMPLATE_PRESETS[tid].theme.primaryColor,
      accentColor: event.theme_config?.accentColor || TEMPLATE_PRESETS[tid].theme.accentColor,
      backgroundColor: event.theme_config?.backgroundColor || TEMPLATE_PRESETS[tid].theme.backgroundColor,
      textColor: event.theme_config?.textColor || TEMPLATE_PRESETS[tid].theme.textColor,
      fontHeading: event.theme_config?.fontHeading || TEMPLATE_PRESETS[tid].theme.fontHeading,
      fontBody: event.theme_config?.fontBody || TEMPLATE_PRESETS[tid].theme.fontBody,
    },
  });

  if (!rawConfig || Object.keys(rawConfig).length === 0) {
    return { ...base, guestRsvp: { ...base.guestRsvp!, mode: 'advanced' } };
  }

  const parsed = invitationConfigSchema.safeParse({
    ...base,
    ...rawConfig,
    guestRsvp: rawConfig.guestRsvp ?? { ...base.guestRsvp, mode: 'advanced' },
    eventDate: Object.prototype.hasOwnProperty.call(rawConfig, 'eventDate')
      ? normalizeEventDate(rawConfig.eventDate)
      : base.eventDate,
    theme: { ...base.theme, ...(rawConfig.theme as object | undefined) },
    location: { ...base.location, ...(rawConfig.location as object | undefined) },
    dressCode: { ...base.dressCode, ...(rawConfig.dressCode as object | undefined) },
    giftInfo: { ...base.giftInfo, ...(rawConfig.giftInfo as object | undefined) },
    customMessages: {
      ...base.customMessages,
      ...(rawConfig.customMessages as object | undefined),
    },
    identity: {
      ...base.identity,
      ...(rawConfig.identity as object | undefined),
    },
    motion: {
      ...base.motion,
      ...(rawConfig.motion as object | undefined),
    },
    audio: {
      ...base.audio,
      ...(rawConfig.audio as object | undefined),
    },
    linkSettings: {
      ...base.linkSettings,
      ...(rawConfig.linkSettings as object | undefined),
    },
  });

  if (parsed.success) {
    // Ensure all 10 known sections exist if older configs missed any
    const known = new Set(parsed.data.sections.map((s) => s.id));
    const missing = DEFAULT_SECTIONS_ORDER.filter((d) => !known.has(d.id));
    return {
      ...parsed.data,
      sections: [...parsed.data.sections, ...missing],
    };
  }

  return base;
}
