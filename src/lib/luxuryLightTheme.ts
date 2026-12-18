/**
 * Luxury Light Editorial — Fuente central de tokens cromáticos, identidades
 * luminosas por categoría y portadas diferenciadas (6 categorías × 3 planes).
 */
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import type { DemoSlug } from '@/features/demo/demoEventsData';

export type CommercialPlanKey = 'essential' | 'memories' | 'experience' | 'signature';

export const LUXURY_LIGHT_PALETTE = {
  pearl: '#FFFDFA',
  ivory: '#FAF7F2',
  champagne: '#EDE2D2',
  sand: '#D9C8B3',
  gold: '#B99A65',
  hazelnut: '#68574A',
  hazelnutDeep: '#4B3D33',
  hazelnutSoft: '#8A7666',
} as const;

export interface CategoryLightIdentity {
  category: CelebrationCategoryId;
  demoSlug: DemoSlug;
  identityName: string;
  /** Blanco perla o marfil de fondo principal */
  bg: string;
  /** Superficie secundaria cálida */
  surface: string;
  /** Tono acento suave propio de la categoría (rosa antiguo, lavanda, azul empolvado, etc.) */
  softAccent: string;
  /** Dorado satinado o champagne */
  gold: string;
  /** Texto principal con alto contraste */
  ink: string;
  /** Texto secundario */
  mutedInk: string;
  /** Borde delicado */
  border: string;
}

export const CATEGORY_LIGHT_IDENTITIES: Record<CelebrationCategoryId, CategoryLightIdentity> = {
  wedding: {
    category: 'wedding',
    demoSlug: 'boda-valeria-alejandro',
    identityName: 'Champagne & Rosa Antiguo',
    bg: '#FAF7F2',
    surface: '#FFFDFA',
    softAccent: '#E4CCC8',
    gold: '#B99A65',
    ink: '#5A4A3E',
    mutedInk: '#7E6B5D',
    border: '#E5D6C3',
  },
  quinceanera: {
    category: 'quinceanera',
    demoSlug: 'xv-isabella',
    identityName: 'Perla & Lavanda Champagne',
    bg: '#FBF9FC',
    surface: '#FFFDFA',
    softAccent: '#E7DCEA',
    gold: '#C2A269',
    ink: '#574954',
    mutedInk: '#7B6B76',
    border: '#E6DCE3',
  },
  birthday: {
    category: 'birthday',
    demoSlug: 'cumpleanos-golden-night',
    identityName: 'Vainilla & Dorado Cálido',
    bg: '#FBF7EE',
    surface: '#FFFDFA',
    softAccent: '#EDE2D2',
    gold: '#C49A55',
    ink: '#5B4A3C',
    mutedInk: '#7E6A58',
    border: '#E7D8C2',
  },
  baby_shower: {
    category: 'baby_shower',
    demoSlug: 'baby-shower-emma',
    identityName: 'Crema & Rosa Empolvado',
    bg: '#FBF7F1',
    surface: '#FFFDFA',
    softAccent: '#EAD3CF',
    gold: '#B99A65',
    ink: '#5E4E42',
    mutedInk: '#837062',
    border: '#E6D6C5',
  },
  graduation: {
    category: 'graduation',
    demoSlug: 'graduacion-valentina',
    identityName: 'Perla & Azul Empolvado',
    bg: '#F8FAFC',
    surface: '#FFFDFA',
    softAccent: '#DCE4EE',
    gold: '#B99A65',
    ink: '#4D4740',
    mutedInk: '#70685E',
    border: '#DFD9CE',
  },
  corporate: {
    category: 'corporate',
    demoSlug: 'aurevia-business-summit-2027',
    identityName: 'Blanco Cálido & Gris Perla',
    bg: '#FAF8F5',
    surface: '#FFFDFA',
    softAccent: '#E6E4DF',
    gold: '#B99A65',
    ink: '#524942',
    mutedInk: '#756A60',
    border: '#E2DDD5',
  },
};

