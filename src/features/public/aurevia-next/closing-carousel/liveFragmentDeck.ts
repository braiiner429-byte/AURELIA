import { DEMO_EVENTS, type DemoSlug } from '@/features/demo/demoEventsData';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { MARBLE_PALETTES } from '@/features/templates/components/marble/marblePalettes';
import { appendReturnTo } from '@/lib/demoReturnNavigation';
import type { InvitationConfig } from '@/types/template.types';

export type FragmentSectionKind =
  | 'envelope'
  | 'marble_cover'
  | 'story'
  | 'countdown'
  | 'monogram_cover'
  | 'schedule'
  | 'marble_gallery'
  | 'rsvp'
  | 'social'
  | 'play'
  | 'calendar'
  | 'closing';

export interface FragmentPhotoOption {
  src: string;
  pos: string;
  alt: string;
}

export interface InvitationFragmentItem {
  id: string;
  templateId: string;
  templateName: string;
  category: CelebrationCategoryId;
  categoryLabel: string;
  sectionKind: FragmentSectionKind;
  sectionLabel: string;
  /** Ruta real a la demostración completa con retorno al carrusel */
  href: string;
  /** Color representativo para el fondo Canvas reactivo del carrusel 3D */
  paletteSeedSrc: string;
  /** Fotografías reales autorizadas de Aurevia disponibles para este fragmento */
  photos: readonly FragmentPhotoOption[];
  /** Configuración auténtica de la invitación (colores, tipografía, motion, textos) */
  config: InvitationConfig;
}

const CLOSING_RETURN = '/#cierre';

function cloneDemoConfig(
  slug: DemoSlug,
  overrides?: Partial<InvitationConfig>,
): InvitationConfig {
  const base = DEMO_EVENTS[slug].config;
  return {
    ...base,
    ...overrides,
    theme: {
      ...base.theme,
      ...(overrides?.theme ?? {}),
    },
    motion: base.motion
      ? {
          ...base.motion,
          ...(overrides?.motion ?? {}),
        }
      : overrides?.motion,
  };
}

const MARBLE_EMERALD =
  MARBLE_PALETTES.find((p) => p.id === 'marble_emerald') ?? MARBLE_PALETTES[1];

/**
 * Colección curada de 12 fragmentos auténticos de distintas secciones estratégicas
 * de las plantillas y demostraciones oficiales de Aurevia (6 categorías × 2 fragmentos).
 */
