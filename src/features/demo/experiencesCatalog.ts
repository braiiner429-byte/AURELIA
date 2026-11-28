import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import { getShowcaseByPreset, type NewCategoryStyleId } from '@/features/templates/data/newCategoryTemplates';
import { UNIVERSAL_STYLE_PRESETS } from '@/lib/stylePresets';
import type { DemoSlug } from './demoEventsData';

export type ExperienceCategoryFilterId =
  | 'all'
  | 'wedding'
  | 'quinceanera'
  | 'birthday'
  | 'baby_shower'
  | 'graduation'
  | 'corporate';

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

/**
 * Catálogo centralizado de las nuevas categorías en /experiencias.
 * Cada entrada reutiliza el preset y la configuración real de Aurevia Studio
 * (src/lib/stylePresets.ts + src/features/templates/data/newCategoryTemplates.ts).
 */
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
    eventMetaLabel: 'Baby Shower de Emma · Plan Recuerda',
    modulesPreview: [
      'Apertura Delicada',
      'Música Suave',
      'Dulce Espera & Padres',
      'Confirmación Familiar',
      'Photo Live',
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
    eventMetaLabel: 'Graduación de Valentina · Plan Celebra',
    modulesPreview: [
      'Apertura de Gala',
      'Logro Académico',
      'Mesas & Pase QR',
      'Photo Live',
      'Juegos en Vivo',
      'Cabina DJ',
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
    recommendedPackageCode: 'signature',
    eventMetaLabel: 'Aurevia Business Summit · Plan Impresiona',
    modulesPreview: [
      'Apertura Ejecutiva',
      'Speakers & Agenda',
      'Aliados & Marcas',
      'Acreditación QR',
      'Photo Live',
      'Pantalla Gigante',
    ],
    whatsappMessage:
      'Hola AUREVIA, estuve viendo la experiencia Corporativa "Executive Black" y quiero una invitación como esta para nuestro evento empresarial.',
  }),
] as const;

export function getDemoCategoryWhatsAppUrl(slug: DemoSlug, categoryLabel: string, headline: string): string {
  const newEntry = NEW_CATEGORY_EXPERIENCES.find((item) => item.demoSlug === slug);
  if (newEntry) {
    return buildAureviaWhatsAppUrl(newEntry.whatsappMessage);
  }
  return buildAureviaWhatsAppUrl(
    `Hola AUREVIA, probé la experiencia "${headline}" (${categoryLabel}) y quiero una invitación como esta para mi evento.`,
  );
}
