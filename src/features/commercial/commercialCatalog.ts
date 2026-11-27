/**
 * Catálogo comercial reestructurado de AUREVIA.
 * - Mantiene compatibilidad con los códigos de paquete en Supabase (essential, memories, experience, signature)
 *   para no romper contratos ni órdenes existentes.
 * - Define servicios independientes contratables sin invitación digital, validación de dependencias,
 *   recomendación automática de paquete más económico y gestión de promociones autorizadas.
 */

export type PlanCode = 'essential' | 'memories' | 'experience' | 'signature';

export interface StructuredPlanSpec {
  code: PlanCode;
  displayName: string;
  priceCop: number;
  recommended?: boolean;
  tagline: string;
  idealFor: string;
  maxGuests: number;
  storageGb: number;
  storageBytes: number;
  invitationValidityDays: number;
  galleryDaysAfterEvent: number;
  deliveryHours: string;
  adjustmentRounds: number;
  features: string[];
  coveredServiceIds: string[];
}

export const RESTRUCTURED_PLANS: Record<PlanCode, StructuredPlanSpec> = {
  essential: {
    code: 'essential',
    displayName: 'Invita',
    priceCop: 49900,
    tagline: 'Tu invitación digital elegante con música, animaciones y confirmaciones.',
    idealFor: 'Ideal para celebraciones donde buscas invitar con estilo y confirmar asistencia fácil.',
    maxGuests: 100,
    storageGb: 0.25,
    storageBytes: 262144000,
    invitationValidityDays: 90,
    galleryDaysAfterEvent: 0,
    deliveryHours: '24 a 48 horas hábiles',
    adjustmentRounds: 2,
    features: [
      'Invitación digital personalizada con tu historia y fotografías.',
      'Música ambiental opcional y animaciones suaves de apertura.',
      'Confirmación de asistencia por familia desde WhatsApp.',
      'Ubicación directa en Google Maps y Waze.',
      'Hasta 100 invitados y 2 rondas de ajustes incluidas.',
    ],
    coveredServiceIds: ['invitation_digital'],
  },
  memories: {
    code: 'memories',
    displayName: 'Recuerda',
    priceCop: 119900,
    tagline: 'Invitación completa más fotografías compartidas por tus invitados y dedicatorias.',
    idealFor: 'Ideal para familias que desean reunir todas las fotos y mensajes en un solo álbum.',
    maxGuests: 150,
    storageGb: 2,
    storageBytes: 2147483648,
    invitationValidityDays: 120,
    galleryDaysAfterEvent: 30,
    deliveryHours: '24 a 48 horas hábiles',
    adjustmentRounds: 2,
    features: [
      'Todo lo incluido en el plan Invita.',
      'Fotografías colaborativas desde el celular con códigos QR por mesa.',
      'Libro de dedicatorias con mensajes y firmas táctiles.',
      'Tarjetas QR listas para imprimir y colocar en el salón.',
      'Álbum completo descargable para conservar en familia.',
      'Hasta 150 invitados, 2 GB y 30 días de galería después del evento.',
    ],
    coveredServiceIds: ['invitation_digital', 'memories_qr', 'guestbook_signatures'],
  },
  experience: {
    code: 'experience',
    displayName: 'Celebra',
    priceCop: 199900,
    recommended: true,
    tagline: 'Suma organización de mesas, control de ingreso, todos los juegos y cabina DJ.',
    idealFor: 'La opción equilibrada para fiestas dinámicas donde todas las mesas participan.',
    maxGuests: 200,
    storageGb: 4,
    storageBytes: 4294967296,
    invitationValidityDays: 150,
    galleryDaysAfterEvent: 60,
    deliveryHours: '48 horas hábiles',
    adjustmentRounds: 3,
    features: [
      'Todo lo incluido en el plan Recuerda.',
      'Organización de mesas y control ágil de ingreso con código QR.',
      'Todos los juegos: preguntas, bingo de fotos, ruleta, botón rápido y búsqueda QR.',
      'Cabina DJ para pedir canciones y votar por las favoritas.',
      'Tabla de clasificación y competencia por mesas en vivo.',
      'Hasta 200 invitados, 4 GB y 60 días de galería después del evento.',
    ],
    coveredServiceIds: [
      'invitation_digital',
      'memories_qr',
      'guestbook_signatures',
      'tables_checkin',
      'play_games',
      'dj_booth',
    ],
  },
  signature: {
    code: 'signature',
    displayName: 'Impresiona',
    priceCop: 349900,
    tagline: 'Experiencia total con pantalla gigante, director digital y preparación técnica.',
    idealFor: 'Pensado para recepciones con televisor, proyector o pantalla LED en el salón.',
    maxGuests: 300,
    storageGb: 8,
    storageBytes: 8589934592,
    invitationValidityDays: 180,
    galleryDaysAfterEvent: 90,
    deliveryHours: '48 a 72 horas hábiles',
    adjustmentRounds: 3,
    features: [
      'Todo lo incluido en el plan Celebra.',
      'Pantalla gigante sincronizada con mosaico fotográfico en vivo.',
      'Director digital para controlar escenas audiovisuales, premiaciones y cuenta regresiva.',
      'Una sesión virtual de preparación técnica previa al evento.',
      'Hasta 300 invitados, 8 GB y 90 días de galería después del evento.',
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
    priceCop: 49900,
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
    priceCop: 49900,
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
    priceCop: 129900,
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

  const ordered: PlanCode[] = ['essential', 'memories', 'experience', 'signature'];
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

export const COMPARISON_ROWS: Array<{
  label: string;
  invita: string;
  recuerda: string;
  celebra: string;
  impresiona: string;
}> = [
  {
    label: 'Invitación digital, música y confirmaciones',
    invita: 'Incluido',
    recuerda: 'Incluido',
    celebra: 'Incluido',
    impresiona: 'Incluido',
  },
  {
    label: 'Rondas de ajustes de diseño',
    invita: '2 rondas',
    recuerda: '2 rondas',
    celebra: '3 rondas',
    impresiona: '3 rondas',
  },
  {
    label: 'Capacidad de invitados',
    invita: 'Hasta 100',
    recuerda: 'Hasta 150',
    celebra: 'Hasta 200',
    impresiona: 'Hasta 300',
  },
  {
    label: 'Fotografías QR, dedicatorias y álbum descargable',
    invita: '—',
    recuerda: 'Incluido',
    celebra: 'Incluido',
    impresiona: 'Incluido',
  },
  {
    label: 'Almacenamiento de fotografías',
    invita: 'Portada',
    recuerda: '2 GB',
    celebra: '4 GB',
    impresiona: '8 GB',
  },
  {
    label: 'Galería disponible después del evento',
    invita: '—',
    recuerda: '30 días',
    celebra: '60 días',
    impresiona: '90 días',
  },
  {
    label: 'Organización de mesas y control de ingreso QR',
    invita: '—',
    recuerda: '—',
    celebra: 'Incluido',
    impresiona: 'Incluido',
  },
  {
    label: 'Todos los juegos, cabina DJ y clasificación',
    invita: '—',
    recuerda: '—',
    celebra: 'Incluido',
    impresiona: 'Incluido',
  },
  {
    label: 'Pantalla gigante, mosaico y director digital',
    invita: '—',
    recuerda: '—',
    celebra: '—',
    impresiona: 'Incluido',
  },
  {
    label: 'Sesión de preparación técnica',
    invita: '—',
    recuerda: '—',
    celebra: '—',
    impresiona: '1 sesión',
  },
];
