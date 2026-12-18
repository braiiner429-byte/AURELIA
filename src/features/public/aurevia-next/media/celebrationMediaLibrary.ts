import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';

export type MediaMomentType =
  | 'expectation'
  | 'arrival'
  | 'emotion'
  | 'candid_selfie'
  | 'dance'
  | 'toast'
  | 'play'
  | 'live_projection'
  | 'family_memory'
  | 'gala';

export type MediaOrientation = 'portrait' | 'landscape' | 'square';

export type MediaSectionId =
  | 'hero'
  | 'universos'
  | 'social'
  | 'play'
  | 'live'
  | 'memories'
  | 'plans'
  | 'footer'
  | 'demo_social';

export interface CelebrationMediaAsset {
  id: string;
  category: CelebrationCategoryId;
  momentType: MediaMomentType;
  orientation: MediaOrientation;
  recommendedAspectRatio: string;
  recommendedResolution: string;
  mobileFocus: readonly [number, number];
  objectPosition: string;
  targetSections: readonly MediaSectionId[];
  src: string;
  webpSrc: string;
  alt: string;
  sceneBrief: string;
}

function focusToCss(focus: readonly [number, number]): string {
  return `${Math.round(focus[0] * 100)}% ${Math.round(focus[1] * 100)}%`;
}

function slotAsset(
  id: string,
  basePath: string,
  category: CelebrationCategoryId,
  momentType: MediaMomentType,
  orientation: MediaOrientation,
  recommendedAspectRatio: string,
  recommendedResolution: string,
  mobileFocus: readonly [number, number],
  targetSections: readonly MediaSectionId[],
  alt: string,
  sceneBrief: string,
): CelebrationMediaAsset {
  return {
    id,
    category,
    momentType,
    orientation,
    recommendedAspectRatio,
    recommendedResolution,
    mobileFocus,
    objectPosition: focusToCss(mobileFocus),
    targetSections,
    src: `/images/${basePath}.jpg`,
    webpSrc: `/images/${basePath}.webp`,
    alt,
    sceneBrief,
  };
}

/**
 * Registro centralizado de espacios fotográficos de Aurevia.
 * Utiliza exclusivamente los recursos editoriales originales autorizados en `/images/`
 * y documenta orientación, relación de aspecto y escena recomendada para sustitución directa
 * sin modificar componentes, animaciones ni lógica comercial.
 */
