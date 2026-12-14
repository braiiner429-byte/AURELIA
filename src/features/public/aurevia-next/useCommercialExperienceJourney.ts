import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { formatCop } from '@/features/commercial/api/commercialApi';
import { RESTRUCTURED_PLANS, type PlanCode } from '@/features/commercial/commercialCatalog';
import { DEMO_EVENTS, type DemoSlug } from '@/features/demo/demoEventsData';
import {
  CELEBRATION_CATEGORY_LABELS,
  CELEBRATION_SHOWROOM_CATEGORIES,
  STUDIO_SHOWROOM_STYLES,
  type CelebrationCategoryId,
  type ShowroomStyleEntry,
} from '@/features/demo/experiencesCatalog';
import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import {
  CATEGORY_LIGHT_IDENTITIES,
  EXPERIENCE_PLAN_COVERS,
} from '@/lib/luxuryLightTheme';
import { appendReturnTo, buildPlanReturnHref } from '@/lib/demoReturnNavigation';

export const JOURNEY_STORAGE_KEY = 'aurevia_experiencias_journey_v3';

export type PortalPlanCode = 'essential' | 'memories' | 'experience';
export type PerspectiveId = 'guest' | 'host';

export const PORTAL_PLANS: readonly PortalPlanCode[] = ['essential', 'memories', 'experience'];

export const VALID_CATEGORIES = new Set<string>([
  'wedding',
  'quinceanera',
  'birthday',
  'baby_shower',
  'graduation',
  'corporate',
]);

export const CATEGORY_TO_DEMO_SLUG: Record<CelebrationCategoryId, DemoSlug> = {
  wedding: 'boda-valeria-alejandro',
  quinceanera: 'xv-isabella',
  birthday: 'cumpleanos-golden-night',
  baby_shower: 'baby-shower-emma',
  graduation: 'graduacion-valentina',
  corporate: 'aurevia-business-summit-2027',
};

export const SLUG_TO_SCREEN_ROUTE: Record<DemoSlug, string> = {
  'boda-valeria-alejandro': '/boda/pantalla',
  'marble-signature': '/boda/pantalla',
  'xv-isabella': '/xv/pantalla',
  'cumpleanos-golden-night': '/cumpleanos/pantalla',
  'baby-shower-emma': '/demo/baby-shower-emma/screen',
  'graduacion-valentina': '/demo/graduacion/pantalla',
  'aurevia-business-summit-2027': '/demo/corporativo/pantalla',
};

export const PLAN_INCLUDED_ITEMS: Record<PortalPlanCode, readonly string[]> = {
  essential: [
    'Invitación digital personalizada con fotografía protagonista, música, mapa y cuenta regresiva',
    'Confirmación sencilla de asistencia desde el celular sin instalar aplicaciones',
    'Portal privado del cliente («Mi celebración») para consultar respuestas y cupos',
  ],
  memories: [
    'Todo lo incluido en el plan Invita',
    'Aurevia Social: cámara integrada con marcos personalizados, historias, galería privada y dedicatorias',
    'Aurevia Live: proyección en pantalla gigante 16:9 de fotografías y mensajes autorizados',
  ],
  experience: [
    'Todo lo incluido en el plan Recuerda',
    'Aurevia Play: cuatro juegos personalizados con participación desde el celular, clasificación y podio',
  ],
};

export const PLAN_PRIMARY_CTA: Record<PortalPlanCode, string> = {
  essential: 'EXPLORAR DEMO INVITA',
  memories: 'EXPLORAR DEMO RECUERDA',
  experience: 'EXPLORAR DEMO CELEBRA',
};

export const PLAN_COMMERCIAL_SUMMARY: Record<PortalPlanCode, string> = {
  essential:
    'Invitación digital de autor, confirmación sencilla de asistencia y acceso a tu portal privado del anfitrión.',
  memories:
    'Suma a tu invitación la red social privada Aurevia Social y la proyección 16:9 en vivo con Aurevia Live.',
  experience:
    'La experiencia integral con invitación, confirmaciones, Aurevia Social, Aurevia Live y los juegos interactivos de Aurevia Play.',
};

