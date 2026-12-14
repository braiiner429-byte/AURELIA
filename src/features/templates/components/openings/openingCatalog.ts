import type { IntroType } from '@/types/template.types';

export type CollectionOpeningId =
  | 'liquid_luxury'
  | 'kinetic_editorial'
  | 'crystal_refraction'
  | 'silk_motion'
  | 'cinematic_aperture'
  | 'envelope_seal'
  | 'spatial_memories'
  | 'light_sculpture'
  | 'focus_reveal'
  | 'aurora_veil';

export interface OpeningCollectionItem {
  id: CollectionOpeningId;
  number: string;
  label: string;
  tagline: string;
  description: string;
  techLabel: string;
  defaultDurationMs: number;
  swatchStyle: string;
}

export const OPENING_COLLECTION: readonly OpeningCollectionItem[] = [
  {
    id: 'liquid_luxury',
    number: '01',
    label: 'Liquid Luxury',
    tagline: 'Superficie líquida orgánica',
    description: 'Una onda metálica recorre la superficie y transforma el plano para revelar la portada.',
    techLabel: 'Canvas 2D · Onda fluida',
    defaultDurationMs: 2600,
    swatchStyle: 'radial-gradient(circle at 30% 30%, rgba(232,208,162,0.85), rgba(135,102,55,0.45) 55%, #1F1B17 100%)',
  },
  {
    id: 'kinetic_editorial',
    number: '02',
    label: 'Kinetic Editorial',
    tagline: 'Tipografía monumental cinética',
    description: 'El nombre o monograma cambia de escala y abre ventanas editoriales hacia la fotografía.',
    techLabel: 'GSAP · Máscara tipográfica',
    defaultDurationMs: 2300,
    swatchStyle: 'linear-gradient(135deg, #241F1B 0%, #3E332A 50%, #C5A572 100%)',
  },
  {
    id: 'crystal_refraction',
    number: '03',
    label: 'Crystal Refraction',
    tagline: 'Planos de cristal translúcido',
    description: 'Planos ópticos con reflejos perlados y refracción controlada se separan suavemente.',
    techLabel: 'Óptica CSS · Planos refractivos',
    defaultDurationMs: 2500,
    swatchStyle: 'linear-gradient(125deg, #FAF7F2 0%, #E7DDD0 38%, rgba(197,165,114,0.45) 68%, #FFFDFA 100%)',
  },
  {
    id: 'silk_motion',
    number: '04',
    label: 'Silk Motion',
    tagline: 'Tejido de seda iluminado',
    description: 'Ondas continuas de seda con iluminación direccional se deslizan para descubrir la foto.',
    techLabel: 'Canvas 2D · Seda procedural',
    defaultDurationMs: 2700,
    swatchStyle: 'linear-gradient(150deg, #EDE2D2 0%, #D5BC96 45%, #876637 100%)',
  },
  {
    id: 'cinematic_aperture',
    number: '05',
    label: 'Cinematic Aperture',
    tagline: 'Abertura cinematográfica',
    description: 'Una línea de luz central se expande como obturador editorial revelando la portada.',
    techLabel: 'SVG / CSS · Máscara expansiva',
    defaultDurationMs: 2200,
    swatchStyle: 'linear-gradient(180deg, #181411 0%, #181411 46%, #DFBF86 50%, #181411 54%, #181411 100%)',
  },
  {
    id: 'envelope_seal',
    number: '06',
    label: 'Sobre Signature',
    tagline: 'Sobre físico de papel premium con sello 3D',
    description: 'Sobre texturizado con sello metálico del monograma, solapa tridimensional y revelado de portada.',
    techLabel: 'CSS 3D · GSAP',
    defaultDurationMs: 2600,
    swatchStyle: 'linear-gradient(145deg, #FAF6EE 0%, #E7D8C2 48%, #B99A65 100%)',
  },
  {
    id: 'spatial_memories',
    number: '07',
    label: 'Spatial Memories',
    tagline: 'Planos fotográficos en profundidad',
    description: 'Fotografías del evento suspendidas en 3D convergen alrededor de la portada principal.',
    techLabel: 'GSAP · Profundidad 3D',
    defaultDurationMs: 2600,
    swatchStyle: 'linear-gradient(135deg, #2D2620 0%, #594A3E 48%, #B99A65 100%)',
  },
  {
    id: 'light_sculpture',
    number: '08',
    label: 'Light Sculpture',
    tagline: 'Escultura de trazos de luz',
    description: 'Líneas luminosas dibujan el marco del monograma y se expanden para revelar la escena.',
    techLabel: 'SVG · Trazos emisivos',
    defaultDurationMs: 2500,
    swatchStyle: 'radial-gradient(circle at 50% 50%, rgba(235,213,172,0.55), #161311 72%)',
  },
  {
    id: 'focus_reveal',
    number: '09',
    label: 'Focus Reveal',
    tagline: 'Enfoque fotográfico editorial',
    description: 'Una imagen suavemente desenfocada recupera nitidez mientras emerge la tipografía.',
    techLabel: 'CSS / GSAP · Ultra ligero',
    defaultDurationMs: 1800,
    swatchStyle: 'linear-gradient(135deg, #E8DDD0 0%, #C8B294 55%, #5C4B3B 100%)',
  },
  {
    id: 'aurora_veil',
    number: '10',
    label: 'Aurora',
    tagline: 'Ondas cromáticas reactivas',
    description: 'Ondas orgánicas heredadas de la paleta del evento reaccionan al tacto y se dispersan.',
    techLabel: 'Canvas / CSS · Reactiva',
    defaultDurationMs: 2400,
    swatchStyle: 'radial-gradient(ellipse at 25% 35%, rgba(197,165,114,0.8), rgba(142,158,139,0.55) 55%, #FAF7F2 100%)',
  },
] as const;

export const COLLECTION_OPENING_IDS = new Set<IntroType>(
  OPENING_COLLECTION.map((item) => item.id),
);

export function isCollectionOpening(id: IntroType): id is CollectionOpeningId {
  return COLLECTION_OPENING_IDS.has(id);
}

const RECENT_OPENINGS_STORAGE_KEY = 'aurevia_recent_demo_openings';
const MAX_RECENT_OPENINGS = 3;

/**
 * Selecciona una apertura aleatoria de la colección oficial evitando repetir
 * las más recientes en la misma sesión de navegación.
 */
export function pickRandomCollectionOpening(
  preferredId?: string | null,
): OpeningCollectionItem {
  if (preferredId) {
    const exact = OPENING_COLLECTION.find((item) => item.id === preferredId);
    if (exact) return exact;
  }

  let recentIds: string[] = [];
  try {
    const raw = window.sessionStorage.getItem(RECENT_OPENINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        recentIds = parsed.filter((v): v is string => typeof v === 'string');
      }
    }
  } catch {
    // sessionStorage unavailable
  }

  const candidates = OPENING_COLLECTION.filter((item) => !recentIds.includes(item.id));
  const pool = candidates.length > 0 ? candidates : OPENING_COLLECTION;
  const picked = pool[Math.floor(Math.random() * pool.length)] ?? OPENING_COLLECTION[0];

  try {
    const nextRecent = [picked.id, ...recentIds.filter((id) => id !== picked.id)].slice(
      0,
      MAX_RECENT_OPENINGS,
    );
    window.sessionStorage.setItem(RECENT_OPENINGS_STORAGE_KEY, JSON.stringify(nextRecent));
  } catch {
    // sessionStorage unavailable
  }

  return picked;
}