export const CELEBRATION_MEDIA_LIBRARY: readonly CelebrationMediaAsset[] = [
  // ── BODAS ────────────────────────────────────────────────────────────────────
  slotAsset(
    'wed-cover-editorial',
    'editorial/demo-wedding-cover',
    'wedding',
    'expectation',
    'portrait',
    '3:4',
    '1200x1600',
    [0.5, 0.26],
    ['hero', 'universos', 'plans', 'footer', 'play', 'demo_social'],
    'Pareja en retrato editorial luminoso para portada de boda',
    'Retrato principal de los novios con iluminación natural cálida y espacio superior limpio.',
  ),
  slotAsset(
    'wed-moment-1',
    'editorial/wedding-moment-1',
    'wedding',
    'emotion',
    'landscape',
    '4:3',
    '1400x1050',
    [0.52, 0.26],
    ['hero', 'universos', 'memories', 'plans', 'social', 'play', 'demo_social'],
    'Novios saliendo entre pétalos y aplausos de sus invitados',
    'Salida entre pétalos o aplausos con invitados en primer y segundo plano.',
  ),
  slotAsset(
    'wed-moment-2',
    'editorial/wedding-moment-2',
    'wedding',
    'dance',
    'landscape',
    '4:3',
    '1400x1050',
    [0.5, 0.34],
    ['hero', 'memories', 'live', 'plans', 'play', 'social', 'demo_social'],
    'Primer baile y brindis rodeados de luces cálidas y abrazos',
    'Primer baile o brindis nocturno bajo luces cálidas de salón.',
  ),
  slotAsset(
    'shared-hero-celebration',
    'editorial/hero-celebration',
    'wedding',
    'live_projection',
    'landscape',
    '16:9',
    '1920x1080',
    [0.5, 0.35],
    ['hero', 'universos', 'live', 'play', 'plans', 'social', 'demo_social'],
    'Celebración nocturna con brindis e invitados iluminados',
    'Escena panorámica de celebración nocturna ideal para pantalla grande y portada.',
  ),

  // ── XV AÑOS ──────────────────────────────────────────────────────────────────
  slotAsset(
    'xv-cover-editorial',
    'editorial/demo-xv-cover',
    'quinceanera',
    'expectation',
    'portrait',
    '3:4',
    '1200x1600',
    [0.5, 0.18],
    ['hero', 'plans', 'social', 'demo_social'],
    'Retrato editorial de quinceañera previo al ingreso al salón',
    'Retrato vertical elegante de la quinceañera con vestido protagonista.',
  ),
  slotAsset(
    'xv-glam-portrait',
    'demo/xv-glam-portrait',
    'quinceanera',
    'arrival',
    'portrait',
    '3:4',
    '1200x1600',
    [0.5, 0.2],
    ['hero', 'universos', 'footer', 'social', 'demo_social'],
    'Quinceañera iluminada antes de su gran entrada',
    'Plano medio vertical antes de iniciar la recepción de XV años.',
  ),
  slotAsset(
    'xv-glam-gala',
    'demo/xv-glam-gala',
    'quinceanera',
    'gala',
    'landscape',
    '16:9',
    '1920x1080',
    [0.5, 0.45],
    ['hero', 'universos', 'live', 'plans', 'social', 'demo_social'],
    'Salón de gala iluminado para celebración de XV años',
    'Salón decorado en perspectiva amplia con mesas y ambiente de gala.',
  ),
  slotAsset(
    'xv-glam-closing',
    'demo/xv-glam-closing',
    'quinceanera',
    'family_memory',
    'landscape',
    '4:3',
    '1400x1050',
    [0.5, 0.36],
    ['memories', 'plans', 'social', 'demo_social'],
    'Celebración entre amigas durante una noche de gala de XV años',
    'Grupo de amigas y familia compartiendo abrazos al cierre de la gala.',
  ),

  // ── CUMPLEAÑOS ───────────────────────────────────────────────────────────────
  slotAsset(
    'bday-cover-editorial',
    'editorial/demo-birthday-cover',
    'birthday',
    'expectation',
    'portrait',
    '3:4',
    '1200x1600',
    [0.5, 0.32],
    ['hero', 'universos', 'plans', 'footer', 'social', 'demo_social'],
    'Celebración de cumpleaños con luces cálidas y torta festiva',
    'Retrato vertical de cumpleaños con iluminación festiva y rostro centrado.',
  ),
  slotAsset(
    'bday-moment-table',
    'editorial/birthday-moment-1',
    'birthday',
    'toast',
    'landscape',
    '4:3',
    '1400x1050',
    [0.5, 0.38],
    ['hero', 'universos', 'memories', 'plans', 'social', 'demo_social'],
    'Grupo de amigos brindando y riendo alrededor de la mesa',
    'Amigos brindando y sonriendo alrededor de la mesa de celebración.',
  ),
  slotAsset(
    'bday-moment-dance',
    'editorial/birthday-moment-2',
    'birthday',
    'dance',
    'landscape',
    '4:3',
    '1400x1050',
    [0.5, 0.34],
    ['plans', 'social', 'demo_social'],
    'Celebración y baile espontáneo entre invitados de cumpleaños',
    'Risas, conversación y baile en pista o terraza festiva.',
  ),

  // ── BABY SHOWER ──────────────────────────────────────────────────────────────
  slotAsset(
    'baby-cover-editorial',
    'editorial/baby-shower-cover',
    'baby_shower',
    'family_memory',
    'landscape',
    '4:3',
    '1400x1050',
    [0.66, 0.22],
    ['hero', 'universos', 'memories', 'plans', 'footer', 'social', 'demo_social'],
    'Pareja sonriendo en familia durante un Baby Shower luminoso',
    'Futuros padres y familia compartiendo una tarde luminosa de bienvenida.',
  ),
  slotAsset(
    'baby-moment-1',
    'editorial/baby-shower-moment-1',
    'baby_shower',
    'expectation',
    'landscape',
    '4:3',
    '1400x1050',
    [0.5, 0.5],
    ['universos', 'plans', 'social', 'demo_social'],
    'Mesa de detalles, obsequios y preparación para el Baby Shower',
    'Decoración cálida, mesa dulce o recuerdos preparados para los invitados.',
  ),
  slotAsset(
    'baby-moment-2',
    'editorial/baby-shower-moment-2',
    'baby_shower',
    'emotion',
    'landscape',
    '4:3',
    '1400x1050',
    [0.5, 0.35],
    ['hero', 'plans', 'social', 'demo_social'],
    'Familiares y amigas celebrando con emoción durante el Baby Shower',
    'Juegos, abrazos y momentos participativos entre familiares y amigas.',
  ),

  // ── GRADUACIONES ─────────────────────────────────────────────────────────────
  slotAsset(
    'grad-cover-editorial',
    'editorial/graduation-cover',
    'graduation',
    'emotion',
    'portrait',
    '3:4',
    '1200x1600',
    [0.5, 0.22],
    ['hero', 'universos', 'memories', 'plans', 'footer', 'social', 'demo_social'],
    'Graduada sonriendo con su diploma en celebración familiar',
    'Graduado/a con toga o diploma rodeado de orgullo familiar.',
  ),

  // ── CORPORATIVOS ─────────────────────────────────────────────────────────────
  slotAsset(
    'corp-cover-editorial',
    'editorial/corporate-cover',
    'corporate',
    'gala',
    'landscape',
    '16:9',
    '1920x1080',
    [0.5, 0.34],
    ['hero', 'universos', 'plans', 'footer', 'social', 'demo_social'],
    'Encuentro empresarial con iluminación cálida y escenario elegante',
    'Gala corporativa, aniversario de empresa o ceremonia de reconocimientos.',
  ),
  slotAsset(
    'corp-moment-1',
    'editorial/corporate-moment-1',
    'corporate',
    'toast',
    'landscape',
    '4:3',
    '1400x1050',
    [0.5, 0.34],
    ['hero', 'universos', 'plans', 'social', 'demo_social'],
    'Brindis e integración entre equipos durante evento corporativo',
    'Equipos celebrando logros y compartiendo un brindis empresarial.',
  ),
  slotAsset(
    'corp-moment-2',
    'editorial/corporate-moment-2',
    'corporate',
    'expectation',
    'landscape',
    '4:3',
    '1400x1050',
    [0.5, 0.36],
    ['plans', 'social', 'demo_social'],
    'Montaje y bienvenida institucional para gala corporativa',
    'Recepción preparada para recibir asistentes e invitados corporativos.',
  ),

  // ── FLUJO TRANSVERSAL (INVITADOS / CELULAR / ÁLBUM) ──────────────────────────
  slotAsset(
    'shared-step-2',
    'steps/step-2-personalizamos',
    'corporate',
    'expectation',
    'landscape',
    '4:3',
    '1400x1050',
    [0.5, 0.4],
    ['plans', 'demo_social'],
    'Personalización visual de la invitación y experiencia Aurevia',
    'Detalle editorial de diseño y personalización previa al evento.',
  ),
  slotAsset(
    'shared-step-4',
    'steps/step-4-disfruta',
    'birthday',
    'candid_selfie',
    'landscape',
    '4:3',
    '1400x1050',
    [0.5, 0.34],
    ['hero', 'memories', 'play', 'plans', 'social', 'demo_social'],
    'Invitados sonriendo y tomando una fotografía desde su celular en la mesa',
    'Invitados capturando fotos espontáneas desde su celular durante la fiesta.',
  ),
] as const;

