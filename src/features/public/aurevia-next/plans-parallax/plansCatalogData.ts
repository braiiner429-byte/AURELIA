import { RESTRUCTURED_PLANS } from '@/features/commercial/commercialCatalog';
import {
  CELEBRATION_SHOWROOM_CATEGORIES,
  type CelebrationCategoryId,
} from '@/features/demo/experiencesCatalog';
import type { PortalPlanCode } from '../useCommercialExperienceJourney';
import { getMediaById } from '../media/celebrationMediaLibrary';

export interface NarrativePlanSpec {
  code: PortalPlanCode;
  indexLabel: string;
  navLabel: string;
  needHeadline: string;
  shortDescription: string;
  priceCop: number;
  billingNote: string;
  scannableBenefits: readonly string[];
  detailSpecs: readonly string[];
  exploreCtaLabel: string;
  contractCtaLabel: string;
  overlayTag: string;
  overlayTitle: string;
  overlayNote: string;
}

export const NARRATIVE_PLANS: readonly NarrativePlanSpec[] = [
  {
    code: 'essential',
    indexLabel: '01',
    navLabel: 'Invita',
    needHeadline: 'Tu celebración comienza mucho antes del gran día.',
    shortDescription:
      'Invita con elegancia, comparte horarios y mapas exactos y organiza quién te acompañará sin listas interminables.',
    priceCop: RESTRUCTURED_PLANS.essential.priceCop,
    billingNote: 'Pago único por celebración',
    scannableBenefits: [
      'Invitación digital personalizada con apertura de sobre y música.',
      'Confirmación de asistencia sencilla desde cualquier celular.',
      'Ubicación exacta en Google Maps y Waze, cronograma y vestuario.',
      'Portal privado para consultar cada respuesta confirmada.',
    ],
    detailSpecs: [
      `Hasta ${RESTRUCTURED_PLANS.essential.maxGuests} invitados configurables.`,
      `Vigencia de invitación de ${RESTRUCTURED_PLANS.essential.invitationValidityDays} días.`,
      `Entrega en ${RESTRUCTURED_PLANS.essential.deliveryHours} con ${RESTRUCTURED_PLANS.essential.adjustmentRounds} rondas de ajustes.`,
    ],
    exploreCtaLabel: 'Explorar Invita',
    contractCtaLabel: 'Contratar Invita',
    overlayTag: 'Invitación y confirmación',
    overlayTitle: 'Apertura animada y respuesta al instante',
    overlayNote: 'Asistencia confirmada · Portal privado activo',
  },
  {
    code: 'memories',
    indexLabel: '02',
    navLabel: 'Recuerda',
    needHeadline: 'Hay momentos que merecen quedarse para siempre.',
    shortDescription:
      'Reúne en Aurevia Social las fotografías y dedicatorias que tus invitados capturan escaneando los códigos QR en las mesas, con entrega de fotos después de la celebración.',
    priceCop: RESTRUCTURED_PLANS.memories.priceCop,
    billingNote: 'Pago único por celebración',
    scannableBenefits: [
      'Todo lo incluido en el plan Invita.',
      'Aurevia Social con códigos QR en las mesas, cámara y 3 marcos propios.',
      'Entrega de las fotografías recopiladas después de la celebración.',
      'Libro digital de dedicatorias y galería privada (sin Play ni Live).',
    ],
    detailSpecs: [
      `Hasta ${RESTRUCTURED_PLANS.memories.maxGuests} invitados conectados.`,
      `${RESTRUCTURED_PLANS.memories.framesIncluded} marcos personalizados y ${RESTRUCTURED_PLANS.memories.storageGb} GB privados.`,
      `Álbum descargable durante ${RESTRUCTURED_PLANS.memories.galleryDaysAfterEvent} días después del evento.`,
    ],
    exploreCtaLabel: 'Explorar Recuerda',
    contractCtaLabel: 'Contratar Recuerda',
    overlayTag: 'Aurevia Social · QR en mesas',
    overlayTitle: 'Cada invitado comparte su propia mirada',
    overlayNote: '3 marcos personalizados · Entrega de fotos postevento',
  },
  {
    code: 'experience',
    indexLabel: '03',
    navLabel: 'Celebra',
    needHeadline: 'Que tus invitados no sean espectadores, sino protagonistas.',
    shortDescription:
      'Todo lo de Recuerda, más Aurevia Play con juegos interactivos y Aurevia Live para proyectar fotografías, dedicatorias y resultados en la pantalla gigante en tiempo real.',
    priceCop: RESTRUCTURED_PLANS.experience.priceCop,
    billingNote: 'Precio oficial por confirmar',
    scannableBenefits: [
      'Todo lo de Recuerda: Aurevia Social, QR en mesas y entrega de fotos.',
      'Aurevia Play: 4 juegos interactivos desde el celular sin instalar apps.',
      'Aurevia Live: proyección en tiempo real en la pantalla del salón.',
      '5 marcos personalizados y mayor capacidad para tus recuerdos.',
    ],
    detailSpecs: [
      `Hasta ${RESTRUCTURED_PLANS.experience.maxGuests} invitados participando.`,
      `${RESTRUCTURED_PLANS.experience.framesIncluded} marcos y ${RESTRUCTURED_PLANS.experience.storageGb} GB de almacenamiento.`,
      `Álbum disponible durante ${RESTRUCTURED_PLANS.experience.galleryDaysAfterEvent} días tras la fiesta.`,
    ],
    exploreCtaLabel: 'Explorar Celebra',
    contractCtaLabel: 'Cotizar Celebra',
    overlayTag: 'Social · Play · Live',
    overlayTitle: 'Participación y pantalla gigante en tiempo real',
    overlayNote: '1° Camila R. · 2° Mateo G. · 3° Sofía V.',
  },
  {
    code: 'signature',
    indexLabel: '04',
    navLabel: 'Impresiona',
    needHeadline: 'La experiencia total que se convierte en película.',
    shortDescription:
      'Todo lo incluido en Celebra —Social, Play y Live— más Aurevia Film: la elaboración y entrega posterior al evento de un video personalizado con las fotografías y momentos especiales, listo para guardar y compartir.',
    priceCop: RESTRUCTURED_PLANS.signature.priceCop,
    billingNote: 'Precio oficial por confirmar',
    scannableBenefits: [
      'Aurevia Film: video recordatorio personalizado entregado después del evento.',
      'Todo lo incluido en Celebra: Aurevia Social, Aurevia Play y Aurevia Live.',
      'Entrega completa de fotografías recopiladas y video listo para compartir.',
      '8 marcos personalizados, 8 GB privados y hasta 300 invitados.',
    ],
    detailSpecs: [
      'Aurevia Film es producido y entregado posteriormente al evento (no inmediato durante la fiesta).',
      `Hasta ${RESTRUCTURED_PLANS.signature.maxGuests} invitados, ${RESTRUCTURED_PLANS.signature.framesIncluded} marcos y ${RESTRUCTURED_PLANS.signature.storageGb} GB privados.`,
      `Archivo fotográfico descargable durante ${RESTRUCTURED_PLANS.signature.galleryDaysAfterEvent} días tras la celebración.`,
    ],
    exploreCtaLabel: 'Explorar Impresiona',
    contractCtaLabel: 'Cotizar Impresiona',
    overlayTag: 'Exclusivo · Aurevia Film',
    overlayTitle: 'Tu celebración editada en un video recordatorio',
    overlayNote: 'Entrega posterior al evento · Listo para guardar y compartir',
  },
] as const;