export const DEMO_SLUG_LIGHT_IDENTITIES: Record<DemoSlug, CategoryLightIdentity> = {
  'boda-valeria-alejandro': CATEGORY_LIGHT_IDENTITIES.wedding,
  'marble-signature': CATEGORY_LIGHT_IDENTITIES.wedding,
  'xv-isabella': CATEGORY_LIGHT_IDENTITIES.quinceanera,
  'cumpleanos-golden-night': CATEGORY_LIGHT_IDENTITIES.birthday,
  'baby-shower-emma': CATEGORY_LIGHT_IDENTITIES.baby_shower,
  'graduacion-valentina': CATEGORY_LIGHT_IDENTITIES.graduation,
  'aurevia-business-summit-2027': CATEGORY_LIGHT_IDENTITIES.corporate,
};

export interface ExperienceCoverAsset {
  src: string;
  alt: string;
  caption: string;
}

/**
 * 18 portadas diferenciadas (6 categorías × 3 planes).
 * Ninguna fotografía se repite entre Invita, Recuerda y Celebra ni entre categorías.
 */
export const EXPERIENCE_PLAN_COVERS: Record<
  CelebrationCategoryId,
  Record<CommercialPlanKey, ExperienceCoverAsset>
> = {
  wedding: {
    essential: {
      src: '/images/editorial/demo-wedding-cover.jpg',
      alt: 'Retrato editorial romántico de Valeria y Alejandro bajo arco de piedra',
      caption: 'Invita · Retrato protagonista de los novios y su historia',
    },
    memories: {
      src: '/images/editorial/wedding-moment-1.jpg',
      alt: 'Novios caminando entre invitados y pétalos blancos en ceremonia al aire libre',
      caption: 'Recuerda · Aurevia Social con QR en mesas y entrega de fotografías',
    },
    experience: {
      src: '/images/editorial/wedding-moment-2.jpg',
      alt: 'Primer baile de los novios bajo luces cálidas con invitados celebrando',
      caption: 'Celebra · Social, juegos interactivos Play y proyección Live en tiempo real',
    },
    signature: {
      src: '/images/editorial/hero-celebration.jpg',
      alt: 'Celebración de boda cinematográfica con brindis, luces y video recordatorio Aurevia Film',
      caption: 'Impresiona · Experiencia total más video personalizado Aurevia Film postevento',
    },
  },
  quinceanera: {
    essential: {
      src: '/images/demo/xv-glam-portrait.jpg',
      alt: 'Retrato editorial de quinceañera con vestido de gala',
      caption: 'Invita · Portada exclusiva de gala para la quinceañera',
    },
    memories: {
      src: '/images/editorial/demo-xv-cover.jpg',
      alt: 'Isabella en el salón imperial junto a sus invitados de gala',
      caption: 'Recuerda · Recuerdos familiares, historias y dedicatorias en Aurevia Social',
    },
    experience: {
      src: '/images/demo/xv-glam-gala.jpg',
      alt: 'Celebración de XV años en salón iluminado con corte de honor y amigos',
      caption: 'Celebra · Gala completa con Social, juegos Play y pantalla Live',
    },
    signature: {
      src: '/images/demo/xv-glam-closing.jpg',
      alt: 'Cierre cinematográfico de XV años para video recordatorio Aurevia Film',
      caption: 'Impresiona · Gala interactiva completa más video recordatorio Aurevia Film',
    },
  },
  birthday: {
    essential: {
      src: '/images/editorial/birthday-moment-2.jpg',
      alt: 'Torta artesanal con lámina de oro y velas luminosas en mesa champagne',
      caption: 'Invita · Detalle editorial dorado para anunciar tu cumpleaños',
    },
    memories: {
      src: '/images/editorial/birthday-moment-1.jpg',
      alt: 'Amigos sonriendo y brindando alrededor de la mesa en cumpleaños',
      caption: 'Recuerda · Brindis espontáneos y recuerdos fotográficos con QR en mesas',
    },
    experience: {
      src: '/images/editorial/demo-birthday-cover.jpg',
      alt: 'Celebración con torta de cumpleaños, velas doradas y amigos aplaudiendo',
      caption: 'Celebra · Social, juegos interactivos y proyección Live en tiempo real',
    },
    signature: {
      src: '/images/editorial/hero-celebration.jpg',
      alt: 'Velada dorada de cumpleaños con luces y video recordatorio Aurevia Film',
      caption: 'Impresiona · Experiencia completa más video personalizado Aurevia Film',
    },
  },
  baby_shower: {
    essential: {
      src: '/images/editorial/baby-shower-cover.jpg',
      alt: 'Futuros padres esperando a Baby Emma con zapatitos tejidos y osito',
      caption: 'Invita · Ternura y espera de Baby Emma en tonos crema y arena',
    },
    memories: {
      src: '/images/editorial/baby-shower-moment-1.jpg',
      alt: 'Zapatitos tejidos, manta suave y recuerdos delicados para bebé',
      caption: 'Recuerda · Álbum íntimo de detalles, dedicatorias y fotos en Aurevia Social',
    },
    experience: {
      src: '/images/editorial/baby-shower-moment-2.jpg',
      alt: 'Familia y amigos celebrando con alegría en el brunch de Baby Shower',
      caption: 'Celebra · Participación familiar, juegos Play y proyección Live',
    },
    signature: {
      src: '/images/steps/step-5-conserva.jpg',
      alt: 'Recuerdos emotivos de Baby Shower convertidos en video personalizado Aurevia Film',
      caption: 'Impresiona · Celebración completa más video recordatorio Aurevia Film',
    },
  },
  graduation: {
    essential: {
      src: '/images/editorial/graduation-cover.jpg',
      alt: 'Retrato oficial de graduada con toga y diploma universitario',
      caption: 'Invita · Retrato ceremonial del logro académico y recepción',
    },
    memories: {
      src: '/images/steps/step-5-conserva.jpg',
      alt: 'Familia compartiendo con emoción los recuerdos y fotografías del grado',
      caption: 'Recuerda · Abrazos familiares y memorias fotográficas con QR en mesas',
    },
    experience: {
      src: '/images/steps/step-4-disfruta.jpg',
      alt: 'Mesa de celebración con amigos brindando y capturando momentos en vivo',
      caption: 'Celebra · Social, retos fotográficos Play y proyección Live en salón',
    },
    signature: {
      src: '/images/editorial/hero-celebration.jpg',
      alt: 'Brindis de graduación convertido en video recordatorio Aurevia Film',
      caption: 'Impresiona · Gala interactiva más video recordatorio Aurevia Film postevento',
    },
  },
  corporate: {
    essential: {
      src: '/images/editorial/corporate-moment-2.jpg',
      alt: 'Presentación ejecutiva elegante en escenario corporativo luminoso',
      caption: 'Invita · Presentación institucional y agenda del encuentro',
    },
    memories: {
      src: '/images/editorial/corporate-moment-1.jpg',
      alt: 'Equipos y directivos compartiendo en cóctel de networking',
      caption: 'Recuerda · Encuentros, networking y memoria visual con QR en mesas',
    },
    experience: {
      src: '/images/editorial/corporate-cover.jpg',
      alt: 'Entrega de trofeo y reconocimiento en gala empresarial',
      caption: 'Celebra · Social, dinámicas interactivas Play y pantalla Live en tiempo real',
    },
    signature: {
      src: '/images/editorial/hero-celebration.jpg',
      alt: 'Resumen audiovisual corporativo Aurevia Film del encuentro empresarial',
      caption: 'Impresiona · Experiencia corporativa total más video resumen Aurevia Film',
    },
  },
};
