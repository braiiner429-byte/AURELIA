import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import {
  appendReturnTo,
  DEMO_CATEGORY_PORTAL_ROUTES,
  HOME_SECTION_ROUTES,
} from '@/lib/demoReturnNavigation';

export interface Euler3D {
  x: number;
  y: number;
  z: number;
}

export interface ViewportPlacementConfig {
  /** Posición horizontal del centro en porcentaje del escenario (0–100) */
  posX: number;
  /** Posición vertical del centro en porcentaje del escenario (0–100) */
  posY: number;
  /** Anchura en porcentaje del escenario */
  widthPct: number;
  /** Altura en porcentaje del escenario */
  heightPct: number;
  /** Profundidad Z en Etapa D (px, planos escalonados reales) */
  depthZ: number;
}

/**
 * Configuración individual editable por fotografía para `AureviaImmersiveGallery`.
 * Permite ajustar toda la composición espacial y temporal sin reprogramar la línea de tiempo GSAP.
 */
export interface ImmersiveGalleryItemConfig {
  id: string;
  /** Recurso original de Aurevia (servido automáticamente en .webp con respaldo .jpg) */
  imageSrc: string;
  /** Encuadre editorial para preservar rostros y composición */
  objectPosition: string;
  /** Categoría oficial del catálogo comercial de Aurevia */
  category: CelebrationCategoryId;
  /** Nombre visible de la categoría */
  categoryLabel: string;
  /** Subtítulo atmosférico editorial (sin presentar demos como clientes reales) */
  editorialNote: string;
  /** Ruta comercial real con parámetros conservados */
  href: string;
  /** Enlace directo opcional que tiene prioridad incluso cuando la galería recibe un demoHref global */
  directHref?: string;
  /** Posición X en escritorio (% del escenario) */
  posX: number;
  /** Posición Y en escritorio (% del escenario) */
  posY: number;
  /** Profundidad Z de reposo en Etapa D (px) */
  depthZ: number;
  /** Profundidad Z inicial profunda en Etapa A (px) */
  entryZ: number;
  /** Anchura en escritorio (% del escenario) */
  widthPct: number;
  /** Altura en escritorio (% del escenario) */
  heightPct: number;
  /** Rotación 3D inicial en Etapa A (grados) */
  entryRotation: Euler3D;
  /** Rotación 3D sutil en Etapa D (grados) */
  restingRotation: Euler3D;
  /** Escala inicial en Etapa A */
  entryScale: number;
  /** Escala en Etapa D */
  restingScale: number;
  /** Orden de superposición (`z-index`) */
  visualOrder: number;
  /** Retraso de oleada dentro de la línea temporal (0.00 a 0.34) */
  delay: number;
  /** Intensidad individual de movimiento y transición (0.65 a 1.35) */
  motionIntensity: number;
  /** Prioridad de carga inicial */
  priority?: boolean;
  /** Composición dedicada para iPad / pantallas medianas (768–1023px) */
  tablet: ViewportPlacementConfig;
  /** Composición dedicada para móvil vertical (<768px); `null` oculta para evitar saturación */
  mobile: ViewportPlacementConfig | null;
}

export interface ImmersiveGallerySceneConfig {
  /** Perspectiva base CSS 3D en escritorio (px) */
  perspectivePx: number;
  /** Recorrido de ScrollTrigger en escritorio (% de altura viewport) */
  desktopPinScrollPct: number;
  /** Recorrido de ScrollTrigger en tablet (% de altura viewport) */
  tabletPinScrollPct: number;
  /** Recorrido contenido en móvil para no fatigar el desplazamiento táctil */
  mobilePinScrollPct: number;
  /** Suavizado scrub de ScrollTrigger */
  scrubSmoothing: number;
  /** Texto superior caligráfico */
  calligraphyOverline: string;
  /** Primera línea del titular monumental */
  titleLineOnePrefix: string;
  /** Palabra caligráfica integrada */
  titleLineOneScript: string;
  /** Segunda línea monumental */
  titleLineTwo: string;
}

