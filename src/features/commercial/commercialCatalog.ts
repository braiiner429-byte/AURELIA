/**
 * Catálogo comercial reestructurado de AUREVIA.
 * - Mantiene compatibilidad con los códigos de paquete en Supabase (essential, memories, experience, signature)
 *   para no romper contratos ni órdenes existentes.
 * - Define servicios independientes contratables sin invitación digital, validación de dependencias,
 *   recomendación automática de paquete más económico y gestión de promociones autorizadas.
 */

export type PlanCode = 'essential' | 'memories' | 'experience' | 'signature';

export interface PlanPermissions {
  rsvp: boolean;
  photoBooth: boolean;
  liveGallery: boolean;
  voiceMemories: boolean;
  guestbook: boolean;
  tables: boolean;
  checkIn: boolean;
  games: boolean;
  djBooth: boolean;
  bigScreen: boolean;
  film?: boolean;
}

export interface PlanBenefitHighlight {
  title: string;
  description: string;
  iconKey:
    | 'sparkles'
    | 'music'
    | 'palette'
    | 'map'
    | 'check'
    | 'clock'
    | 'camera'
    | 'images'
    | 'mic'
    | 'heart'
    | 'pen'
    | 'qr'
    | 'download'
    | 'table'
    | 'trophy'
    | 'zap'
    | 'compass'
    | 'disc'
    | 'monitor'
    | 'film';
}

export interface StructuredPlanSpec {
  code: PlanCode;
  displayName: string;
  /** Los códigos históricos pueden conservarse internamente sin aparecer en la oferta pública. */
  commerciallyVisible: boolean;
  priceCop: number;
  /** True cuando el precio oficial está pendiente de confirmación comercial (no mostrar cifras inventadas). */
  pricePending?: boolean;
  /** Etiqueta pública cuando el precio está pendiente de confirmación. */
  priceDisplayLabel?: string;
  recommended?: boolean;
  commercialTitle: string;
  commercialDescription: string;
  tagline: string;
  idealFor: string;
  maxGuests: number;
  framesIncluded: number;
  storageGb: number;
  storageBytes: number;
  invitationValidityDays: number;
  galleryDaysAfterEvent: number;
  deliveryHours: string;
  adjustmentRounds: number;
  demoPath: string;
  demoScreenPath?: string;
  demoEventLabel: string;
  demoStyleName: string;
  coverImageUrl: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  ogTitle: string;
  ogDescription: string;
  permissions: PlanPermissions;
  benefitHighlights: PlanBenefitHighlight[];
  features: string[];
  coveredServiceIds: string[];
}