export interface PlanComparisonRow {
  label: string;
  invita: string;
  recuerda: string;
  celebra: string;
  impresiona: string;
}

export const PLAN_COMPARISON_ROWS: readonly PlanComparisonRow[] = [
  {
    label: 'Invitación digital y confirmación',
    invita: 'Incluida',
    recuerda: 'Incluida',
    celebra: 'Incluida',
    impresiona: 'Incluida',
  },
  {
    label: 'Aurevia Social (QR en mesas, fotos y entrega postevento)',
    invita: '—',
    recuerda: '3 marcos · 2 GB',
    celebra: '5 marcos · 4 GB',
    impresiona: '8 marcos · 8 GB',
  },
  {
    label: 'Aurevia Play (4 juegos interactivos)',
    invita: '—',
    recuerda: '—',
    celebra: 'Incluido',
    impresiona: 'Incluido',
  },
  {
    label: 'Aurevia Live (proyección en tiempo real en salón)',
    invita: '—',
    recuerda: '—',
    celebra: 'Incluido',
    impresiona: 'Incluido',
  },
  {
    label: 'Aurevia Film (video recordatorio personalizado postevento)',
    invita: '—',
    recuerda: '—',
    celebra: '—',
    impresiona: 'Exclusivo',
  },
  {
    label: 'Invitados y archivo postevento',
    invita: 'Hasta 100 · 90 días',
    recuerda: 'Hasta 150 · 30 días álbum',
    celebra: 'Hasta 200 · 60 días álbum',
    impresiona: 'Hasta 300 · 90 días álbum',
  },
] as const;

