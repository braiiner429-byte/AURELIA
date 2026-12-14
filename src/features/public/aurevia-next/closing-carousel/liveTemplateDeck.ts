import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { appendReturnTo } from '@/lib/demoReturnNavigation';

export interface TemplatePhotoVariant {
  src: string;
  pos: string;
  alt: string;
}

export interface LiveTemplateCardItem {
  id: string;
  templateId: string;
  category: CelebrationCategoryId;
  categoryLabel: string;
  templateName: string;
  subtitle: string;
  images: readonly TemplatePhotoVariant[];
  href: string;
  badge?: string;
}

const CLOSING_RETURN = '/#cierre';

/**
 * Catálogo curado de 12 plantillas reales de Aurevia (2 por cada una de las 6 categorías),
 * utilizando exclusivamente fotografías locales verificadas del proyecto y rutas reales.
 */
export const LIVE_TEMPLATE_POOL: readonly LiveTemplateCardItem[] = [
  // ── BODAS (2 plantillas reales) ─────────────────────────────────────────────
  {
    id: 'tpl-marble-signature',
    templateId: 'marble_signature',
    category: 'wedding',
    categoryLabel: 'Bodas',
    templateName: 'Marble Signature',
    subtitle: 'Mármol champagne · Sobre Signature',
    badge: 'Nueva colección',
    href: appendReturnTo('/demo/marble-signature', CLOSING_RETURN),
    images: [
      {
        src: '/images/editorial/demo-wedding-cover.jpg',
        pos: '50% 24%',
        alt: 'Plantilla Marble Signature para bodas — portada editorial',
      },
      {
        src: '/images/editorial/wedding-moment-1.jpg',
        pos: '50% 28%',
        alt: 'Plantilla Marble Signature para bodas — ceremonia al aire libre',
      },
      {
        src: '/images/editorial/wedding-moment-2.jpg',
        pos: '50% 30%',
        alt: 'Plantilla Marble Signature para bodas — primer baile',
      },
    ],
  },
  {
    id: 'tpl-romantic-ivory',
    templateId: 'romantic_ivory',
    category: 'wedding',
    categoryLabel: 'Bodas',
    templateName: 'Romantic Ivory',
    subtitle: 'Marfil clásico · Historia y confirmación',
    badge: 'Insignia',
    href: appendReturnTo('/boda', CLOSING_RETURN),
    images: [
      {
        src: '/images/editorial/wedding-moment-1.jpg',
        pos: '50% 26%',
        alt: 'Plantilla Romantic Ivory para bodas — entrada de novios',
      },
      {
        src: '/images/editorial/wedding-moment-2.jpg',
        pos: '50% 32%',
        alt: 'Plantilla Romantic Ivory para bodas — recepción bajo luces',
      },
      {
        src: '/images/editorial/hero-celebration.jpg',
        pos: '50% 34%',
        alt: 'Plantilla Romantic Ivory para bodas — brindis de celebración',
      },
    ],
  },

  // ── XV AÑOS (2 plantillas reales) ───────────────────────────────────────────
  {
    id: 'tpl-xv-glam',
    templateId: 'xv_glam',
    category: 'quinceanera',
    categoryLabel: 'XV años',
    templateName: 'Aurevia XV Glam',
    subtitle: 'Gala dorada · Noche inolvidable',
    badge: 'Demo interactiva',
    href: appendReturnTo('/xv', CLOSING_RETURN),
    images: [
      {
        src: '/images/demo/xv-glam-portrait.jpg',
        pos: '50% 20%',
        alt: 'Plantilla Aurevia XV Glam — retrato editorial de quinceañera',
      },
      {
        src: '/images/demo/xv-glam-gala.jpg',
        pos: '50% 36%',
        alt: 'Plantilla Aurevia XV Glam — salón imperial de gala',
      },
      {
        src: '/images/demo/xv-glam-closing.jpg',
        pos: '50% 30%',
        alt: 'Plantilla Aurevia XV Glam — cierre de celebración',
      },
    ],
  },
  {
    id: 'tpl-royal-emerald-xv',
    templateId: 'royal_emerald',
    category: 'quinceanera',
    categoryLabel: 'XV años',
    templateName: 'Royal Emerald',
    subtitle: 'Esmeralda y oro · Elegancia editorial',
    href: '/experiencias?cat=quinceanera&style=royal_emerald',
    images: [
      {
        src: '/images/editorial/demo-xv-cover.jpg',
        pos: '50% 24%',
        alt: 'Plantilla Royal Emerald para XV años — recepción imperial',
      },
      {
        src: '/images/demo/xv-glam-gala.jpg',
        pos: '50% 40%',
        alt: 'Plantilla Royal Emerald para XV años — fiesta y brindis',
      },
    ],
  },

  // ── CUMPLEAÑOS (2 plantillas reales) ────────────────────────────────────────
  {
    id: 'tpl-golden-night',
    templateId: 'golden_night',
    category: 'birthday',
    categoryLabel: 'Cumpleaños',
    templateName: 'Golden Night',
    subtitle: 'Velada dorada · Brindis y juegos',
    badge: 'Demo interactiva',
    href: appendReturnTo('/cumpleanos', CLOSING_RETURN),
    images: [
      {
        src: '/images/editorial/demo-birthday-cover.jpg',
        pos: '50% 32%',
        alt: 'Plantilla Golden Night para cumpleaños — celebración con velas',
      },
      {
        src: '/images/editorial/birthday-moment-1.jpg',
        pos: '50% 34%',
        alt: 'Plantilla Golden Night para cumpleaños — brindis con amigos',
      },
      {
        src: '/images/editorial/birthday-moment-2.jpg',
        pos: '50% 34%',
        alt: 'Plantilla Golden Night para cumpleaños — mesa champagne',
      },
    ],
  },
  {
    id: 'tpl-champagne-gala-bday',
    templateId: 'champagne_gala',
    category: 'birthday',
    categoryLabel: 'Cumpleaños',
    templateName: 'Champagne Gala',
    subtitle: 'Editorial cálido · Celebración íntima',
    href: '/experiencias?cat=birthday&style=golden_night',
    images: [
      {
        src: '/images/editorial/birthday-moment-2.jpg',
        pos: '50% 30%',
        alt: 'Plantilla Champagne Gala para cumpleaños — torta dorada',
      },
      {
        src: '/images/editorial/birthday-moment-1.jpg',
        pos: '50% 36%',
        alt: 'Plantilla Champagne Gala para cumpleaños — amigos celebrando',
      },
    ],
  },

  // ── BABY SHOWER (2 plantillas reales) ───────────────────────────────────────
  {
    id: 'tpl-sweet-bloom',
    templateId: 'sweet_bloom',
    category: 'baby_shower',
    categoryLabel: 'Baby Shower',
    templateName: 'Sweet Bloom',
    subtitle: 'Crema y arena · Dulce bienvenida',
    badge: 'Demo interactiva',
    href: appendReturnTo('/demo/baby-shower-emma', CLOSING_RETURN),
    images: [
      {
        src: '/images/editorial/baby-shower-cover.jpg',
        pos: '64% 22%',
        alt: 'Plantilla Sweet Bloom para Baby Shower — dulce espera de Emma',
      },
      {
        src: '/images/editorial/baby-shower-moment-1.jpg',
        pos: '50% 42%',
        alt: 'Plantilla Sweet Bloom para Baby Shower — detalles delicados',
      },
      {
        src: '/images/editorial/baby-shower-moment-2.jpg',
        pos: '50% 32%',
        alt: 'Plantilla Sweet Bloom para Baby Shower — brunch familiar',
      },
    ],
  },
  {
    id: 'tpl-little-dream',
    templateId: 'little_dream',
    category: 'baby_shower',
    categoryLabel: 'Baby Shower',
    templateName: 'Little Dream',
    subtitle: 'Tonos suaves · Dedicatorias familiares',
    href: '/experiencias?cat=baby_shower&style=little_dream',
    images: [
      {
        src: '/images/editorial/baby-shower-moment-2.jpg',
        pos: '50% 30%',
        alt: 'Plantilla Little Dream para Baby Shower — celebración familiar',
      },
      {
        src: '/images/editorial/baby-shower-moment-1.jpg',
        pos: '50% 45%',
        alt: 'Plantilla Little Dream para Baby Shower — recuerdos de bebé',
      },
    ],
  },

  // ── GRADUACIONES (2 plantillas reales) ──────────────────────────────────────
  {
    id: 'tpl-golden-achievement',
    templateId: 'golden_achievement',
    category: 'graduation',
    categoryLabel: 'Graduaciones',
    templateName: 'Golden Achievement',
    subtitle: 'Gala de honor · Logro y recepción',
    badge: 'Demo interactiva',
    href: appendReturnTo('/demo/graduacion', CLOSING_RETURN),
    images: [
      {
        src: '/images/editorial/graduation-cover.jpg',
        pos: '50% 22%',
        alt: 'Plantilla Golden Achievement para graduación — retrato ceremonial',
      },
      {
        src: '/images/steps/step-5-conserva.jpg',
        pos: '50% 30%',
        alt: 'Plantilla Golden Achievement para graduación — celebración familiar',
      },
    ],
  },
  {
    id: 'tpl-academic-prestige',
    templateId: 'academic_prestige',
    category: 'graduation',
    categoryLabel: 'Graduaciones',
    templateName: 'Academic Prestige',
    subtitle: 'Ceremonia clásica · Brindis de grado',
    href: '/experiencias?cat=graduation&style=golden_achievement',
    images: [
      {
        src: '/images/steps/step-4-disfruta.jpg',
        pos: '50% 32%',
        alt: 'Plantilla Academic Prestige para graduación — brindis de compañeros',
      },
      {
        src: '/images/editorial/graduation-cover.jpg',
        pos: '50% 24%',
        alt: 'Plantilla Academic Prestige para graduación — toga y diploma',
      },
    ],
  },

  // ── CORPORATIVOS (2 plantillas reales) ──────────────────────────────────────
  {
    id: 'tpl-executive-black',
    templateId: 'executive_black',
    category: 'corporate',
    categoryLabel: 'Corporativos',
    templateName: 'Executive Black',
    subtitle: 'Carbón y oro · Business Summit',
    badge: 'Demo interactiva',
    href: appendReturnTo('/demo/corporativo', CLOSING_RETURN),
    images: [
      {
        src: '/images/editorial/corporate-cover.jpg',
        pos: '50% 32%',
        alt: 'Plantilla Executive Black para eventos corporativos — gala empresarial',
      },
      {
        src: '/images/editorial/corporate-moment-1.jpg',
        pos: '50% 34%',
        alt: 'Plantilla Executive Black para eventos corporativos — cóctel networking',
      },
      {
        src: '/images/editorial/corporate-moment-2.jpg',
        pos: '50% 30%',
        alt: 'Plantilla Executive Black para eventos corporativos — escenario keynote',
      },
    ],
  },
  {
    id: 'tpl-modern-corporate',
    templateId: 'modern_corporate',
    category: 'corporate',
    categoryLabel: 'Corporativos',
    templateName: 'Modern Corporate',
    subtitle: 'Arquitectura editorial · Networking',
    href: '/experiencias?cat=corporate&style=executive_black',
    images: [
      {
        src: '/images/editorial/corporate-moment-2.jpg',
        pos: '50% 32%',
        alt: 'Plantilla Modern Corporate — presentación ejecutiva',
      },
      {
        src: '/images/editorial/corporate-moment-1.jpg',
        pos: '50% 34%',
        alt: 'Plantilla Modern Corporate — encuentro de directivos',
      },
    ],
  },
] as const;