export const DEFAULT_IMMERSIVE_SCENE_CONFIG: ImmersiveGallerySceneConfig = {
  perspectivePx: 1260,
  desktopPinScrollPct: 165,
  tabletPinScrollPct: 135,
  mobilePinScrollPct: 105,
  scrubSmoothing: 1.05,
  calligraphyOverline: 'Aurevia Experiences',
  titleLineOnePrefix: 'El arte',
  titleLineOneScript: 'de',
  titleLineTwo: 'Celebrar',
};

/**
 * 12 fotografías originales de Aurevia (2 por cada una de las 6 categorías comerciales),
 * distribuidas en 4 oleadas de profundidad Z y formatos combinados (verticales, cuadrados y rectangulares)
 * sobre planos tridimensionales independientes.
 */
export const DEFAULT_IMMERSIVE_GALLERY_ITEMS: readonly ImmersiveGalleryItemConfig[] = [
  // ── FILA SUPERIOR ASIMÉTRICA ────────────────────────────────────────────────
  {
    id: 'wedding-archway',
    imageSrc: '/images/editorial/demo-wedding-cover.jpg',
    objectPosition: '50% 26%',
    category: 'wedding',
    categoryLabel: 'Bodas · Marble Signature',
    editorialNote: 'Colección Mármol Champagne · Sobre Signature',
    href: '/experiencias?cat=wedding&plan=memories',
    directHref: appendReturnTo('/demo/marble-signature', HOME_SECTION_ROUTES.celebraciones),
    posX: 12.2,
    posY: 15.2,
    depthZ: -86,
    entryZ: -1640,
    widthPct: 22.0,
    heightPct: 31.2,
    entryRotation: { x: 28, y: -64, z: -4 },
    restingRotation: { x: 1.8, y: 3.6, z: -0.4 },
    entryScale: 0.48,
    restingScale: 1.0,
    visualOrder: 2,
    delay: 0.27,
    motionIntensity: 0.88,
    tablet: { posX: 14.0, posY: 16.5, widthPct: 22.5, heightPct: 27.5, depthZ: -64 },
    mobile: { posX: 17.5, posY: 16.5, widthPct: 29.5, heightPct: 21.5, depthZ: -46 },
  },
  {
    id: 'baby-shower-terrace',
    imageSrc: '/images/editorial/baby-shower-cover.jpg',
    objectPosition: '66% 22%',
    category: 'baby_shower',
    categoryLabel: 'Baby Shower',
    editorialNote: 'Dulce espera · Libro de dedicatorias',
    href: '/experiencias?cat=baby_shower&plan=memories',
    posX: 37.4,
    posY: 14.0,
    depthZ: -32,
    entryZ: -1290,
    widthPct: 20.8,
    heightPct: 33.4,
    entryRotation: { x: 32, y: -34, z: 2.5 },
    restingRotation: { x: 1.2, y: 1.6, z: 0.2 },
    entryScale: 0.52,
    restingScale: 1.0,
    visualOrder: 5,
    delay: 0.18,
    motionIntensity: 1.04,
    tablet: { posX: 38.2, posY: 15.5, widthPct: 21.5, heightPct: 28.5, depthZ: -26 },
    mobile: { posX: 50.0, posY: 15.5, widthPct: 29.0, heightPct: 22.5, depthZ: -20 },
  },
  {
    id: 'graduation-ceremony',
    imageSrc: '/images/editorial/graduation-cover.jpg',
    objectPosition: '50% 22%',
    category: 'graduation',
    categoryLabel: 'Graduaciones',
    editorialNote: 'Ceremonia & Gala · Álbum familiar',
    href: '/experiencias?cat=graduation&plan=memories',
    posX: 62.6,
    posY: 15.8,
    depthZ: -54,
    entryZ: -1520,
    widthPct: 20.4,
    heightPct: 33.8,
    entryRotation: { x: 26, y: 38, z: -2.5 },
    restingRotation: { x: 1.4, y: -1.8, z: -0.3 },
    entryScale: 0.5,
    restingScale: 1.0,
    visualOrder: 4,
    delay: 0.29,
    motionIntensity: 0.94,
    tablet: { posX: 62.2, posY: 16.5, widthPct: 21.5, heightPct: 28.5, depthZ: -42 },
    mobile: { posX: 82.5, posY: 16.8, widthPct: 29.5, heightPct: 21.5, depthZ: -38 },
  },
  {
    id: 'corporate-summit',
    imageSrc: '/images/editorial/corporate-cover.jpg',
    objectPosition: '50% 34%',
    category: 'corporate',
    categoryLabel: 'Corporativos',
    editorialNote: 'Encuentros ejecutivos · Acreditación & Live',
    href: '/experiencias?cat=corporate&plan=experience',
    posX: 87.8,
    posY: 14.6,
    depthZ: -18,
    entryZ: -1180,
    widthPct: 22.6,
    heightPct: 30.4,
    entryRotation: { x: 22, y: 68, z: 3.5 },
    restingRotation: { x: 1.1, y: -3.6, z: 0.4 },
    entryScale: 0.54,
    restingScale: 1.0,
    visualOrder: 6,
    delay: 0.09,
    motionIntensity: 1.12,
    tablet: { posX: 86.2, posY: 15.8, widthPct: 22.5, heightPct: 27.0, depthZ: -16 },
    mobile: null,
  },

  // ── BANDA CENTRAL MONUMENTAL (OLEADAS 1 Y 2) ───────────────────────────────
  {
    id: 'xv-candlelight-portrait',
    imageSrc: '/images/demo/xv-glam-portrait.jpg',
    objectPosition: '50% 20%',
    category: 'quinceanera',
    categoryLabel: 'XV años',
    editorialNote: 'Noche de gala · Apertura cinematográfica',
    href: '/experiencias?cat=quinceanera&plan=experience',
    posX: 11.8,
    posY: 50.2,
    depthZ: 30,
    entryZ: -1800,
    widthPct: 22.0,
    heightPct: 35.6,
    entryRotation: { x: -24, y: -88, z: -3 },
    restingRotation: { x: 0.3, y: 4.6, z: -0.3 },
    entryScale: 0.46,
    restingScale: 1.02,
    visualOrder: 9,
    delay: 0.0,
    motionIntensity: 1.32,
    priority: true,
    tablet: { posX: 13.8, posY: 49.8, widthPct: 22.8, heightPct: 31.0, depthZ: 22 },
    mobile: { posX: 17.2, posY: 44.5, widthPct: 30.0, heightPct: 24.5, depthZ: 18 },
  },
  {
    id: 'wedding-confetti-walk',
    imageSrc: '/images/editorial/wedding-moment-1.jpg',
    objectPosition: '52% 26%',
    category: 'wedding',
    categoryLabel: 'Bodas',
    editorialNote: 'Experiencia completa · Guest, Social & Live',
    href: '/experiencias?cat=wedding&plan=experience',
    posX: 37.2,
    posY: 49.4,
    depthZ: -42,
    entryZ: -1380,
    widthPct: 22.6,
    heightPct: 32.6,
    entryRotation: { x: -18, y: -42, z: 1.5 },
    restingRotation: { x: -0.4, y: 1.4, z: 0 },
    entryScale: 0.52,
    restingScale: 1.0,
    visualOrder: 5,
    delay: 0.1,
    motionIntensity: 0.96,
    priority: true,
    tablet: { posX: 38.0, posY: 49.5, widthPct: 22.4, heightPct: 29.0, depthZ: -32 },
    mobile: { posX: 50.0, posY: 44.8, widthPct: 30.5, heightPct: 23.0, depthZ: -28 },
  },
  {
    id: 'xv-imperial-ballroom',
    imageSrc: '/images/demo/xv-glam-gala.jpg',
    objectPosition: '50% 45%',
    category: 'quinceanera',
    categoryLabel: 'XV años',
    editorialNote: 'Salón imperial · Pantalla gigante 16:9',
    href: '/experiencias?cat=quinceanera&plan=memories',
    posX: 62.8,
    posY: 50.6,
    depthZ: -48,
    entryZ: -1420,
    widthPct: 23.0,
    heightPct: 32.0,
    entryRotation: { x: -20, y: 44, z: -1.5 },
    restingRotation: { x: -0.5, y: -1.5, z: 0 },
    entryScale: 0.52,
    restingScale: 1.0,
    visualOrder: 5,
    delay: 0.11,
    motionIntensity: 0.98,
    priority: true,
    tablet: { posX: 62.2, posY: 50.2, widthPct: 22.4, heightPct: 29.0, depthZ: -36 },
    mobile: { posX: 82.8, posY: 44.5, widthPct: 30.0, heightPct: 24.5, depthZ: 16 },
  },
  {
    id: 'birthday-golden-candles',
    imageSrc: '/images/editorial/demo-birthday-cover.jpg',
    objectPosition: '50% 32%',
    category: 'birthday',
    categoryLabel: 'Cumpleaños',
    editorialNote: 'Golden Night · Juegos interactivos & Brindis',
    href: '/experiencias?cat=birthday&plan=experience',
    posX: 88.2,
    posY: 49.6,
    depthZ: 26,
    entryZ: -1580,
    widthPct: 22.2,
    heightPct: 34.8,
    entryRotation: { x: -26, y: 78, z: 3 },
    restingRotation: { x: -0.2, y: -4.4, z: 0.3 },
    entryScale: 0.47,
    restingScale: 1.02,
    visualOrder: 9,
    delay: 0.02,
    motionIntensity: 1.28,
    priority: true,
    tablet: { posX: 86.2, posY: 49.8, widthPct: 22.8, heightPct: 30.6, depthZ: 20 },
    mobile: { posX: 17.5, posY: 73.0, widthPct: 29.5, heightPct: 21.5, depthZ: -32 },
  },

  // ── FILA INFERIOR ASIMÉTRICA ────────────────────────────────────────────────
  {
    id: 'corporate-toast',
    imageSrc: '/images/editorial/corporate-moment-1.jpg',
    objectPosition: '50% 34%',
    category: 'corporate',
    categoryLabel: 'Corporativos',
    editorialNote: 'Gala institucional · Networking visual',
    href: '/experiencias?cat=corporate&plan=memories',
    posX: 12.5,
    posY: 85.4,
    depthZ: -26,
    entryZ: -1490,
    widthPct: 22.4,
    heightPct: 30.6,
    entryRotation: { x: -54, y: -68, z: 3 },
    restingRotation: { x: -1.6, y: 3.4, z: 0.3 },
    entryScale: 0.5,
    restingScale: 1.0,
    visualOrder: 6,
    delay: 0.13,
    motionIntensity: 1.1,
    tablet: { posX: 14.0, posY: 83.2, widthPct: 22.5, heightPct: 27.0, depthZ: -22 },
    mobile: { posX: 50.0, posY: 73.5, widthPct: 29.5, heightPct: 22.0, depthZ: -18 },
  },
  {
    id: 'baby-shower-heirloom',
    imageSrc: '/images/editorial/baby-shower-moment-1.jpg',
    objectPosition: '50% 50%',
    category: 'baby_shower',
    categoryLabel: 'Baby Shower',
    editorialNote: 'Detalles artesanales · Invitación delicada',
    href: '/experiencias?cat=baby_shower&plan=essential',
    posX: 37.6,
    posY: 84.6,
    depthZ: -74,
    entryZ: -1620,
    widthPct: 20.8,
    heightPct: 30.2,
    entryRotation: { x: -46, y: -28, z: -2 },
    restingRotation: { x: -1.9, y: 1.4, z: -0.4 },
    entryScale: 0.48,
    restingScale: 1.0,
    visualOrder: 3,
    delay: 0.3,
    motionIntensity: 0.86,
    tablet: { posX: 38.2, posY: 83.5, widthPct: 21.5, heightPct: 27.2, depthZ: -58 },
    mobile: null,
  },
  {
    id: 'birthday-soirée-toast',
    imageSrc: '/images/editorial/birthday-moment-1.jpg',
    objectPosition: '50% 38%',
    category: 'birthday',
    categoryLabel: 'Cumpleaños',
    editorialNote: 'Velada íntima · Cámara con marcos de autor',
    href: '/experiencias?cat=birthday&plan=memories',
    posX: 62.4,
    posY: 85.8,
    depthZ: -34,
    entryZ: -1340,
    widthPct: 22.0,
    heightPct: 31.4,
    entryRotation: { x: -52, y: 32, z: 2 },
    restingRotation: { x: -1.4, y: -1.4, z: 0.2 },
    entryScale: 0.52,
    restingScale: 1.0,
    visualOrder: 5,
    delay: 0.2,
    motionIntensity: 1.02,
    tablet: { posX: 62.2, posY: 83.8, widthPct: 21.8, heightPct: 27.6, depthZ: -28 },
    mobile: { posX: 82.5, posY: 73.0, widthPct: 29.5, heightPct: 21.5, depthZ: -40 },
  },
  {
    id: 'graduation-gala-toast',
    imageSrc: '/images/editorial/hero-celebration.jpg',
    objectPosition: '50% 35%',
    category: 'graduation',
    categoryLabel: 'Graduaciones',
    editorialNote: 'Brindis de honor · Experiencia Celebra',
    href: '/experiencias?cat=graduation&plan=experience',
    posX: 87.6,
    posY: 84.6,
    depthZ: -92,
    entryZ: -1710,
    widthPct: 21.8,
    heightPct: 30.8,
    entryRotation: { x: -48, y: 66, z: -3 },
    restingRotation: { x: -2.0, y: -3.8, z: -0.4 },
    entryScale: 0.47,
    restingScale: 1.0,
    visualOrder: 2,
    delay: 0.32,
    motionIntensity: 0.84,
    tablet: { posX: 86.2, posY: 83.2, widthPct: 22.2, heightPct: 27.0, depthZ: -70 },
    mobile: null,
  },
] as const;