export function getCategoryVisualForPlan(
  category: CelebrationCategoryId,
  planCode: PortalPlanCode,
): { src: string; pos: string; secondarySrc: string; label: string } {
  const cat =
    CELEBRATION_SHOWROOM_CATEGORIES.find((c) => c.id === category) ??
    CELEBRATION_SHOWROOM_CATEGORIES[0];

  if (planCode === 'essential') {
    return {
      src: cat.coverUrl,
      pos: cat.objectPosition ?? '50% 28%',
      secondarySrc: getMediaById('shared-step-2')?.src ?? '/images/steps/step-2-personalizamos.jpg',
      label: cat.label,
    };
  }

  if (planCode === 'memories') {
    const byCategory: Partial<Record<CelebrationCategoryId, { src: string; pos: string }>> = {
      wedding: {
        src: getMediaById('wed-moment-1')?.src ?? '/images/editorial/wedding-moment-1.jpg',
        pos: '50% 30%',
      },
      quinceanera: {
        src: getMediaById('xv-glam-gala')?.src ?? '/images/demo/xv-glam-gala.jpg',
        pos: '50% 34%',
      },
      birthday: {
        src: getMediaById('bday-moment-table')?.src ?? '/images/editorial/birthday-moment-1.jpg',
        pos: '50% 30%',
      },
      baby_shower: {
        src: getMediaById('baby-moment-1')?.src ?? '/images/editorial/baby-shower-moment-1.jpg',
        pos: '50% 30%',
      },
      graduation: {
        src: getMediaById('grad-cover-editorial')?.src ?? '/images/editorial/graduation-cover.jpg',
        pos: '50% 24%',
      },
      corporate: {
        src: getMediaById('corp-moment-1')?.src ?? '/images/editorial/corporate-moment-1.jpg',
        pos: '50% 30%',
      },
    };
    const match = byCategory[category];
    return {
      src: match?.src ?? '/images/steps/step-4-disfruta.jpg',
      pos: match?.pos ?? '50% 32%',
      secondarySrc: getMediaById('shared-step-4')?.src ?? '/images/steps/step-4-disfruta.jpg',
      label: cat.label,
    };
  }

  const celebByCategory: Partial<Record<CelebrationCategoryId, { src: string; pos: string }>> = {
    wedding: {
      src: getMediaById('shared-hero-celebration')?.src ?? '/images/editorial/hero-celebration.jpg',
      pos: '50% 35%',
    },
    quinceanera: {
      src: getMediaById('xv-glam-closing')?.src ?? '/images/demo/xv-glam-closing.jpg',
      pos: '50% 34%',
    },
    birthday: {
      src: getMediaById('bday-moment-dance')?.src ?? '/images/editorial/birthday-moment-2.jpg',
      pos: '50% 32%',
    },
    baby_shower: {
      src: getMediaById('baby-moment-2')?.src ?? '/images/editorial/baby-shower-moment-2.jpg',
      pos: '50% 32%',
    },
    graduation: {
      src: getMediaById('shared-hero-celebration')?.src ?? '/images/editorial/hero-celebration.jpg',
      pos: '50% 35%',
    },
    corporate: {
      src: getMediaById('corp-moment-2')?.src ?? '/images/editorial/corporate-moment-2.jpg',
      pos: '50% 32%',
    },
  };
  const celebMatch = celebByCategory[category];
  return {
    src: celebMatch?.src ?? '/images/editorial/hero-celebration.jpg',
    pos: celebMatch?.pos ?? '50% 35%',
    secondarySrc: '/images/editorial/wedding-moment-2.jpg',
    label: cat.label,
  };
}

export interface CategoryPlanExample {
  monogram: string;
  eventTitle: string;
  eventMeta: string;
  rsvpGuestNote: string;
  socialCaption: string;
  socialGuest: string;
  socialCountLabel: string;
  playPrompt: string;
  playOptionA: string;
  playOptionB: string;
}