function shuffleInPlace<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Construye una secuencia aleatoria controlada sobre las plantillas reales de Aurevia:
 * - Nunca repite la misma tarjeta ni la misma plantilla de forma consecutiva (incluyendo cierre circular).
 * - Garantiza que cualquier trío visible [i-1, i, i+1] pertenezca a 3 categorías distintas.
 * - Selecciona un índice inicial de foto distinto por tarjeta para variar las imágenes en cada visita.
 */
export function buildCuratedTemplateDeck(
  pool: readonly LiveTemplateCardItem[] = LIVE_TEMPLATE_POOL,
  rand: () => number = Math.random,
): {
  slides: LiveTemplateCardItem[];
  initialPhotoIndices: number[];
} {
  // Agrupar por categoría y barajar las plantillas dentro de cada categoría
  const byCategory = new Map<CelebrationCategoryId, LiveTemplateCardItem[]>();
  for (const item of pool) {
    const bucket = byCategory.get(item.category) ?? [];
    bucket.push(item);
    byCategory.set(item.category, bucket);
  }
  for (const bucket of byCategory.values()) {
    shuffleInPlace(bucket, rand);
  }

  // Dos rondas intercaladas de las 6 categorías con orden aleatorio que evita repetir
  // categoría en los bordes (las 2 primeras de ronda 2 nunca coinciden con las 2 últimas de ronda 1,
  // ni las 2 últimas de ronda 2 con las 2 primeras de ronda 1).
  const categories = shuffleInPlace(Array.from(byCategory.keys()), rand);
  const round1Order = [...categories];

  let round2Order = shuffleInPlace([...categories], rand);
  for (let attempt = 0; attempt < 24; attempt++) {
    const safeJoin =
      round2Order[0] !== round1Order[round1Order.length - 1] &&
      round2Order[0] !== round1Order[round1Order.length - 2] &&
      round2Order[1] !== round1Order[round1Order.length - 1];
    const safeWrap =
      round2Order[round2Order.length - 1] !== round1Order[0] &&
      round2Order[round2Order.length - 1] !== round1Order[1] &&
      round2Order[round2Order.length - 2] !== round1Order[0];
    if (safeJoin && safeWrap) break;
    round2Order = shuffleInPlace([...categories], rand);
  }

  const slides: LiveTemplateCardItem[] = [];
  const usedIds = new Set<string>();

  for (const cat of round1Order) {
    const bucket = byCategory.get(cat);
    const pick = bucket?.shift();
    if (pick && !usedIds.has(pick.id)) {
      slides.push(pick);
      usedIds.add(pick.id);
    }
  }
  for (const cat of round2Order) {
    const bucket = byCategory.get(cat);
    const pick = bucket?.shift();
    if (pick && !usedIds.has(pick.id)) {
      slides.push(pick);
      usedIds.add(pick.id);
    }
  }

  // Evitar repetir la misma imagen de inicio entre tarjetas si tienen múltiples fotos
  const usedSrcs = new Set<string>();
  const initialPhotoIndices = slides.map((slide) => {
    if (slide.images.length <= 1) return 0;
    const candidateIndices = slide.images.map((_, i) => i);
    shuffleInPlace(candidateIndices, rand);
    const fresh = candidateIndices.find((idx) => !usedSrcs.has(slide.images[idx].src));
    const chosen = fresh ?? candidateIndices[0];
    usedSrcs.add(slide.images[chosen].src);
    return chosen;
  });

  return { slides, initialPhotoIndices };
}