export const IMMERSIVE_CATEGORY_SHORTCUTS: ReadonlyArray<{
  id: CelebrationCategoryId;
  label: string;
  href: string;
}> = [
  {
    id: 'wedding',
    label: 'Bodas',
    href: appendReturnTo(DEMO_CATEGORY_PORTAL_ROUTES.wedding, HOME_SECTION_ROUTES.celebraciones),
  },
  {
    id: 'quinceanera',
    label: 'XV años',
    href: appendReturnTo(DEMO_CATEGORY_PORTAL_ROUTES.quinceanera, HOME_SECTION_ROUTES.celebraciones),
  },
  {
    id: 'birthday',
    label: 'Cumpleaños',
    href: appendReturnTo(DEMO_CATEGORY_PORTAL_ROUTES.birthday, HOME_SECTION_ROUTES.celebraciones),
  },
  {
    id: 'baby_shower',
    label: 'Baby Shower',
    href: appendReturnTo(DEMO_CATEGORY_PORTAL_ROUTES.baby_shower, HOME_SECTION_ROUTES.celebraciones),
  },
  {
    id: 'graduation',
    label: 'Graduaciones',
    href: appendReturnTo(DEMO_CATEGORY_PORTAL_ROUTES.graduation, HOME_SECTION_ROUTES.celebraciones),
  },
  {
    id: 'corporate',
    label: 'Corporativos',
    href: appendReturnTo(DEMO_CATEGORY_PORTAL_ROUTES.corporate, HOME_SECTION_ROUTES.celebraciones),
  },
];