function loadSavedJourney(): { category: CelebrationCategoryId; plan: PortalPlanCode } {
  if (typeof window === 'undefined') return { category: 'wedding', plan: 'memories' };
  try {
    const raw = window.sessionStorage.getItem(JOURNEY_STORAGE_KEY);
    if (!raw) return { category: 'wedding', plan: 'memories' };
    const parsed = JSON.parse(raw) as { category?: string; plan?: string };
    return {
      category:
        parsed.category && VALID_CATEGORIES.has(parsed.category)
          ? (parsed.category as CelebrationCategoryId)
          : 'wedding',
      plan:
        parsed.plan === 'essential' || parsed.plan === 'memories' || parsed.plan === 'experience'
          ? parsed.plan
          : 'memories',
    };
  } catch {
    return { category: 'wedding', plan: 'memories' };
  }
}

interface UseCommercialExperienceJourneyOptions {
  alwaysSyncUrl?: boolean;
}

/**
 * Fuente única de verdad para las 18 combinaciones comerciales (6 categorías × 3 planes)
 * más selección de diseño/estilo disponible, compartida entre `/` y `/experiencias`.
 */
export function useCommercialExperienceJourney(
  options: UseCommercialExperienceJourneyOptions = {},
) {
  const { alwaysSyncUrl = false } = options;
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedCategory, setSelectedCategoryState] = useState<CelebrationCategoryId>(() => {
    const urlCat = searchParams.get('cat');
    if (urlCat && VALID_CATEGORIES.has(urlCat)) return urlCat as CelebrationCategoryId;
    return loadSavedJourney().category;
  });

  const [selectedPlan, setSelectedPlanState] = useState<PortalPlanCode>(() => {
    const urlPlan = searchParams.get('plan');
    if (urlPlan === 'essential' || urlPlan === 'memories' || urlPlan === 'experience') {
      return urlPlan;
    }
    return loadSavedJourney().plan;
  });

  const [selectedStyleId, setSelectedStyleId] = useState<string>(() => searchParams.get('style') ?? '');
  const [perspective, setPerspective] = useState<PerspectiveId>('guest');
  const [showStylesDrawer, setShowStylesDrawer] = useState(false);
  const [previewingStyle, setPreviewingStyle] = useState<ShowroomStyleEntry | null>(null);

  const syncUrlAndStorage = useCallback(
    (cat: CelebrationCategoryId, plan: PortalPlanCode, writeUrl: boolean) => {
      try {
        window.sessionStorage.setItem(
          JOURNEY_STORAGE_KEY,
          JSON.stringify({ category: cat, plan }),
        );
      } catch {
        // ignorar errores de almacenamiento
      }

      if (writeUrl) {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set('cat', cat);
            next.set('plan', plan);
            return next;
          },
          { replace: true },
        );
      }
    },
    [setSearchParams],
  );

  useEffect(() => {
    if (!alwaysSyncUrl) return;
    if (!searchParams.get('cat') || !searchParams.get('plan')) {
      syncUrlAndStorage(selectedCategory, selectedPlan, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alwaysSyncUrl]);

  const urlCatParam = searchParams.get('cat');
  const urlPlanParam = searchParams.get('plan');
  useEffect(() => {
    if (urlCatParam && VALID_CATEGORIES.has(urlCatParam)) {
      setSelectedCategoryState(urlCatParam as CelebrationCategoryId);
    }
    if (
      urlPlanParam === 'essential' ||
      urlPlanParam === 'memories' ||
      urlPlanParam === 'experience'
    ) {
      setSelectedPlanState(urlPlanParam);
    }
  }, [urlCatParam, urlPlanParam]);

  const setSelectedCategory = useCallback(
    (cat: CelebrationCategoryId) => {
      setSelectedCategoryState(cat);
      syncUrlAndStorage(cat, selectedPlan, true);
    },
    [selectedPlan, syncUrlAndStorage],
  );

  const setSelectedPlan = useCallback(
    (plan: PortalPlanCode) => {
      setSelectedPlanState(plan);
      syncUrlAndStorage(selectedCategory, plan, true);
    },
    [selectedCategory, syncUrlAndStorage],
  );

  const selectCategoryAndPlan = useCallback(
    (cat: CelebrationCategoryId, plan: PortalPlanCode) => {
      setSelectedCategoryState(cat);
      setSelectedPlanState(plan);
      syncUrlAndStorage(cat, plan, true);
    },
    [syncUrlAndStorage],
  );

  const resolvePlanPrice = useCallback(
    (code: PlanCode): number => RESTRUCTURED_PLANS[code].priceCop,
    [],
  );

  const categoryInfo = useMemo(
    () =>
      CELEBRATION_SHOWROOM_CATEGORIES.find((c) => c.id === selectedCategory) ??
      CELEBRATION_SHOWROOM_CATEGORIES[0],
    [selectedCategory],
  );

  const categoryStyles = useMemo(
    () => STUDIO_SHOWROOM_STYLES.filter((s) => s.category === selectedCategory),
    [selectedCategory],
  );

  const selectedStyle = useMemo(
    () =>
      categoryStyles.find((s) => s.id === selectedStyleId) ??
      categoryStyles[0] ??
      STUDIO_SHOWROOM_STYLES[0],
    [categoryStyles, selectedStyleId],
  );

  const demoSlug = CATEGORY_TO_DEMO_SLUG[selectedCategory];
  const demoEvent = DEMO_EVENTS[demoSlug];
  const liveDemoPlan = selectedPlan === 'essential' ? 'memories' : selectedPlan;
  const configuratorReturn = buildPlanReturnHref(selectedCategory, selectedPlan);
  const rawScreenRoute = `${SLUG_TO_SCREEN_ROUTE[demoSlug]}?plan=${liveDemoPlan}`;
  const screenRoute = appendReturnTo(rawScreenRoute, configuratorReturn);
  const planSpec = RESTRUCTURED_PLANS[selectedPlan];
  const planPrice = resolvePlanPrice(selectedPlan);
  const activeCover = EXPERIENCE_PLAN_COVERS[selectedCategory][selectedPlan];
  const categoryIdentity = CATEGORY_LIGHT_IDENTITIES[selectedCategory];

  const rawPortalHref = `/demo/${demoSlug}?plan=${selectedPlan}`;
  const rawSocialHref = `/demo/${demoSlug}?plan=${liveDemoPlan}&exp=social`;
  const rawPlayHref = `/demo/${demoSlug}?plan=experience&exp=play`;
  const demoPortalHref = appendReturnTo(rawPortalHref, configuratorReturn);
  const socialDemoHref = appendReturnTo(rawSocialHref, configuratorReturn);
  const playDemoHref = appendReturnTo(rawPlayHref, configuratorReturn);

  const whatsappUrl = useMemo(() => {
    const styleNote = selectedStyle ? ` con estética «${selectedStyle.name}»` : '';
    return buildAureviaWhatsAppUrl(
      `Hola AUREVIA, quiero el plan ${planSpec.displayName} (${formatCop(planPrice)} COP) para mi celebración de ${CELEBRATION_CATEGORY_LABELS[selectedCategory]}${styleNote}.`,
    );
  }, [planSpec.displayName, planPrice, selectedCategory, selectedStyle]);

  return {
    selectedCategory,
    setSelectedCategory,
    selectedPlan,
    setSelectedPlan,
    selectCategoryAndPlan,
    selectedStyle,
    setSelectedStyleId,
    perspective,
    setPerspective,
    showStylesDrawer,
    setShowStylesDrawer,
    previewingStyle,
    setPreviewingStyle,
    resolvePlanPrice,
    categoryInfo,
    demoSlug,
    demoEvent,
    screenRoute,
    planSpec,
    planPrice,
    activeCover,
    categoryIdentity,
    demoPortalHref,
    socialDemoHref,
    playDemoHref,
    categoryStyles,
    whatsappUrl,
  };
}

export type CommercialExperienceJourney = ReturnType<typeof useCommercialExperienceJourney>;