const CATEGORY_EXAMPLES: Record<CelebrationCategoryId, CategoryPlanExample> = {
  wedding: {
    monogram: 'V & A',
    eventTitle: 'Valeria & Alejandro',
    eventMeta: 'Sábado 18:00 · Hacienda Santa Elena',
    rsvpGuestNote: 'Camila & Andrés · 2 personas confirmadas',
    socialCaption: '«El primer brindis frente a todos los que amamos.»',
    socialGuest: 'Mesa 04 · Familia Restrepo',
    socialCountLabel: '148 recuerdos privados',
    playPrompt: '¿Dónde comenzó la historia de Valeria y Alejandro?',
    playOptionA: 'En un café de Cartagena',
    playOptionB: 'En un concierto en Bogotá',
  },
  quinceanera: {
    monogram: 'I · R',
    eventTitle: 'XV de Isabella',
    eventMeta: 'Viernes 19:30 · Salón Imperial',
    rsvpGuestNote: 'Sofía Martínez · Confirmada con acompañante',
    socialCaption: '«Brillando en el vals junto a tus amigas de siempre.»',
    socialGuest: 'Mesa 02 · Corte de Honor',
    socialCountLabel: '192 recuerdos privados',
    playPrompt: '¿Cuál fue el viaje soñado que eligió Isabella?',
    playOptionA: 'París en primavera',
    playOptionB: 'Playa al atardecer',
  },
  birthday: {
    monogram: 'G · N',
    eventTitle: 'Cumpleaños Golden Night',
    eventMeta: 'Sábado 20:00 · Terraza Mirador',
    rsvpGuestNote: 'Mateo & Laura · 2 personas confirmadas',
    socialCaption: '«¡Otra vuelta al sol celebrando con los de siempre!»',
    socialGuest: 'Mesa Lounge 3 · Amigos',
    socialCountLabel: '115 recuerdos privados',
    playPrompt: '¿Cuál es el plan favorito de cumpleaños del homenajeado?',
    playOptionA: 'Música en vivo y terraza',
    playOptionB: 'Cena íntima con amigos',
  },
  baby_shower: {
    monogram: 'E · M',
    eventTitle: 'Dulce Espera de Emma',
    eventMeta: 'Domingo 15:00 · Jardín Botánico',
    rsvpGuestNote: 'Tía Carolina · 3 familiares confirmados',
    socialCaption: '«Cada mensaje guardado para cuando Emma crezca.»',
    socialGuest: 'Mesa Jardín · Familia Vega',
    socialCountLabel: '86 recuerdos privados',
    playPrompt: '¿A qué hora creen los invitados que nacerá Emma?',
    playOptionA: 'Al amanecer',
    playOptionB: 'Al caer la tarde',
  },
  graduation: {
    monogram: 'V · G',
    eventTitle: 'Graduación Valentina',
    eventMeta: 'Sábado 17:00 · Club Campestre',
    rsvpGuestNote: 'Papás & Hermano · 4 personas confirmadas',
    socialCaption: '«Cinco años de esfuerzo celebrados en un solo abrazo.»',
    socialGuest: 'Mesa Honor · Promoción',
    socialCountLabel: '134 recuerdos privados',
    playPrompt: '¿Cuál fue la materia más recordada de toda la carrera?',
    playOptionA: 'Proyecto final de grado',
    playOptionB: 'Seminario internacional',
  },
  corporate: {
    monogram: 'A · S',
    eventTitle: 'Gala Anual · Aura Summit',
    eventMeta: 'Jueves 19:00 · Centro de Convenciones',
    rsvpGuestNote: 'Dirección Comercial · Asistencia confirmada',
    socialCaption: '«Un año de logros compartidos por todo el equipo.»',
    socialGuest: 'Equipo Talento · Mesa 6',
    socialCountLabel: '210 recuerdos corporativos',
    playPrompt: '¿Cuál fue el hito más votado del equipo este año?',
    playOptionA: 'Lanzamiento nacional',
    playOptionB: 'Premio a la innovación',
  },
};

export function getCategoryPlanExample(category: CelebrationCategoryId): CategoryPlanExample {
  return CATEGORY_EXAMPLES[category] ?? CATEGORY_EXAMPLES.wedding;
}