export const RESTRUCTURED_PLANS: Record<PlanCode, StructuredPlanSpec> = {
  essential: {
    code: 'essential',
    displayName: 'Invita',
    commerciallyVisible: true,
    priceCop: 60000,
    pricePending: false,
    commercialTitle: 'Enamora desde la primera invitación.',
    commercialDescription:
      'Sorprende a tus invitados con una invitación digital personalizada, elegante y lista para abrir desde cualquier celular.',
    tagline: 'Invitación digital personalizada con fotografía, fecha, ubicación e itinerario.',
    idealFor: 'Ideal para celebraciones donde buscas invitar con estilo sin módulos adicionales.',
    maxGuests: 100,
    framesIncluded: 0,
    storageGb: 0.25,
    storageBytes: 262144000,
    invitationValidityDays: 90,
    galleryDaysAfterEvent: 0,
    deliveryHours: '24 a 48 horas hábiles',
    adjustmentRounds: 2,
    demoPath: '/demo/invita',
    demoEventLabel: 'Los XV de Isabella',
    demoStyleName: 'Aurevia XV Glam',
    coverImageUrl: '/images/demo/xv-glam-portrait.jpg',
    primaryCtaLabel: 'Ver mi invitación de ejemplo',
    secondaryCtaLabel: 'Quiero mi invitación',
    ogTitle: 'Aurevia Invita — Una invitación que enamora',
    ogDescription: 'Descubre la invitación digital Aurevia por $60.000 COP, un solo pago sin instalar apps.',
    permissions: {
      rsvp: true,
      photoBooth: false,
      liveGallery: false,
      voiceMemories: false,
      guestbook: false,
      tables: false,
      checkIn: false,
      games: false,
      djBooth: false,
      bigScreen: false,
      film: false,
    },
    benefitHighlights: [
      { title: 'Una apertura que sorprende', description: 'Una entrada animada y personalizada que convierte la apertura de la invitación en un momento especial.', iconKey: 'sparkles' },
      { title: 'Tu canción especial', description: 'Música autorizada que acompaña la historia de tu celebración.', iconKey: 'music' },
      { title: 'Diseñada especialmente para ti', description: 'Fotografías, nombres, colores, tipografías y detalles personalizados.', iconKey: 'palette' },
      { title: 'Que nadie se pierda', description: 'Ubicación de ceremonia y recepción, mapas, horarios y direcciones fáciles de consultar.', iconKey: 'map' },
      { title: 'Confirma quién te acompañará', description: 'Confirmación sencilla Sí o No, con acompañantes cuando estén permitidos.', iconKey: 'check' },
      { title: 'La emoción de la espera', description: 'Cuenta regresiva en tiempo real hasta el gran día.', iconKey: 'clock' },
      { title: 'Todos los detalles importantes', description: 'Cronograma, vestuario, regalos, padres, padrinos y recomendaciones para los invitados.', iconKey: 'heart' },
    ],
    features: [
      'Apertura cinematográfica con sobre y sello personalizado.',
      'Música de bienvenida y fotografías distribuidas con elegancia.',
      'Ceremonia y recepción independientes con Google Maps y Waze.',
      'Confirmación sencilla Sí o No, con listado de respuestas y acompañantes según configuración.',
      'Portal privado Mi celebración para consultar las respuestas.',
      'Hasta 100 invitados y 2 rondas de ajustes incluidas.',
    ],
    coveredServiceIds: ['invitation_digital'],
  },
  memories: {
    code: 'memories',
    displayName: 'Recuerda',
    commerciallyVisible: true,
    priceCop: 120000,
    pricePending: false,
    commercialTitle: 'Que ningún momento se pierda.',
    commercialDescription:
      'Todo lo de Invita, más Aurevia Social con códigos QR en las mesas, captura y publicación de fotografías y entrega de recuerdos después de la celebración.',
    tagline: 'Invitación, confirmación, Aurevia Social con QR en mesas y entrega de fotografías postevento.',
    idealFor: 'Ideal para celebraciones que desean reunir cada foto, historia y dedicatoria de sus invitados.',
    maxGuests: 150,
    framesIncluded: 3,
    storageGb: 2,
    storageBytes: 2147483648,
    invitationValidityDays: 120,
    galleryDaysAfterEvent: 30,
    deliveryHours: '24 a 48 horas hábiles',
    adjustmentRounds: 2,
    demoPath: '/demo/recuerda',
    demoEventLabel: 'Boda de Valeria y Alejandro',
    demoStyleName: 'Romantic Cinema',
    coverImageUrl: '/images/editorial/demo-wedding-cover.jpg',
    primaryCtaLabel: 'Descubre cómo guardar tus recuerdos',
    secondaryCtaLabel: 'Quiero guardar cada momento',
    ogTitle: 'Aurevia Recuerda — Que ningún momento se pierda',
    ogDescription: 'Invitación, confirmación, Aurevia Social con QR en mesas y entrega de fotografías por $120.000 COP.',
    permissions: {
      rsvp: true,
      photoBooth: true,
      liveGallery: true,
      voiceMemories: true,
      guestbook: true,
      tables: false,
      checkIn: false,
      games: false,
      djBooth: false,
      bigScreen: false,
      film: false,
    },
    benefitHighlights: [
      { title: 'Tu propia cabina de fotografías', description: 'Cada invitado usa su celular con 3 marcos personalizados dentro de Aurevia Social.', iconKey: 'camera' },
      { title: 'Una galería que crece durante la fiesta', description: 'Las fotos compartidas y autorizadas aparecen en la red social privada de tu celebración.', iconKey: 'images' },
      { title: 'Un libro lleno de cariño', description: 'Dedicatorias escritas para conservar las palabras de las personas más importantes.', iconKey: 'heart' },
      { title: 'Acceso rápido mediante QR en mesas', description: 'Códigos QR listos para ubicar en las mesas y diferentes lugares del salón.', iconKey: 'qr' },
      { title: 'Entrega de fotografías postevento', description: 'Descarga y conserva todas las fotografías y dedicatorias recopiladas tras la celebración.', iconKey: 'download' },
    ],
    features: [
      'Todas las funcionalidades del plan Invita.',
      'Aurevia Social: historias, publicaciones, cámara con 3 marcos personalizados y dedicatorias.',
      'Acceso de invitados mediante códigos QR ubicados en las mesas.',
      'Entrega de las fotografías recopiladas después de la celebración (álbum descargable por 30 días).',
      'Hasta 150 invitados y 2 GB privados (no incluye Aurevia Play, Aurevia Live ni Aurevia Film).',
    ],
    coveredServiceIds: ['invitation_digital', 'memories_qr', 'guestbook_signatures'],
  },
  experience: {
    code: 'experience',
    displayName: 'Celebra',
    commerciallyVisible: true,
    priceCop: 0,
    pricePending: true,
    priceDisplayLabel: 'Precio por confirmar',
    recommended: true,
    commercialTitle: 'Cuando las luces se apagan, los recuerdos permanecen.',
    commercialDescription:
      'Todo lo incluido en Recuerda, más Aurevia Play con juegos interactivos, Aurevia Live en pantalla gigante y Aurevia Film: después de la celebración, recibe un video personalizado elaborado con las fotografías y momentos compartidos por tus invitados, para volver a vivir y compartir ese día especial.',
    tagline: 'Invitación, Aurevia Social, Aurevia Play, Aurevia Live, entrega de fotografías y video recordatorio Aurevia Film.',
    idealFor: 'La experiencia completa para celebraciones donde todos participan en vivo y conservan un video recordatorio postevento.',
    maxGuests: 200,
    framesIncluded: 5,
    storageGb: 4,
    storageBytes: 4294967296,
    invitationValidityDays: 150,
    galleryDaysAfterEvent: 60,
    deliveryHours: '48 horas hábiles',
    adjustmentRounds: 3,
    demoPath: '/demo/celebra',
    demoScreenPath: '/xv/pantalla',
    demoEventLabel: 'Los XV de Isabella',
    demoStyleName: 'Royal Fantasy',
    coverImageUrl: '/images/editorial/demo-xv-cover.jpg',
    primaryCtaLabel: 'Prueba una celebración interactiva',
    secondaryCtaLabel: 'Cotizar plan Celebra',
    ogTitle: 'Aurevia Celebra — Social, Play, Live y Aurevia Film',
    ogDescription: 'Experiencia completa con Invitación, Aurevia Social, Aurevia Play, Aurevia Live y video recordatorio Aurevia Film entregado después del evento.',
    permissions: {
      rsvp: true,
      photoBooth: true,
      liveGallery: true,
      voiceMemories: true,
      guestbook: true,
      tables: false,
      checkIn: false,
      games: true,
      djBooth: false,
      bigScreen: true,
      film: true,
    },
    benefitHighlights: [
      { title: 'Aurevia Film · Video recordatorio', description: 'Después de la celebración, recibe un video personalizado elaborado con las fotografías y momentos compartidos por tus invitados, para volver a vivir y compartir ese día especial.', iconKey: 'film' },
      { title: 'Aurevia Social y QR en mesas', description: 'Fotografías, historias y dedicatorias compartidas por tus invitados desde su celular.', iconKey: 'camera' },
      { title: 'Aurevia Play: 4 juegos interactivos', description: 'Trivia, El gran dilema, Cuatro momentos y El mensaje secreto con clasificación oficial.', iconKey: 'trophy' },
      { title: 'Aurevia Live en tiempo real', description: 'Proyección automática en pantalla gigante de fotografías, dedicatorias y resultados.', iconKey: 'monitor' },
      { title: 'Entrega de fotografías postevento', description: '5 marcos personalizados, 4 GB privados y descarga de recuerdos durante 60 días.', iconKey: 'download' },
    ],
    features: [
      'Todo lo incluido en el plan Recuerda (invitación, confirmación, Aurevia Social y QR en mesas).',
      'Aurevia Film: video recordatorio personalizado elaborado con las fotografías y momentos compartidos, entregado después de la celebración.',
      'Aurevia Play: cuatro juegos interactivos personalizados desde el celular.',
      'Aurevia Live: proyección en tiempo real en la pantalla del salón.',
      'Entrega de las fotografías recopiladas después de la celebración (60 días · hasta 200 invitados).',
    ],
    coveredServiceIds: [
      'invitation_digital',
      'memories_qr',
      'guestbook_signatures',
      'play_games',
      'big_screen_live',
      'aurevia_film',
    ],
  },
  signature: {
    code: 'signature',
    displayName: 'Impresiona (histórico)',
    commerciallyVisible: false,
    priceCop: 0,
    pricePending: true,
    priceDisplayLabel: 'Precio por confirmar',
    commercialTitle: 'La experiencia total que se convierte en película.',
    commercialDescription:
      'Todo lo incluido en Celebra —Aurevia Social, Play y Live— más Aurevia Film: la elaboración y entrega posterior al evento de un video personalizado con los mejores momentos de tu celebración.',
    tagline: 'Experiencia total con Social, Play, Live, entrega de fotografías y video recordatorio Aurevia Film.',
    idealFor: 'Pensado para celebraciones inolvidables que desean conservar además un video recordatorio editado para guardar y compartir.',
    maxGuests: 300,
    framesIncluded: 8,
    storageGb: 8,
    storageBytes: 8589934592,
    invitationValidityDays: 180,
    galleryDaysAfterEvent: 90,
    deliveryHours: '48 a 72 horas hábiles',
    adjustmentRounds: 3,
    demoPath: '/demo/impresiona',
    demoScreenPath: '/demo/impresiona/pantalla',
    demoEventLabel: 'Golden Night — 40 años',
    demoStyleName: 'Golden Night',
    coverImageUrl: '/images/editorial/demo-birthday-cover.jpg',
    primaryCtaLabel: 'Descubre la experiencia Impresiona',
    secondaryCtaLabel: 'Cotizar plan Impresiona',
    ogTitle: 'Aurevia Impresiona — Social, Play, Live y Aurevia Film',
    ogDescription: 'La experiencia completa de Aurevia con Social, Play, Live, entrega de fotografías y video personalizado Aurevia Film.',
    permissions: {
      rsvp: true,
      photoBooth: true,
      liveGallery: true,
      voiceMemories: true,
      guestbook: true,
      tables: false,
      checkIn: false,
      games: true,
      djBooth: false,
      bigScreen: true,
      film: true,
    },
    benefitHighlights: [
      { title: 'Aurevia Film · Video recordatorio', description: 'Elaboración y entrega posterior al evento de un video personalizado con las fotografías y momentos especiales, listo para guardar y compartir.', iconKey: 'film' },
      { title: 'Aurevia Social · 8 marcos privados', description: 'Red social privada con acceso por QR en mesas, historias, cámara con marcos y dedicatorias.', iconKey: 'camera' },
      { title: 'Aurevia Play y Aurevia Live', description: 'Los cuatro juegos interactivos y proyección en tiempo real en la pantalla gigante del salón.', iconKey: 'monitor' },
      { title: 'Entrega completa de fotografías', description: 'Hasta 300 invitados, 8 GB de almacenamiento y archivo fotográfico descargable por 90 días.', iconKey: 'download' },
    ],
    features: [
      'Todo lo incluido en el plan Celebra (Aurevia Social, Aurevia Play y Aurevia Live).',
      'Aurevia Film: elaboración y entrega posterior al evento de un video personalizado con las fotografías y momentos especiales.',
      'Video listo para guardar y compartir con tus invitados tras la producción postevento.',
      '8 marcos personalizados, 8 GB privados y entrega de fotografías durante 90 días.',
      'Hasta 300 invitados y 3 rondas de ajustes en la invitación.',
    ],
    coveredServiceIds: [
      'invitation_digital',
      'memories_qr',
      'guestbook_signatures',
      'play_games',
      'big_screen_live',
      'aurevia_film',
    ],
  },
};

