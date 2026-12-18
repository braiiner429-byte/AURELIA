import type { EnabledModules } from '@/types/event.types';

/**
 * Configuración centralizada del dominio público de AUREVIA.
 * Lee VITE_PUBLIC_DOMAIN o VITE_PUBLIC_SITE_URL desde Netlify/entorno sin editar componentes.
 */
export function getPublicOrigin(): string {
  const configured = (
    (import.meta.env.VITE_PUBLIC_DOMAIN as string | undefined)?.trim() ||
    (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined)?.trim()
  );
  if (configured && (configured.startsWith('https://') || configured.startsWith('http://'))) {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://aureviaeventos.netlify.app';
}

export const RESERVED_SLUGS = new Set([
  'admin',
  'demo',
  'demos',
  'experiencias',
  'lite',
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
  'social',
  'play',
  'mi-celebracion',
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
  publicSocialUrl: string | null;
  publicPlayUrl: string | null;
  publicRankingUrl: string | null;
  privateClientUrl: string;
  djControlUrl: string | null;
  tvBroadcastUrl: string | null;
  generalLiveScreenUrl: string;
}

/**
 * Servicio centralizado oficial de generación de enlaces de evento, Aurevia Social y Aurevia Play V2.
 * Garantiza que cada invitación, red social, portal cliente, consola DJ, TV 16:9 y QR apunten siempre al
 * identificador/slug real del evento actual y nunca a eventos de demostración.
 */
export function buildEventPlayAccessLinks(params: {
  slug: string;
  origin?: string;
  isLocalEvent?: boolean;
  standaloneMode?: boolean;
  playEnabled: boolean;
  socialEnabled?: boolean;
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

  const publicSocialUrl = params.socialEnabled ? `${baseOrigin}/social/${cleanSlug}` : null;
  const publicPlayUrl = params.playEnabled ? `${baseOrigin}/play/${cleanSlug}` : null;
  const publicRankingUrl = params.playEnabled
    ? `${baseOrigin}/play/${cleanSlug}?tab=ranking`
    : null;

  const clientQuery =
    params.isLocalEvent && params.tokens?.clientToken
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
    publicSocialUrl,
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
  options?: { playV2Enabled?: boolean; socialEnabled?: boolean },
): DistributionLinkItem[] {
  const origin = getPublicOrigin();
  const cleanSlug = slug.trim();
  const base = `${origin}/${cleanSlug}`;
  const playActive =
    options?.playV2Enabled !== undefined ? options.playV2Enabled : false;
  const socialActive =
    options?.socialEnabled !== undefined
      ? options.socialEnabled
      : Boolean(enabledModules.gallery);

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
      id: 'social',
      label: 'Aurevia Social · Red Privada y Galería',
      ctaLabel: 'Entrar a Aurevia Social',
      description:
        'Una celebración. Cientos de historias. Muro privado, gran galería, cámara con marcos y dedicatorias.',
      path: `/social/${cleanSlug}`,
      defaultWhatsappMessage: `¡Comparte tus fotografías y revive los mejores momentos de ${honorees} en nuestro espacio privado Aurevia Social!\n${origin}/social/${cleanSlug}`,
      enabled: socialActive,
    },
    {
      id: 'camera',
      label: 'Cámara con Marcos (Aurevia Social)',
      ctaLabel: 'Capturar momento',
      description: 'Acceso directo a la cámara con marcos personalizados del evento.',
      path: `/social/${cleanSlug}?tab=camara`,
      defaultWhatsappMessage: `Escanea o abre este enlace para tomarte fotografías con los marcos de ${honorees}:\n${origin}/social/${cleanSlug}?tab=camara`,
      enabled: socialActive,
    },
    {
      id: 'messages',
      label: 'Libro de Dedicatorias (Aurevia Social)',
      ctaLabel: 'Escribir dedicatoria',
      description: 'Espacio editorial para escribir felicitaciones y dedicatorias.',
      path: `/social/${cleanSlug}?tab=mensajes`,
      defaultWhatsappMessage: `Déjanos una dedicatoria especial para ${honorees}:\n${origin}/social/${cleanSlug}?tab=mensajes`,
      enabled: socialActive,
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
      label: 'Gran Galería de Recuerdos',
      ctaLabel: 'Explorar gran galería',
      description: 'Todas las fotografías aprobadas de la celebración en alta calidad.',
      path: `/social/${cleanSlug}?tab=galeria`,
      defaultWhatsappMessage: `Revive los mejores momentos de ${honorees} en nuestra galería privada:\n${origin}/social/${cleanSlug}?tab=galeria`,
      enabled: socialActive,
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
