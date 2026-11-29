import type { EnabledModules } from '@/types/event.types';

/**
 * Configuración centralizada del dominio público de AUREVIA.
 * Para cambiar a un dominio comercial propio en el futuro, basta con definir
 * VITE_PUBLIC_DOMAIN en Netlify (ej. https://aurevia.co) sin editar componentes.
 */
export function getPublicOrigin(): string {
  const configured = (import.meta.env.VITE_PUBLIC_DOMAIN as string | undefined)?.trim();
  if (configured && (configured.startsWith('https://') || configured.startsWith('http://'))) {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://aurevia-signature-preview.netlify.app';
}

export const RESERVED_SLUGS = new Set([
  'admin',
  'demo',
  'demos',
  'experiencias',
  'boda',
  'xv',
  'cumpleanos',
  'screen',
  'e',
  'privacidad',
  'terminos',
  'login',
  'logout',
  'register',
  'api',
  'assets',
  'images',
  'audio',
  'qr-demo',
  'favicon.svg',
  'robots.txt',
  'sitemap.xml',
  'index.html',
  'app',
  'dashboard',
  'eventos',
  'invitacion',
  'cotizar',
  'precios',
  'contacto',
  'soporte',
]);

export function validatePublicSlug(rawSlug: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = rawSlug
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  if (normalized.length < 3) {
    return {
      valid: false,
      normalized,
      error: 'El enlace debe tener al menos 3 caracteres.',
    };
  }
  if (normalized.length > 64) {
    return {
      valid: false,
      normalized,
      error: 'El enlace no puede superar los 64 caracteres.',
    };
  }
  if (RESERVED_SLUGS.has(normalized)) {
    return {
      valid: false,
      normalized,
      error: `"${normalized}" es un nombre reservado del sistema. Elige otro enlace.`,
    };
  }
  return { valid: true, normalized };
}

export interface EventPlayAccessLinks {
  hasValidSlug: boolean;
  cleanSlug: string;
  publicInvitationUrl: string | null;
  publicPlayUrl: string | null;
  publicRankingUrl: string | null;
  privateClientUrl: string;
  djControlUrl: string | null;
  tvBroadcastUrl: string | null;
  generalLiveScreenUrl: string;
}

/**
 * Servicio centralizado oficial de generación de enlaces de evento y Aurevia Play V2 (Sección 12).
 * Garantiza que cada invitación, portal cliente, consola DJ, TV 16:9 y QR apunten siempre al
 * identificador/slug real del evento actual y nunca a eventos de demostración.
 */
export function buildEventPlayAccessLinks(params: {
  slug: string;
  origin?: string;
  isLocalEvent?: boolean;
  standaloneMode?: boolean;
  playEnabled: boolean;
  tokens?: {
    clientToken?: string;
    djToken?: string;
    tvToken?: string;
  };
}): EventPlayAccessLinks {
  const baseOrigin = (params.origin?.trim() || getPublicOrigin()).replace(/\/+$/, '');
  const cleanSlug = params.slug.trim().replace(/^\/+|\/+$/g, '');
  const hasValidSlug = cleanSlug.length >= 2 && !/[^a-zA-Z0-9_-]/.test(cleanSlug);

  const publicInvitationUrl = params.standaloneMode
    ? null
    : params.isLocalEvent
      ? `${baseOrigin}/local/invitacion/${cleanSlug}`
      : `${baseOrigin}/e/${cleanSlug}`;

  const publicPlayUrl = params.playEnabled ? `${baseOrigin}/play/${cleanSlug}` : null;
  const publicRankingUrl = params.playEnabled
    ? `${baseOrigin}/play/${cleanSlug}?tab=ranking`
    : null;

  const clientQuery = params.tokens?.clientToken
    ? `?k=${encodeURIComponent(params.tokens.clientToken)}`
    : '';
  const djQuery = params.tokens?.djToken
    ? `?dj=${encodeURIComponent(params.tokens.djToken)}`
    : '';
  const tvQuery = params.tokens?.tvToken
    ? `?tv=${encodeURIComponent(params.tokens.tvToken)}`
    : '';

  return {
    hasValidSlug,
    cleanSlug,
    publicInvitationUrl,
    publicPlayUrl,
    publicRankingUrl,
    privateClientUrl: `${baseOrigin}/mi-celebracion/${cleanSlug}${clientQuery}`,
    djControlUrl: params.playEnabled
      ? `${baseOrigin}/play/${cleanSlug}/control${djQuery}`
      : null,
    tvBroadcastUrl: params.playEnabled
      ? `${baseOrigin}/play/${cleanSlug}/tv${tvQuery}`
      : null,
    generalLiveScreenUrl: `${baseOrigin}/screen/${cleanSlug}`,
  };
}

export interface DistributionLinkItem {
  id: string;
  label: string;
  ctaLabel: string;
  description: string;
  path: string;
  fullUrl: string;
  defaultWhatsappMessage: string;
  enabled: boolean;
}

export function buildEventDistributionLinks(
  slug: string,
  enabledModules: EnabledModules,
  honorees: string,
  eventType: string,
  options?: { playV2Enabled?: boolean },
): DistributionLinkItem[] {
  const origin = getPublicOrigin();
  const cleanSlug = slug.trim();
  const base = `${origin}/${cleanSlug}`;
  const playActive =
    options?.playV2Enabled !== undefined ? options.playV2Enabled : false;

  const occasionNoun =
    eventType === 'wedding'
      ? 'nuestra boda'
      : eventType === 'quinceanera'
        ? 'mis XV años'
        : 'mi celebración';

  const items: Array<Omit<DistributionLinkItem, 'fullUrl'>> = [
    {
      id: 'invitation',
      label: 'Invitación Principal',
      ctaLabel: 'Abrir invitación',
      description: 'Enlace principal con portada, historia, mapa, horario y detalles.',
      path: `/${cleanSlug}`,
      defaultWhatsappMessage: `Estás invitado a celebrar ${occasionNoun} (${honorees}). Abre tu invitación y descubre todos los detalles:\n${base}`,
      enabled: true,
    },
    {
      id: 'confirm',
      label: 'Confirmar Asistencia',
      ctaLabel: 'Confirmar mi asistencia',
      description: 'Acceso directo a la confirmación de asistentes y notas alimentarias.',
      path: `/${cleanSlug}/confirmar`,
      defaultWhatsappMessage: `Hola, te compartimos el enlace directo para confirmar tu asistencia a ${occasionNoun} (${honorees}):\n${base}/confirmar`,
      enabled: Boolean(enabledModules.rsvp),
    },
    {
      id: 'table',
      label: 'Consulta de Mesa y Pase QR',
      ctaLabel: 'Encuentra tu mesa',
      description: 'Para que cada invitado ubique su mesa y descargue su pase de entrada.',
      path: `/${cleanSlug}/mesa`,
      defaultWhatsappMessage: `Consulta tu mesa asignada y tu pase QR para ${honorees}:\n${base}/mesa`,
      enabled: Boolean(enabledModules.tables),
    },
    {
      id: 'camera',
      label: 'Cabina Fotográfica (Photo Live)',
      ctaLabel: 'Tomar fotografías con marco',
      description: 'Cámara en vivo con marcos personalizados del evento para compartir al instante.',
      path: `/${cleanSlug}/camara`,
      defaultWhatsappMessage: `CAPTURA. COMPARTE. CELEBRA.\nEscanea o abre este enlace para tomarte fotos con los marcos de ${honorees}:\n${base}/camara`,
      enabled: Boolean(enabledModules.gallery),
    },
    {
      id: 'photos',
      label: 'Fotografías Colaborativas',
      ctaLabel: 'Comparte tus fotografías',
      description: 'Sube las fotos tomadas durante la celebración sin instalar aplicaciones.',
      path: `/${cleanSlug}/fotos`,
      defaultWhatsappMessage: `¡Comparte las fotos que tomes hoy en ${occasionNoun} (${honorees})! Súbelas aquí:\n${base}/fotos`,
      enabled: Boolean(enabledModules.gallery),
    },
    {
      id: 'messages',
      label: 'Libro de Dedicatorias',
      ctaLabel: 'Deja tus buenos deseos',
      description: 'Espacio para escribir mensajes de cariño y firmar en pantalla.',
      path: `/${cleanSlug}/recuerdos`,
      defaultWhatsappMessage: `Déjanos una dedicatoria especial para ${honorees} en nuestro libro digital:\n${base}/recuerdos`,
      enabled: Boolean(enabledModules.guestbook),
    },
    {
      id: 'play',
      label: 'Aurevia Play',
      ctaLabel: 'Entrar a los juegos',
      description: 'Cuatro desafíos. Una celebración. Un campeón.',
      path: `/play/${cleanSlug}`,
      defaultWhatsappMessage: `¡Únete a Aurevia Play en ${honorees}! Cuatro desafíos, una celebración, un campeón:\n${origin}/play/${cleanSlug}`,
      enabled: playActive,
    },
    {
      id: 'ranking',
      label: 'Clasificación y Podio Aurevia Play',
      ctaLabel: 'Ver clasificación',
      description: 'Tabla oficial de posiciones y cuadro de honor de Aurevia Play.',
      path: `/play/${cleanSlug}?tab=ranking`,
      defaultWhatsappMessage: `Consulta la clasificación oficial de Aurevia Play en ${honorees}:\n${origin}/play/${cleanSlug}?tab=ranking`,
      enabled: playActive,
    },
    {
      id: 'album',
      label: 'Álbum Final de Recuerdos',
      ctaLabel: 'Revive nuestros mejores momentos',
      description: 'Galería completa con todas las fotografías aprobadas del evento.',
      path: `/${cleanSlug}/galeria`,
      defaultWhatsappMessage: `Revive los mejores momentos de ${honorees}. Mira el álbum completo de recuerdos aquí:\n${base}/galeria`,
      enabled: Boolean(enabledModules.gallery),
    },
    {
      id: 'screen',
      label: 'Pantalla Gigante del Salón',
      ctaLabel: 'Abrir pantalla gigante',
      description: 'Proyección en vivo para televisor, proyector o pantalla LED.',
      path: `/${cleanSlug}/pantalla`,
      defaultWhatsappMessage: `${base}/pantalla`,
      enabled: Boolean(enabledModules.big_screen),
    },
  ];

  return items.map((item) => ({
    ...item,
    fullUrl: `${origin}${item.path}`,
  }));
}
