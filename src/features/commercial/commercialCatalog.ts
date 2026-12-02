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
    priceCop: 50000,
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
    ogDescription: 'Descubre la invitación digital Aurevia por $50.000 COP, un solo pago sin instalar apps.',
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
    priceCop: 80000,
    commercialTitle: 'Que ningún momento se pierda.',
    commercialDescription:
      'Todo lo de Invita, más Aurevia Social y Aurevia Live para compartir y proyectar recuerdos autorizados.',
    tagline: 'Invitación, confirmación sencilla, Aurevia Social con cámara y marcos, y Aurevia Live.',
    idealFor: 'Ideal para celebraciones que desean reunir cada foto, historia y dedicatoria en vivo.',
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
    ogDescription: 'Invitación, confirmación, Aurevia Social y Aurevia Live por $80.000 COP, un solo pago.',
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
      bigScreen: true,
    },
    benefitHighlights: [
      { title: 'Tu propia cabina de fotografías', description: 'Cada invitado usa su celular como cabina fotográfica con 3 marcos personalizados.', iconKey: 'camera' },
      { title: 'Una galería que crece durante la fiesta', description: 'Las fotos compartidas y autorizadas aparecen dentro de la invitación al instante.', iconKey: 'images' },
      { title: 'Un libro lleno de cariño', description: 'Dedicatorias escritas para conservar las palabras de las personas más importantes.', iconKey: 'heart' },
      { title: 'Firmas que quedarán para siempre', description: 'Libro digital de firmas y buenos deseos.', iconKey: 'pen' },
      { title: 'Todos pueden compartir', description: 'Códigos QR listos para colocar en las mesas y diferentes lugares del salón.', iconKey: 'qr' },
      { title: 'Llévate tus recuerdos', description: 'Descarga las fotografías y dedicatorias autorizadas al finalizar la celebración.', iconKey: 'download' },
    ],
    features: [
      'Todo lo incluido en el plan Invita.',
      'Cabina fotográfica desde el celular con 3 marcos personalizados.',
      'Historias, publicaciones, cámara con marcos y galería privada.',
      'Dedicatorias autorizadas y proyección automática con Aurevia Live.',
      'Hasta 150 invitados y álbum descargable durante 30 días tras el evento.',
    ],
    coveredServiceIds: ['invitation_digital', 'memories_qr', 'guestbook_signatures', 'big_screen_live'],
  },
  experience: {
    code: 'experience',
    displayName: 'Celebra',
    commerciallyVisible: true,
    priceCop: 130000,
    recommended: true,
    commercialTitle: 'Una fiesta donde todos son protagonistas.',
    commercialDescription:
      'Todo lo incluido en Recuerda, más Aurevia Play Individual con cuatro experiencias personalizadas y premiación opcional.',
    tagline: 'Invitación, confirmación, Aurevia Social, Aurevia Live y los cuatro juegos de Aurevia Play.',
    idealFor: 'La experiencia completa para celebraciones donde todos participan y comparten.',
    maxGuests: 200,
    framesIncluded: 5,
    storageGb: 4,
    storageBytes: 4294967296,
    invitationValidityDays: 150,
    galleryDaysAfterEvent: 60,
    deliveryHours: '48 horas hábiles',
    adjustmentRounds: 3,
    demoPath: '/demo/celebra',
    demoEventLabel: 'Los XV de Isabella',
    demoStyleName: 'Royal Fantasy',
    coverImageUrl: '/images/editorial/demo-xv-cover.jpg',
    primaryCtaLabel: 'Prueba una celebración interactiva',
    secondaryCtaLabel: 'Quiero una fiesta diferente',
    ogTitle: 'Aurevia Celebra — Una fiesta donde todos son protagonistas',
    ogDescription: 'Experiencia completa con Invitación, Social, Live y Aurevia Play por $130.000 COP.',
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
    },
    benefitHighlights: [
      { title: '¿Cuánto me conoces?', description: 'Trivia personalizada de diez preguntas sobre los protagonistas.', iconKey: 'sparkles' },
      { title: 'El gran dilema', description: 'Cinco decisiones divertidas con respuestas oficiales de la celebración.', iconKey: 'heart' },
      { title: 'Cuatro momentos', description: 'Retos fotográficos individuales que se conservan con autorización.', iconKey: 'camera' },
      { title: 'El mensaje secreto', description: 'Ordena la frase personalizada y descubre el agradecimiento final.', iconKey: 'trophy' },
    ],
    features: [
      'Todo lo incluido en el plan Recuerda.',
      'Cuatro experiencias individuales: Trivia, El gran dilema, Cuatro momentos y El mensaje secreto.',
      'Resultados oficiales y premiación opcional sin ventajas por velocidad.',
      'Hasta 200 invitados y álbum descargable durante 60 días tras el evento.',
    ],
    coveredServiceIds: [
      'invitation_digital',
      'memories_qr',
      'guestbook_signatures',
      'play_games',
      'big_screen_live',
    ],
  },
  signature: {
    code: 'signature',
    displayName: 'Impresiona',
    commerciallyVisible: false,
    priceCop: 349900,
    commercialTitle: 'Una celebración digna de un gran espectáculo.',
    commercialDescription:
      'Lleva la emoción de tus invitados a la pantalla gigante y transforma tu fiesta en una experiencia audiovisual que todos recordarán.',
    tagline: 'Experiencia total con pantalla gigante sincronizada, mural en vivo y preparación técnica.',
    idealFor: 'Pensado para recepciones con televisor, proyector o pantalla LED en el salón.',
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
    primaryCtaLabel: 'Descubre el espectáculo completo',
    secondaryCtaLabel: 'Quiero una celebración espectacular',
    ogTitle: 'Aurevia Impresiona — Una celebración digna de un gran espectáculo',
    ogDescription: 'Mural fotográfico en pantalla gigante, dedicatorias, premiaciones y 8 marcos personalizados por $349.900 COP.',
    permissions: {
      rsvp: true,
      photoBooth: true,
      liveGallery: true,
      voiceMemories: true,
      guestbook: true,
      tables: true,
      checkIn: true,
      games: true,
      djBooth: true,
      bigScreen: true,
    },
    benefitHighlights: [
      { title: 'Tu celebración en pantalla gigante', description: 'Proyecta fotografías, mensajes, concursos y momentos especiales en tiempo real.', iconKey: 'monitor' },
      { title: 'Un mosaico creado por tus invitados', description: 'Las fotografías autorizadas se incorporan automáticamente al mural durante la fiesta.', iconKey: 'images' },
      { title: 'Dedicatorias que todos podrán disfrutar', description: 'Presenta mensajes especiales y audios seleccionados en el momento indicado.', iconKey: 'heart' },
      { title: 'Premiaciones como un gran espectáculo', description: 'Revela ganadores, ruleta y clasificación de mesas con animaciones de gala.', iconKey: 'trophy' },
      { title: 'Una entrada especial para la hora loca', description: 'Cuenta regresiva audiovisual configurable para encender la fiesta.', iconKey: 'clock' },
      { title: 'El control de toda la experiencia', description: 'Escenas diseñadas para cada momento con control total del responsable del evento.', iconKey: 'film' },
      { title: 'Preparación antes del gran día', description: 'Sesión virtual de prueba previa para asegurar que todo funcione perfecto.', iconKey: 'sparkles' },
    ],
    features: [
      'Todo lo incluido en el plan Celebra (con 8 marcos personalizados).',
      'Pantalla gigante sincronizada con mosaico fotográfico y escenas combinadas.',
      'Dedicatorias, premiaciones, cuenta regresiva de hora loca y audios bajo control.',
      'Una sesión virtual de preparación técnica previa al evento.',
      'Hasta 300 invitados y álbum descargable durante 90 días tras el evento.',
    ],
    coveredServiceIds: [
      'invitation_digital',
      'memories_qr',
      'guestbook_signatures',
      'tables_checkin',
      'play_games',
      'dj_booth',
      'big_screen_live',
    ],
  },
};

/** Identificadores internos de los tres planes vigentes; mantenerlos estables para contratos existentes. */
export const PUBLIC_PLAN_CODES: PlanCode[] = ['essential', 'memories', 'experience'];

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
    priceCop: 50000,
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
    id: 'extra_validity_30d',
    name: 'Vigencia adicional (+30 días)',
    description: 'Extiende por 30 días extra el acceso a la galería y recuerdos.',
    priceCop: 24900,
    requires: ['memories_qr'],
    dependencyHint: 'Disponible al incluir Fotografías colaborativas QR.',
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
];

export const COMPARISON_ROWS: Array<{ label: string; invita: string; recuerda: string; celebra: string }> = [
  { label: 'Invitación digital, confirmación sencilla y Mi celebración', invita: 'Incluido', recuerda: 'Incluido', celebra: 'Incluido' },
  { label: 'Aurevia Social: fotografías, historias y dedicatorias', invita: '—', recuerda: 'Incluido', celebra: 'Incluido' },
  { label: 'Aurevia Live: proyección automática de recuerdos autorizados', invita: '—', recuerda: 'Incluido', celebra: 'Incluido' },
  { label: 'Aurevia Play: cuatro experiencias individuales', invita: '—', recuerda: '—', celebra: 'Incluido' },
];