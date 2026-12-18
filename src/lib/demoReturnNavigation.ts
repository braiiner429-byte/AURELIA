export type ContextualReturnKind = 'experience' | 'catalog' | 'lite' | 'home';

export interface ResolvedReturnDestination {
  href: string;
  label: 'Volver a la experiencia' | 'Volver al catálogo';
  kind: ContextualReturnKind;
  requiresDocumentNavigation: boolean;
}

/**
 * Identificadores reales centralizados de las secciones de la página principal (`/`).
 */
export const HOME_SECTION_ROUTES = {
  inicio: '/#inicio',
  celebraciones: '/#celebraciones',
  antes: '/#antes',
  social: '/#social',
  play: '/#play',
  live: '/#live',
  recuerdos: '/#recuerdos',
  planes: '/#planes',
  contratar: '/#contratar',
} as const;

export function buildPlanReturnHref(category: string, planCode: string): string {
  const params = new URLSearchParams();
  if (category) params.set('cat', category);
  if (planCode) params.set('plan', planCode);
  return `/?${params.toString()}#plan-editorial-${planCode}`;
}

export const DEMO_CATEGORY_PORTAL_ROUTES: Record<string, string> = {
  wedding: '/demo/boda-valeria-alejandro',
  quinceanera: '/demo/xv-isabella',
  birthday: '/demo/cumpleanos-golden-night',
  baby_shower: '/demo/baby-shower-emma',
  graduation: '/demo/graduacion-valentina',
  corporate: '/demo/aurevia-business-summit-2027',
};

const ORIGIN_STORAGE_KEY = 'aurevia_demo_origin_v1';

/**
 * Valida que `raw` sea una ruta interna segura de origen comercial/navegación,
 * bloqueando URLs externas, protocolos peligrosos y referencias circulares hacia demos.
 */
export function sanitizeReturnTo(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return null;
  }

  // Verificar que no contenga esquema de URL ni caracteres de control
  if (/[\u0000-\u001F]/.test(trimmed)) return null;

  const [pathAndQuery, rawHash = ''] = trimmed.split('#', 2);
  const [pathname, rawQuery = ''] = pathAndQuery.split('?', 2);
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  // Lista blanca estricta de orígenes permitidos (evita bucles hacia /social/, /play/, /demo/..., /pantalla)
  const isHome = cleanPath === '/';
  const isSocialExperience =
    cleanPath === '/social-experience' || cleanPath === '/social-experience/index.html';
  const isCatalog = cleanPath === '/demo';
  const isLite = cleanPath === '/lite' || cleanPath === '/lite.html';

  if (!isHome && !isSocialExperience && !isCatalog && !isLite) {
    return null;
  }

  const normalizedPath = isSocialExperience
    ? '/social-experience/'
    : isLite
      ? '/lite'
      : cleanPath;

  const queryPart = rawQuery ? `?${rawQuery}` : '';
  const hashPart = rawHash ? `#${rawHash}` : '';
  return `${normalizedPath}${queryPart}${hashPart}`;
}

export function appendReturnTo(targetHref: string, returnTo: string | null | undefined): string {
  const safeReturn = sanitizeReturnTo(returnTo);
  if (!safeReturn) return targetHref;

  const [baseAndQuery, hash = ''] = targetHref.split('#', 2);
  const [pathname, query = ''] = baseAndQuery.split('?', 2);
  const params = new URLSearchParams(query);
  params.set('returnTo', safeReturn);
  const nextQuery = params.toString();
  return `${pathname}${nextQuery ? `?${nextQuery}` : ''}${hash ? `#${hash}` : ''}`;
}

function readReferrerOrigin(): string | null {
  if (typeof document === 'undefined' || !document.referrer) return null;
  try {
    const refUrl = new URL(document.referrer);
    if (refUrl.origin !== window.location.origin) return null;
    return sanitizeReturnTo(`${refUrl.pathname}${refUrl.search}${refUrl.hash}`);
  } catch {
    return null;
  }
}

function readStoredOrigin(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return sanitizeReturnTo(window.sessionStorage.getItem(ORIGIN_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function persistOrigin(origin: string | null): void {
  if (typeof window === 'undefined' || !origin) return;
  try {
    window.sessionStorage.setItem(ORIGIN_STORAGE_KEY, origin);
  } catch {
    // sessionStorage deshabilitado
  }
}

export function clearStoredOrigin(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(ORIGIN_STORAGE_KEY);
  } catch {
    // sessionStorage deshabilitado
  }
}

function classifyReturnDestination(href: string): ResolvedReturnDestination {
  if (href.startsWith('/social-experience')) {
    return {
      href,
      label: 'Volver a la experiencia',
      kind: 'experience',
      requiresDocumentNavigation: true,
    };
  }
  if (href.startsWith('/lite')) {
    return {
      href,
      label: 'Volver a la experiencia',
      kind: 'lite',
      requiresDocumentNavigation: true,
    };
  }
  if (href.startsWith('/experiencias') || href.startsWith('/demo')) {
    return {
      href,
      label: 'Volver al catálogo',
      kind: 'catalog',
      requiresDocumentNavigation: false,
    };
  }
  return {
    href,
    label: 'Volver a la experiencia',
    kind: 'home',
    requiresDocumentNavigation: false,
  };
}

/**
 * Resuelve el destino contextual de regreso para cualquier demostración (Invitación, Social, Play, Live):
 * 1. Parámetro explícito `?returnTo=...` (validado y persistido para sub-navegación y recargas).
 * 2. `document.referrer` del mismo sitio si proviene de un origen autorizado.
 * 3. Respaldo seguro contextual en `/` (p. ej. `/#social`, `/#play`, `/#live`, `/#planes`) cuando no hay origen explícito,
 *    evitando que un `/experiencias` obsoleto en sessionStorage secuestre la navegación.
 * 4. Origen persistido en `sessionStorage` para sub-navegaciones entre módulos sin parámetro explícito.
 */
export function resolveContextualReturn(
  searchParams: URLSearchParams,
  fallbackHref: string,
): ResolvedReturnDestination {
  const fromQuery = sanitizeReturnTo(searchParams.get('returnTo'));
  if (fromQuery) {
    persistOrigin(fromQuery);
    return classifyReturnDestination(fromQuery);
  }

  const fromReferrer = readReferrerOrigin();
  if (fromReferrer) {
    persistOrigin(fromReferrer);
    return classifyReturnDestination(fromReferrer);
  }

  const safeFallback = sanitizeReturnTo(fallbackHref) ?? HOME_SECTION_ROUTES.inicio;
  const fromStorage = readStoredOrigin();
  if (fromStorage && !fromStorage.startsWith('/experiencias')) {
    return classifyReturnDestination(fromStorage);
  }

  return classifyReturnDestination(safeFallback);
}