/** Identificadores oficiales de los tres planes vigentes; `signature` permanece internamente para compatibilidad con eventos históricos. */
export const PUBLIC_PLAN_CODES: PlanCode[] = ['essential', 'memories', 'experience'];

export function formatPlanPriceLabel(
  plan: Pick<StructuredPlanSpec, 'priceCop' | 'pricePending' | 'priceDisplayLabel'>,
  overrideCop?: number,
): string {
  const effectiveCop = typeof overrideCop === 'number' && overrideCop > 0 ? overrideCop : plan.priceCop;
  if (plan.pricePending && !(typeof overrideCop === 'number' && overrideCop > 0)) {
    return plan.priceDisplayLabel ?? 'Precio por confirmar';
  }
  if (!effectiveCop || effectiveCop <= 0) {
    return plan.priceDisplayLabel ?? 'Precio por confirmar';
  }
  return `${new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(effectiveCop)} COP`;
}

export interface IndependentServiceItem {
  id: string;
  name: string;
  description: string;
  priceCop: number;
  requires?: string[];
  dependencyHint?: string;
  isAddonOnly?: boolean;
}

export const DEFAULT_INDEPENDENT_SERVICES: IndependentServiceItem[] = [
  {
    id: 'invitation_digital',
    name: 'Invitación digital y confirmación',
    description: 'Portada personalizada, música, ubicación y confirmación por WhatsApp (hasta 100 invitados).',
    priceCop: 60000,
  },
  {
    id: 'memories_qr',
    name: 'Fotografías colaborativas QR',
    description: 'Tus invitados suben fotos con QR por mesa y descargas el álbum (incluye 2 GB y 30 días).',
    priceCop: 69900,
  },
  {
    id: 'guestbook_signatures',
    name: 'Libro de dedicatorias y firmas',
    description: 'Mensajes de cariño y firma en pantalla con revisión previa del anfitrión.',
    priceCop: 34900,
  },
  {
    id: 'tables_checkin',
    name: 'Organización de mesas y control QR',
    description: 'Asignación de mesas y pases QR para agilizar la entrada en recepción.',
    priceCop: 45000,
  },
  {
    id: 'play_games',
    name: 'Juegos interactivos y clasificación',
    description: 'Preguntas sobre los homenajeados, bingo fotográfico, ruleta y competencia por mesas.',
    priceCop: 79900,
  },
  {
    id: 'dj_booth',
    name: 'Cabina DJ interactiva',
    description: 'Solicitudes de canciones y votación en vivo desde el celular.',
    priceCop: 44900,
  },
  {
    id: 'big_screen_live',
    name: 'Pantalla gigante y director digital',
    description: 'Mosaico de fotos, dedicatorias, premiaciones y cuenta regresiva proyectados en salón.',
    priceCop: 80000,
    requires: ['memories_qr', 'play_games'],
    dependencyHint: 'Requiere al menos Fotografías QR o Juegos interactivos para proyectar contenido en vivo.',
  },
  {
    id: 'extra_storage_2gb',
    name: 'Almacenamiento adicional (+2 GB)',
    description: 'Amplía el espacio disponible para fotografías en alta calidad.',
    priceCop: 29900,
    requires: ['memories_qr'],
    dependencyHint: 'Disponible al incluir Fotografías colaborativas QR.',
    isAddonOnly: true,
  },
  {
    id: 'aurevia_film',
    name: 'Aurevia Film · Video recordatorio postevento',
    description: 'Elaboración y entrega posterior al evento de un video personalizado con las fotografías y momentos especiales, listo para guardar y compartir (exclusivo del plan Impresiona).',
    priceCop: 0,
    requires: ['memories_qr'],
    dependencyHint: 'Servicio exclusivo del plan Impresiona · Producción audiovisual postevento.',
    isAddonOnly: true,
  },
];