export const INVITATION_FRAGMENTS_POOL: readonly InvitationFragmentItem[] = [
  // 1. Bodas · Marble Signature (Champagne) — Portada editorial inclinada
  {
    id: 'frag-marble-cover',
    templateId: 'marble_signature',
    templateName: 'Marble Signature',
    category: 'wedding',
    categoryLabel: 'Bodas',
    sectionKind: 'marble_cover',
    sectionLabel: 'Portada editorial',
    href: appendReturnTo('/demo/marble-signature', CLOSING_RETURN),
    paletteSeedSrc: '/images/editorial/demo-wedding-cover.jpg',
    photos: [
      {
        src: '/images/editorial/demo-wedding-cover.jpg',
        pos: '50% 22%',
        alt: 'Portada editorial Marble Signature — Valeria & Alejandro',
      },
      {
        src: '/images/editorial/wedding-moment-1.jpg',
        pos: '50% 26%',
        alt: 'Portada editorial Marble Signature — ceremonia',
      },
    ],
    config: cloneDemoConfig('marble-signature', {
      motion: {
        ...DEMO_EVENTS['marble-signature'].config.motion!,
        ambientPrimaryEffect: 'champagne_lights',
        ambientOpacity: 0.72,
      },
    }),
  },

  // 2. XV años · Aurevia XV Glam — Apertura Sobre Signature
  {
    id: 'frag-xv-envelope',
    templateId: 'xv_glam',
    templateName: 'Aurevia XV Glam',
    category: 'quinceanera',
    categoryLabel: 'XV años',
    sectionKind: 'envelope',
    sectionLabel: 'Apertura de sobre',
    href: appendReturnTo('/xv', CLOSING_RETURN),
    paletteSeedSrc: '/images/demo/xv-glam-portrait.jpg',
    photos: [
      {
        src: '/images/demo/xv-glam-portrait.jpg',
        pos: '50% 20%',
        alt: 'Sobre Signature XV Glam — Isabella Restrepo',
      },
    ],
    config: cloneDemoConfig('xv-isabella', {
      theme: {
        ...DEMO_EVENTS['xv-isabella'].config.theme,
        backgroundColor: '#171312',
        surfaceColor: '#221C19',
        primaryColor: '#FAF4E8',
        secondaryColor: '#D9C39A',
        accentColor: '#C5A059',
        textColor: '#FAF4E8',
      },
      motion: {
        ...DEMO_EVENTS['xv-isabella'].config.motion!,
        ambientPrimaryEffect: 'golden_dust',
        ambientOpacity: 0.75,
      },
    }),
  },

  // 3. Baby Shower · Sweet Bloom (Baby Emma) — Historia y mensaje emotivo
  {
    id: 'frag-baby-story',
    templateId: 'sweet_bloom',
    templateName: 'Sweet Bloom',
    category: 'baby_shower',
    categoryLabel: 'Baby Shower',
    sectionKind: 'story',
    sectionLabel: 'Historia y mensaje',
    href: appendReturnTo('/demo/baby-shower-emma', CLOSING_RETURN),
    paletteSeedSrc: '/images/editorial/baby-shower-cover.jpg',
    photos: [
      {
        src: '/images/editorial/baby-shower-cover.jpg',
        pos: '64% 22%',
        alt: 'Historia de Baby Emma — Sweet Bloom',
      },
      {
        src: '/images/editorial/baby-shower-moment-1.jpg',
        pos: '50% 42%',
        alt: 'Detalles delicados — Baby Emma',
      },
    ],
    config: cloneDemoConfig('baby-shower-emma', {
      motion: {
        ...DEMO_EVENTS['baby-shower-emma'].config.motion!,
        ambientPrimaryEffect: 'watercolor_motion',
        ambientSecondaryEffect: 'champagne_lights',
        ambientOpacity: 0.72,
      },
    }),
  },

  // 4. Cumpleaños · Golden Night — Cuenta regresiva de gala
  {
    id: 'frag-bday-countdown',
    templateId: 'golden_night',
    templateName: 'Golden Night',
    category: 'birthday',
    categoryLabel: 'Cumpleaños',
    sectionKind: 'countdown',
    sectionLabel: 'Cuenta regresiva',
    href: appendReturnTo('/cumpleanos', CLOSING_RETURN),
    paletteSeedSrc: '/images/editorial/demo-birthday-cover.jpg',
    photos: [
      {
        src: '/images/editorial/demo-birthday-cover.jpg',
        pos: '50% 32%',
        alt: 'Cuenta regresiva Golden Night',
      },
      {
        src: '/images/editorial/birthday-moment-2.jpg',
        pos: '50% 32%',
        alt: 'Mesa dorada Golden Night',
      },
    ],
    config: cloneDemoConfig('cumpleanos-golden-night', {
      theme: {
        ...DEMO_EVENTS['cumpleanos-golden-night'].config.theme,
        backgroundColor: '#12100E',
        surfaceColor: '#1C1814',
        primaryColor: '#F7EFE2',
        secondaryColor: '#D6B882',
        accentColor: '#C5A059',
        textColor: '#F7EFE2',
      },
      motion: {
        ...DEMO_EVENTS['cumpleanos-golden-night'].config.motion!,
        ambientPrimaryEffect: 'champagne_lights',
        ambientOpacity: 0.78,
      },
    }),
  },

  // 5. Graduaciones · Golden Achievement — Portada y monograma ceremonial
  {
    id: 'frag-grad-cover',
    templateId: 'golden_achievement',
    templateName: 'Golden Achievement',
    category: 'graduation',
    categoryLabel: 'Graduaciones',
    sectionKind: 'monogram_cover',
    sectionLabel: 'Portada y monograma',
    href: appendReturnTo('/demo/graduacion', CLOSING_RETURN),
    paletteSeedSrc: '/images/editorial/graduation-cover.jpg',
    photos: [
      {
        src: '/images/editorial/graduation-cover.jpg',
        pos: '50% 20%',
        alt: 'Portada Golden Achievement — Graduación de Valentina',
      },
    ],
    config: cloneDemoConfig('graduacion-valentina', {
      theme: {
        ...DEMO_EVENTS['graduacion-valentina'].config.theme,
        backgroundColor: '#111318',
        surfaceColor: '#1A1E26',
        primaryColor: '#F5EFE4',
        secondaryColor: '#D4B983',
        accentColor: '#C5A059',
        textColor: '#F5EFE4',
      },
      motion: {
        ...DEMO_EVENTS['graduacion-valentina'].config.motion!,
        ambientPrimaryEffect: 'golden_dust',
        ambientOpacity: 0.74,
      },
    }),
  },

  // 6. Corporativos · Executive Black — Itinerario y agenda ejecutiva
  {
    id: 'frag-corp-schedule',
    templateId: 'executive_black',
    templateName: 'Executive Black',
    category: 'corporate',
    categoryLabel: 'Corporativos',
    sectionKind: 'schedule',
    sectionLabel: 'Itinerario y agenda',
    href: appendReturnTo('/demo/corporativo', CLOSING_RETURN),
    paletteSeedSrc: '/images/editorial/corporate-cover.jpg',
    photos: [
      {
        src: '/images/editorial/corporate-cover.jpg',
        pos: '50% 34%',
        alt: 'Agenda Executive Black — Business Summit',
      },
    ],
    config: cloneDemoConfig('aurevia-business-summit-2027', {
      theme: {
        ...DEMO_EVENTS['aurevia-business-summit-2027'].config.theme,
        backgroundColor: '#111317',
        surfaceColor: '#191D24',
        primaryColor: '#F4F1EA',
        secondaryColor: '#B8C0CE',
        accentColor: '#C5A059',
        textColor: '#F4F1EA',
      },
      motion: {
        ...DEMO_EVENTS['aurevia-business-summit-2027'].config.motion!,
        ambientPrimaryEffect: 'crystal_glow',
        ambientOpacity: 0.68,
      },
    }),
  },

  // 7. Bodas · Marble Signature (Emerald) — Galería fotográfica coverflow
  {
    id: 'frag-marble-gallery',
    templateId: 'marble_signature_emerald',
    templateName: 'Marble Emerald',
    category: 'wedding',
    categoryLabel: 'Bodas',
    sectionKind: 'marble_gallery',
    sectionLabel: 'Galería interactiva',
    href: appendReturnTo('/demo/marble-signature', CLOSING_RETURN),
    paletteSeedSrc: '/images/editorial/wedding-moment-2.jpg',
    photos: [
      {
        src: '/images/editorial/wedding-moment-2.jpg',
        pos: '50% 30%',
        alt: 'Galería coverflow Marble Emerald — primer baile',
      },
      {
        src: '/images/editorial/wedding-moment-1.jpg',
        pos: '50% 26%',
        alt: 'Galería coverflow Marble Emerald — ceremonia',
      },
      {
        src: '/images/editorial/hero-celebration.jpg',
        pos: '50% 34%',
        alt: 'Galería coverflow Marble Emerald — brindis',
      },
    ],
    config: cloneDemoConfig('marble-signature', {
      theme: {
        ...DEMO_EVENTS['marble-signature'].config.theme,
        ...MARBLE_EMERALD.theme,
      },
      motion: {
        ...DEMO_EVENTS['marble-signature'].config.motion!,
        ambientPrimaryEffect: 'aurora_light',
        ambientOpacity: 0.66,
      },
    }),
  },

  // 8. Bodas · Romantic Ivory — Confirmación de asistencia
  {
    id: 'frag-boda-rsvp',
    templateId: 'romantic_ivory',
    templateName: 'Romantic Ivory',
    category: 'wedding',
    categoryLabel: 'Bodas',
    sectionKind: 'rsvp',
    sectionLabel: 'Confirmación de asistencia',
    href: appendReturnTo('/boda', CLOSING_RETURN),
    paletteSeedSrc: '/images/editorial/wedding-moment-1.jpg',
    photos: [
      {
        src: '/images/editorial/wedding-moment-1.jpg',
        pos: '50% 26%',
        alt: 'Confirmación de asistencia — Valeria & Alejandro',
      },
    ],
    config: cloneDemoConfig('boda-valeria-alejandro', {
      motion: {
        ...DEMO_EVENTS['boda-valeria-alejandro'].config.motion!,
        ambientPrimaryEffect: 'floating_petals',
        ambientOpacity: 0.68,
      },
    }),
  },

  // 9. XV años · Aurevia Social — Historias y recuerdos en vivo
  {
    id: 'frag-xv-social',
    templateId: 'xv_social',
    templateName: 'Aurevia Social · XV',
    category: 'quinceanera',
    categoryLabel: 'XV años',
    sectionKind: 'social',
    sectionLabel: 'Aurevia Social',
    href: appendReturnTo('/xv?plan=memories&exp=social', CLOSING_RETURN),
    paletteSeedSrc: '/images/demo/xv-glam-gala.jpg',
    photos: [
      {
        src: '/images/demo/xv-glam-gala.jpg',
        pos: '50% 34%',
        alt: 'Aurevia Social en XV años — historias y marcos',
      },
      {
        src: '/images/editorial/demo-xv-cover.jpg',
        pos: '50% 24%',
        alt: 'Aurevia Social en XV años — salón imperial',
      },
    ],
    config: cloneDemoConfig('xv-isabella', {
      motion: {
        ...DEMO_EVENTS['xv-isabella'].config.motion!,
        ambientPrimaryEffect: 'champagne_lights',
        ambientOpacity: 0.72,
      },
    }),
  },

  // 10. Cumpleaños · Aurevia Play — Experiencia interactiva y podio
  {
    id: 'frag-bday-play',
    templateId: 'bday_play',
    templateName: 'Aurevia Play · Gala',
    category: 'birthday',
    categoryLabel: 'Cumpleaños',
    sectionKind: 'play',
    sectionLabel: 'Aurevia Play',
    href: appendReturnTo('/cumpleanos?plan=experience&exp=play', CLOSING_RETURN),
    paletteSeedSrc: '/images/editorial/birthday-moment-1.jpg',
    photos: [
      {
        src: '/images/editorial/birthday-moment-1.jpg',
        pos: '50% 34%',
        alt: 'Aurevia Play en cumpleaños — juegos interactivos',
      },
    ],
    config: cloneDemoConfig('cumpleanos-golden-night', {
      theme: {
        ...DEMO_EVENTS['cumpleanos-golden-night'].config.theme,
        backgroundColor: '#161310',
        surfaceColor: '#211C17',
        primaryColor: '#FAF5EC',
        secondaryColor: '#D6B882',
        accentColor: '#C5A059',
        textColor: '#FAF5EC',
      },
      motion: {
        ...DEMO_EVENTS['cumpleanos-golden-night'].config.motion!,
        ambientPrimaryEffect: 'celestial_dreams',
        ambientOpacity: 0.75,
      },
    }),
  },

  // 11. Baby Shower · Sweet Bloom — Calendario visual de la celebración
  {
    id: 'frag-baby-calendar',
    templateId: 'sweet_bloom_calendar',
    templateName: 'Sweet Bloom',
    category: 'baby_shower',
    categoryLabel: 'Baby Shower',
    sectionKind: 'calendar',
    sectionLabel: 'Calendario editorial',
    href: appendReturnTo('/demo/baby-shower-emma', CLOSING_RETURN),
    paletteSeedSrc: '/images/editorial/baby-shower-moment-2.jpg',
    photos: [
      {
        src: '/images/editorial/baby-shower-moment-2.jpg',
        pos: '50% 32%',
        alt: 'Calendario editorial — Baby Shower de Emma',
      },
    ],
    config: cloneDemoConfig('baby-shower-emma', {
      motion: {
        ...DEMO_EVENTS['baby-shower-emma'].config.motion!,
        ambientPrimaryEffect: 'floating_petals',
        ambientOpacity: 0.68,
      },
    }),
  },

  // 12. Graduaciones · Golden Achievement — Cierre emocional y brindis
  {
    id: 'frag-grad-closing',
    templateId: 'golden_achievement_closing',
    templateName: 'Golden Achievement',
    category: 'graduation',
    categoryLabel: 'Graduaciones',
    sectionKind: 'closing',
    sectionLabel: 'Cierre emocional',
    href: appendReturnTo('/demo/graduacion', CLOSING_RETURN),
    paletteSeedSrc: '/images/steps/step-5-conserva.jpg',
    photos: [
      {
        src: '/images/steps/step-5-conserva.jpg',
        pos: '50% 30%',
        alt: 'Cierre emocional — Graduación de Valentina',
      },
      {
        src: '/images/steps/step-4-disfruta.jpg',
        pos: '50% 32%',
        alt: 'Brindis de graduación — Valentina',
      },
    ],
    config: cloneDemoConfig('graduacion-valentina', {
      motion: {
        ...DEMO_EVENTS['graduacion-valentina'].config.motion!,
        ambientPrimaryEffect: 'aurora_light',
        ambientOpacity: 0.68,
      },
    }),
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
 * Genera una secuencia aleatoria controlada de fragmentos reales en cada visita:
 * - Ninguna tarjeta se repite consecutivamente.
 * - Ninguna ventana de 3 tarjetas visibles [i-1, i, i+1] (incluyendo cierre circular)
 *   repite categoría ni tipo de sección.
 * - Alterna fotografías dentro de fragmentos multifoto en cada visita.
 */
export function buildCuratedFragmentDeck(
  pool: readonly InvitationFragmentItem[] = INVITATION_FRAGMENTS_POOL,
  rand: () => number = Math.random,
): {
  fragments: InvitationFragmentItem[];
  initialPhotoIndices: number[];
} {
  // Intentar construir una permutación circular que respete diversidad de categoría y sección en ventanas de 3
  let bestOrder: InvitationFragmentItem[] = [...pool];
  let bestScore = -1;

  for (let attempt = 0; attempt < 40; attempt++) {
    const remaining = shuffleInPlace([...pool], rand);
    const ordered: InvitationFragmentItem[] = [];

    while (remaining.length > 0) {
      const prev1 = ordered[ordered.length - 1];
      const prev2 = ordered[ordered.length - 2];

      const pickIdx = remaining.findIndex(
        (cand) =>
          (!prev1 || (cand.category !== prev1.category && cand.sectionKind !== prev1.sectionKind)) &&
          (!prev2 || (cand.category !== prev2.category && cand.sectionKind !== prev2.sectionKind)),
      );

      if (pickIdx >= 0) {
        ordered.push(remaining.splice(pickIdx, 1)[0]);
      } else {
        // Relajar únicamente prev2 si no queda opción estricta
        const fallbackIdx = remaining.findIndex(
          (cand) => !prev1 || cand.category !== prev1.category,
        );
        ordered.push(remaining.splice(fallbackIdx >= 0 ? fallbackIdx : 0, 1)[0]);
      }
    }

    // Evaluar ventanas circulares de 3 tarjetas
    let validWindows = 0;
    const n = ordered.length;
    for (let i = 0; i < n; i++) {
      const a = ordered[i];
      const b = ordered[(i + 1) % n];
      const c = ordered[(i + 2) % n];
      const distinctCats = new Set([a.category, b.category, c.category]).size === 3;
      const distinctKinds = new Set([a.sectionKind, b.sectionKind, c.sectionKind]).size === 3;
      if (distinctCats && distinctKinds) validWindows += 1;
    }

    if (validWindows > bestScore) {
      bestScore = validWindows;
      bestOrder = ordered;
      if (validWindows === n) break;
    }
  }

  const initialPhotoIndices = bestOrder.map((frag) =>
    frag.photos.length > 1 ? Math.floor(rand() * frag.photos.length) : 0,
  );

  return { fragments: bestOrder, initialPhotoIndices };
}
