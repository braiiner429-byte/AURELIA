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

export function buildPlanReturnHref(_category: string, _planCode: string): string {
  return HOME_SECTION_ROUTES.planes;
}

export const DEMO_CATEGORY_PORTAL_ROUTES: Record<string, string> = {
  wedding: '/boda',
  quinceanera: '/xv',
  birthday: '/cumpleanos',
  baby_shower: '/baby-shower',
  graduation: '/graduacion',
  corporate: '/corporativo',
};

const SLUG_TO_CLEAN_ROOT: Record<string, { root: string; defaultPlan: string }> = {
  'boda-valeria-alejandro': { root: '/boda', defaultPlan: 'experience' },
  'marble-signature': { root: '/marble', defaultPlan: 'experience' },
  'xv-isabella': { root: '/xv', defaultPlan: 'experience' },
  'cumpleanos-golden-night': { root: '/cumpleanos', defaultPlan: 'signature' },
  'baby-shower-emma': { root: '/baby-shower', defaultPlan: 'memories' },
  'graduacion-valentina': { root: '/graduacion', defaultPlan: 'experience' },
  'aurevia-business-summit-2027': { root: '/corporativo', defaultPlan: 'signature' },
};

const PLAN_TO_SEGMENT: Record<string, string> = {
  essential: 'invita',
  memories: 'recuerda',
  experience: 'celebra',
  signature: 'impresiona',
};

/**
 * Construye una URL limpia y elegante en raíz sin parámetros `?plan=` ni `?exp=`.
 * Ej.: `/boda`, `/boda/social`, `/boda/recuerda`, `/xv`, `/cumpleanos/play`.
 */
export function buildCleanDemoHref(
  slug: string,
  planCode?: string,
  exp?: 'invitation' | 'social' | 'play',
): string {
  const entry = SLUG_TO_CLEAN_ROOT[slug];
  if (!entry) return `/demo/${slug}`;

  const effectivePlan = planCode || entry.defaultPlan;
  const planSeg = effectivePlan === entry.defaultPlan ? '' : PLAN_TO_SEGMENT[effectivePlan] || '';
  const expSeg = exp && exp !== 'invitation' ? exp : '';

  const parts = [entry.root];
  if (planSeg) parts.push(planSeg);
  if (expSeg) parts.push(expSeg);
  return parts.join('/');
}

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

  // Elimina parámetros heredados (?cat=, ?plan=, ?exp=, ?returnTo=) de cualquier origen o sessionStorage previo
  const params = new URLSearchParams(rawQuery);
  params.delete('cat');
  params.delete('plan');
  params.delete('exp');
  params.delete('returnTo');
  const cleanedQuery = params.toString();
  const queryPart = cleanedQuery ? `?${cleanedQuery}` : '';
  const cleanedHash = rawHash.startsWith('plan-editorial-') ? 'planes' : rawHash;
  const hashPart = cleanedHash ? `#${cleanedHash}` : '';
  return `${normalizedPath}${queryPart}${hashPart}`;
}

export function appendReturnTo(targetHref: string, _returnTo: string | null | undefined): string {
  // Mantiene las URLs limpias sin `?returnTo=...`; el regreso contextual se resuelve vía
  // `document.referrer`, `sessionStorage` y respaldo por sección en `resolveContextualReturn`.
  return targetHref;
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