export interface CommercialPromotion {
  id: string;
  code: string;
  title: string;
  discountType: 'percent' | 'fixed_cop';
  discountValue: number;
  validFrom: string;
  validUntil: string;
  maxUses: number;
  currentUses: number;
  extraBenefit: string;
  /** Nunca se aplica automáticamente sin autorización explícita del administrador */
  authorized: boolean;
}

const SERVICES_STORAGE_KEY = 'aurevia_commercial_services_v1';
const PROMOS_STORAGE_KEY = 'aurevia_commercial_promos_v1';

export function loadConfigurableServices(): IndependentServiceItem[] {
  if (typeof window === 'undefined') return DEFAULT_INDEPENDENT_SERVICES;
  try {
    const raw = window.localStorage.getItem(SERVICES_STORAGE_KEY);
    if (!raw) return DEFAULT_INDEPENDENT_SERVICES;
    const parsed = JSON.parse(raw) as IndependentServiceItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_INDEPENDENT_SERVICES;
  } catch {
    return DEFAULT_INDEPENDENT_SERVICES;
  }
}

export function saveConfigurableServices(items: IndependentServiceItem[]): void {
  try {
    window.localStorage.setItem(SERVICES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function loadPromotions(): CommercialPromotion[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PROMOS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CommercialPromotion[]) : [];
  } catch {
    return [];
  }
}

export function savePromotions(promos: CommercialPromotion[]): void {
  try {
    window.localStorage.setItem(PROMOS_STORAGE_KEY, JSON.stringify(promos));
  } catch {
    // ignore
  }
}

/**
 * Valida dependencias entre servicios seleccionados independientemente.
 */
export function validateServiceDependencies(
  selectedIds: string[],
  services: IndependentServiceItem[],
): { valid: boolean; warnings: string[] } {
  const set = new Set(selectedIds);
  const warnings: string[] = [];

  if (set.has('big_screen_live') && !set.has('memories_qr') && !set.has('play_games')) {
    warnings.push(
      'Pantalla gigante requiere Fotografías QR o Juegos interactivos para mostrar contenido en vivo.',
    );
  }
  for (const id of ['extra_storage_2gb', 'extra_validity_30d']) {
    if (set.has(id) && !set.has('memories_qr')) {
      const item = services.find((s) => s.id === id);
      warnings.push(item?.dependencyHint || 'Este complemento requiere Fotografías QR.');
    }
  }

  return { valid: warnings.length === 0, warnings };
}

/**
 * Si un paquete existente cubre todas las funcionalidades elegidas por un precio inferior,
 * devuelve ese paquete como recomendación automática de ahorro.
 */
export function findBetterPackageRecommendation(
  selectedServiceIds: string[],
  customTotalCop: number,
  planPricesOverride?: Partial<Record<PlanCode, number>>,
): {
  plan: StructuredPlanSpec;
  effectivePriceCop: number;
  savingsCop: number;
} | null {
  const coreSelected = selectedServiceIds.filter(
    (id) => id !== 'extra_storage_2gb' && id !== 'extra_validity_30d',
  );
  if (coreSelected.length === 0) return null;

  const ordered: PlanCode[] = PUBLIC_PLAN_CODES;
  for (const code of ordered) {
    const plan = RESTRUCTURED_PLANS[code];
    const coversAll = coreSelected.every((id) => plan.coveredServiceIds.includes(id));
    if (!coversAll) continue;
    const effectivePrice = planPricesOverride?.[code] ?? plan.priceCop;
    if (effectivePrice <= 0) continue;
    if (effectivePrice <= customTotalCop) {
      return {
        plan,
        effectivePriceCop: effectivePrice,
        savingsCop: customTotalCop - effectivePrice,
      };
    }
  }
  return null;
}

export const COMMERCIAL_EXCLUSIONS = [
  'No incluye alquiler de televisores, proyectores ni pantallas LED físicas.',
  'No incluye DJ presencial, sonido físico, impresiones en papel ni operadores en sitio.',
  'Requiere conexión a internet estable en el salón y celulares para funciones en vivo.',
  'Aurevia Film (plan Impresiona) se produce y entrega posteriormente al evento; no es una entrega inmediata durante la fiesta.',
];

export const COMPARISON_ROWS: Array<{
  label: string;
  invita: string;
  recuerda: string;
  celebra: string;
  impresiona: string;
}> = [
  {
    label: 'Invitación digital, confirmación sencilla y Mi celebración',
    invita: 'Incluido',
    recuerda: 'Incluido',
    celebra: 'Incluido',
    impresiona: 'Incluido',
  },
  {
    label: 'Aurevia Social (QR en mesas, fotos, marcos y entrega postevento)',
    invita: '—',
    recuerda: 'Incluido',
    celebra: 'Incluido',
    impresiona: 'Incluido',
  },
  {
    label: 'Aurevia Play (4 juegos interactivos en vivo)',
    invita: '—',
    recuerda: '—',
    celebra: 'Incluido',
    impresiona: 'Incluido',
  },
  {
    label: 'Aurevia Live (proyección en tiempo real en pantalla del salón)',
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
];