export function getMediaById(id: string): CelebrationMediaAsset | undefined {
  return CELEBRATION_MEDIA_LIBRARY.find((item) => item.id === id);
}

export function getMediaBySection(
  section: MediaSectionId,
  category?: CelebrationCategoryId,
): CelebrationMediaAsset[] {
  return CELEBRATION_MEDIA_LIBRARY.filter(
    (item) =>
      item.targetSections.includes(section) &&
      (!category || item.category === category),
  );
}

/**
 * 15 espacios equilibrados del mosaico Drift Wall del Hero utilizando
 * exclusivamente los recursos editoriales originales de Aurevia.
 */
export function getHeroDriftMedia(): CelebrationMediaAsset[] {
  const heroIds = [
    'wed-cover-editorial',
    'xv-cover-editorial',
    'shared-hero-celebration',
    'wed-moment-2',
    'xv-glam-portrait',
    'baby-cover-editorial',
    'wed-moment-1',
    'bday-cover-editorial',
    'bday-moment-table',
    'shared-step-4',
    'corp-cover-editorial',
    'grad-cover-editorial',
    'xv-glam-gala',
    'corp-moment-1',
    'baby-moment-2',
  ];
  return heroIds
    .map((id) => getMediaById(id))
    .filter((item): item is CelebrationMediaAsset => Boolean(item));
}
