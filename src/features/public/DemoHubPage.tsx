import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Gamepad2,
  Heart,
  MailOpen,
  MessageCircle,
  MonitorPlay,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { formatCop } from '@/features/commercial/api/commercialApi';
import {
  RESTRUCTURED_PLANS,
  type PlanCode,
} from '@/features/commercial/commercialCatalog';
import { DEMO_EVENTS, type DemoSlug } from '@/features/demo/demoEventsData';
import {
  CELEBRATION_CATEGORY_LABELS,
  CELEBRATION_SHOWROOM_CATEGORIES,
  STUDIO_SHOWROOM_STYLES,
  type CelebrationCategoryId,
  type ShowroomStyleEntry,
} from '@/features/demo/experiencesCatalog';
import {
  InvitationMiniatureCard,
  ShowroomStylePreviewModal,
} from '@/features/public/components/ShowroomStylePreviewModal';
import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import {
  CATEGORY_LIGHT_IDENTITIES,
  EXPERIENCE_PLAN_COVERS,
} from '@/lib/luxuryLightTheme';
import { usePageSeo } from '@/lib/seo';

const JOURNEY_STORAGE_KEY = 'aurevia_experiencias_journey_v3';

type PortalPlanCode = 'essential' | 'memories' | 'experience';
type PerspectiveId = 'guest' | 'host';

const PORTAL_PLANS: readonly PortalPlanCode[] = ['essential', 'memories', 'experience'];

const VALID_CATEGORIES = new Set<string>([
  'wedding',
  'quinceanera',
  'birthday',
  'baby_shower',
  'graduation',
  'corporate',
]);

const CATEGORY_TO_DEMO_SLUG: Record<CelebrationCategoryId, DemoSlug> = {
  wedding: 'boda-valeria-alejandro',
  quinceanera: 'xv-isabella',
  birthday: 'cumpleanos-golden-night',
  baby_shower: 'baby-shower-emma',
  graduation: 'graduacion-valentina',
  corporate: 'aurevia-business-summit-2027',
};

const SLUG_TO_SCREEN_ROUTE: Record<DemoSlug, string> = {
  'boda-valeria-alejandro': '/boda/pantalla',
  'xv-isabella': '/xv/pantalla',
  'cumpleanos-golden-night': '/cumpleanos/pantalla',
  'baby-shower-emma': '/demo/baby-shower-emma/screen',
  'graduacion-valentina': '/demo/graduacion/pantalla',
  'aurevia-business-summit-2027': '/demo/corporativo/pantalla',
};

const PLAN_INCLUDED_ITEMS: Record<PortalPlanCode, readonly string[]> = {
  essential: [
    'Invitación digital personalizada con la identidad de tu celebración',
    'Fotografía protagonista, fecha, ubicación en mapa e itinerario',
    'Acceso directo desde el celular sin instalar aplicaciones',
  ],
  memories: [
    'Invitación digital personalizada completa',
    'Confirmación sencilla de asistencia (Aurevia Guest)',
    'Aurevia Social: cámara con marcos personalizados, historias, galería y dedicatorias',
    'Aurevia Live: proyección automática en pantalla gigante 16:9',
  ],
  experience: [
    'Todo lo incluido en el plan Recuerda',
    'Aurevia Play Individual con los cuatro juegos personalizados',
    'Participación de invitados desde el celular a su propio ritmo',
    'Resultados en vivo y premiación opcional',
  ],
};

const PLAN_PRIMARY_CTA: Record<PortalPlanCode, string> = {
  essential: 'VIVIR EXPERIENCIA INVITA',
  memories: 'VIVIR EXPERIENCIA RECUERDA',
  experience: 'VIVIR EXPERIENCIA CELEBRA',
};

const PLAN_COMMERCIAL_SUMMARY: Record<PortalPlanCode, string> = {
  essential:
    'La esencia editorial de Aurevia para invitar con elegancia, fotografía protagonista y toda la información de tu evento.',
  memories:
    'Invita, confirma asistencia y reúne fotografías, historias, dedicatorias y proyección en pantalla gigante en un solo lugar.',
  experience:
    'La celebración completa: invitación, confirmaciones, red social privada, pantalla gigante y juegos interactivos para tus invitados.',
};

function loadSavedJourney(): { category: CelebrationCategoryId; plan: PortalPlanCode } {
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

export function DemoHubPage() {
  usePageSeo({
    title: 'Experiencias por Plan · AUREVIA',
    description:
      'Elige tu tipo de celebración, compara Invita, Recuerda y Celebra y vive una demostración fiel de tu experiencia Aurevia.',
    canonicalPath: '/experiencias',
  });

  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState<CelebrationCategoryId>(() => {
    const urlCat = searchParams.get('cat');
    if (urlCat && VALID_CATEGORIES.has(urlCat)) return urlCat as CelebrationCategoryId;
    return loadSavedJourney().category;
  });

  const [selectedPlan, setSelectedPlan] = useState<PortalPlanCode>(() => {
    const urlPlan = searchParams.get('plan');
    if (urlPlan === 'essential' || urlPlan === 'memories' || urlPlan === 'experience') {
      return urlPlan;
    }
    return loadSavedJourney().plan;
  });

  const [perspective, setPerspective] = useState<PerspectiveId>('guest');
  const [showStylesDrawer, setShowStylesDrawer] = useState(false);
  const [previewingStyle, setPreviewingStyle] = useState<ShowroomStyleEntry | null>(null);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        JOURNEY_STORAGE_KEY,
        JSON.stringify({ category: selectedCategory, plan: selectedPlan }),
      );
    } catch {
      // ignore storage errors
    }
    const next = new URLSearchParams();
    next.set('cat', selectedCategory);
    next.set('plan', selectedPlan);
    setSearchParams(next, { replace: true });
  }, [selectedCategory, selectedPlan, setSearchParams]);

  const resolvePlanPrice = (code: PlanCode): number => RESTRUCTURED_PLANS[code].priceCop;

  const categoryInfo = useMemo(
    () =>
      CELEBRATION_SHOWROOM_CATEGORIES.find((c) => c.id === selectedCategory) ??
      CELEBRATION_SHOWROOM_CATEGORIES[0],
    [selectedCategory],
  );

  const demoSlug = CATEGORY_TO_DEMO_SLUG[selectedCategory];
  const demoEvent = DEMO_EVENTS[demoSlug];
  const screenRoute = `${SLUG_TO_SCREEN_ROUTE[demoSlug]}?plan=${selectedPlan}`;
  const planSpec = RESTRUCTURED_PLANS[selectedPlan];
  const planPrice = resolvePlanPrice(selectedPlan);
  const activeCover = EXPERIENCE_PLAN_COVERS[selectedCategory][selectedPlan];
  const categoryIdentity = CATEGORY_LIGHT_IDENTITIES[selectedCategory];

  const demoPortalHref = `/demo/${demoSlug}?plan=${selectedPlan}`;
  const socialDemoHref = `/demo/${demoSlug}?plan=${selectedPlan}&exp=social`;
  const playDemoHref = `/demo/${demoSlug}?plan=${selectedPlan}&exp=play`;

  const categoryStyles = useMemo(
    () => STUDIO_SHOWROOM_STYLES.filter((s) => s.category === selectedCategory),
    [selectedCategory],
  );

  const whatsappUrl = buildAureviaWhatsAppUrl(
    `Hola AUREVIA, quiero el plan ${planSpec.displayName} (${formatCop(planPrice)}) para mi celebración de ${CELEBRATION_CATEGORY_LABELS[selectedCategory]}.`,
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#68574A]">
      {/* Navegación superior compacta Luxury Light */}
      <header className="sticky top-0 z-40 border-b border-[#EDE2D2] bg-[#FFFDFA]/92 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-3 py-1.5 text-xs font-semibold text-[#68574A] transition hover:border-[#B99A65] hover:bg-[#FAF7F2]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
              <span>Inicio</span>
            </Link>
            <AureviaLogo variant="dark" size="sm" />
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#B99A65] bg-[#EDE2D2] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#4B3D33] shadow-sm transition hover:bg-[#E5D4BD]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#8C6E3F]" aria-hidden="true" />
            <span className="hidden sm:inline">Cotizar</span>
            <span className="sm:hidden">WhatsApp</span>
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        {/* Encabezado comercial luminoso */}
        <section className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#B99A65]/50 bg-[#EDE2D2]/65 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-[#8C6E3F]">
            <Sparkles className="h-3 w-3 text-[#B99A65]" aria-hidden="true" />
            Experiencias Aurevia
          </span>
          <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.06] text-[#4B3D33] sm:text-5xl">
            Tu celebración{' '}
            <span className="italic text-[#B99A65]">comienza aquí.</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#68574A]/85 sm:text-base">
            Elige lo que vas a celebrar y descubre cómo Aurevia puede hacerlo especial.
          </p>
        </section>

        {/* 1. Selector de tipo de celebración */}
        <section aria-label="Tipo de celebración" className="space-y-3">
          <p className="text-center text-[10px] font-bold uppercase tracking-[0.24em] text-[#8C6E3F]">
            1. Elige tu celebración
          </p>
          <div className="play-no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center">
            {CELEBRATION_SHOWROOM_CATEGORIES.map((cat) => {
              const active = cat.id === selectedCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-300 ${
                    active
                      ? 'border-[#B99A65] bg-[#EDE2D2] text-[#4B3D33] shadow-[0_10px_24px_-12px_rgba(185,154,101,0.6)] ring-1 ring-[#B99A65]/40'
                      : 'border-[#D9C8B3]/75 bg-[#FFFDFA] text-[#68574A] hover:border-[#B99A65]/70 hover:bg-[#FAF7F2]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Selector interactivo de planes (Invita | Recuerda | Celebra) */}
        <section aria-label="Planes disponibles" className="space-y-3">
          <p className="text-center text-[10px] font-bold uppercase tracking-[0.24em] text-[#8C6E3F]">
            2. Selecciona un plan
          </p>
          <div className="mx-auto grid max-w-3xl grid-cols-3 gap-2 sm:gap-3">
            {PORTAL_PLANS.map((code) => {
              const spec = RESTRUCTURED_PLANS[code];
              const price = resolvePlanPrice(code);
              const active = selectedPlan === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setSelectedPlan(code)}
                  className={`rounded-2xl border p-3 text-left transition-all duration-300 sm:p-4 ${
                    active
                      ? 'border-[#B99A65] bg-gradient-to-br from-[#FFFDFA] via-[#EDE2D2]/85 to-[#EDE2D2] text-[#4B3D33] shadow-[0_18px_36px_-18px_rgba(185,154,101,0.55)] ring-1 ring-[#B99A65]/50'
                      : 'border-[#D9C8B3]/70 bg-[#FFFDFA] text-[#68574A] hover:border-[#B99A65]/65 hover:bg-[#FAF7F2]'
                  }`}
                >
                  <span
                    className={`block text-[10px] font-bold uppercase tracking-[0.18em] ${
                      active ? 'text-[#8C6E3F]' : 'text-[#8C6E3F]/80'
                    }`}
                  >
                    {spec.displayName}
                  </span>
                  <span className="play-tabular mt-1 block font-serif text-lg font-bold text-[#4B3D33] sm:text-2xl">
                    {formatCop(price)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Tarjeta protagonista del plan + dos perspectivas */}
        <section
          key={`${selectedCategory}-${selectedPlan}`}
          className="home-hero-chapter-enter overflow-hidden rounded-[2rem] border border-[#B99A65]/45 bg-[#FFFDFA] shadow-[0_30px_70px_-34px_rgba(104,87,74,0.22)]"
        >
          {/* Conmutador de perspectiva: Invitado vs Anfitrión */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 sm:px-8"
            style={{
              backgroundColor: categoryIdentity.bg,
              borderColor: categoryIdentity.border,
            }}
          >
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[#4B3D33]">
                {categoryInfo.label} · Plan {planSpec.displayName}
              </span>
              <span className="hidden text-[#68574A]/45 sm:inline">·</span>
              <span className="hidden text-[#8C6E3F] sm:inline">
                {categoryIdentity.identityName}
              </span>
            </div>

            <div className="inline-flex rounded-full border border-[#D9C8B3] bg-[#FFFDFA] p-1">
              <button
                type="button"
                onClick={() => setPerspective('guest')}
                className={`rounded-full px-3.5 py-1 text-[11px] font-semibold transition ${
                  perspective === 'guest'
                    ? 'bg-[#EDE2D2] text-[#4B3D33] shadow-sm'
                    : 'text-[#68574A]/80 hover:text-[#4B3D33]'
                }`}
              >
                Vivir como invitado
              </button>
              <button
                type="button"
                onClick={() => setPerspective('host')}
                className={`rounded-full px-3.5 py-1 text-[11px] font-semibold transition ${
                  perspective === 'host'
                    ? 'bg-[#EDE2D2] text-[#4B3D33] shadow-sm'
                    : 'text-[#68574A]/80 hover:text-[#4B3D33]'
                }`}
              >
                Descubrir como anfitrión
              </button>
            </div>
          </div>

          <div className="grid items-center gap-7 p-5 sm:p-9 lg:grid-cols-12 lg:gap-10">
            {/* Vista visual protagonista (18 portadas diferenciadas) */}
            <div className="lg:col-span-5">
              {perspective === 'guest' ? (
                <div className="relative overflow-hidden rounded-[1.75rem] border border-[#B99A65]/45 bg-[#FFFDFA] p-2 shadow-[0_24px_50px_-24px_rgba(104,87,74,0.28)]">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-[1.35rem]">
                    <img
                      src={activeCover.src}
                      alt={activeCover.alt}
                      loading="eager"
                      decoding="async"
                      style={{ objectPosition: categoryInfo.objectPosition ?? 'center' }}
                      className="home-hero-zoom h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#3F3329]/80 via-[#3F3329]/15 to-transparent" />
                    <span className="absolute left-3.5 top-3.5 rounded-full border border-[#EDE2D2]/70 bg-[#FFFDFA]/88 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[#68574A] backdrop-blur-md">
                      Ejemplo · Plan {planSpec.displayName}
                    </span>
                    <div className="absolute inset-x-5 bottom-5 text-[#FFFDFA]">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#EDE2D2]">
                        {demoEvent.config.title}
                      </p>
                      <h2 className="mt-1 font-serif text-3xl font-semibold leading-tight">
                        {demoEvent.coupleOrHonoree}
                      </h2>
                      <p className="mt-1 text-xs text-[#FAF7F2]/90">
                        {activeCover.caption}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Perspectiva privada simulada de Mi celebración (sin exponer Studio) */
                <div className="space-y-3 rounded-[1.75rem] border border-[#D9C8B3] bg-[#FAF7F2] p-5 shadow-inner">
                  <div className="flex items-center justify-between border-b border-[#EDE2D2] pb-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#8C6E3F]">
                        Mi celebración · Simulación
                      </p>
                      <p className="font-serif text-xl font-semibold text-[#4B3D33]">
                        {demoEvent.coupleOrHonoree}
                      </p>
                    </div>
                    <span className="rounded-full border border-[#B99A65]/40 bg-[#EDE2D2]/80 px-2.5 py-1 text-[10px] font-semibold text-[#68574A]">
                      Privado
                    </span>
                  </div>

                  {selectedPlan === 'essential' ? (
                    <div className="space-y-2.5 text-xs text-[#68574A]">
                      <div className="rounded-xl border border-[#EDE2D2] bg-[#FFFDFA] p-3.5">
                        <p className="font-semibold text-[#4B3D33]">Invitación digital activa</p>
                        <p className="mt-1 text-[11px] opacity-80">
                          Comparte tu enlace único para que tus invitados consulten fecha, mapa e itinerario.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-[#EDE2D2] bg-[#FFFDFA] p-3">
                          <Users className="h-4 w-4 text-[#B99A65]" aria-hidden="true" />
                          <p className="mt-1.5 font-serif text-2xl font-bold text-[#4B3D33]">42</p>
                          <p className="text-[11px] text-[#68574A]/75">Confirmaciones recibidas</p>
                        </div>
                        <div className="rounded-xl border border-[#EDE2D2] bg-[#FFFDFA] p-3">
                          <Camera className="h-4 w-4 text-[#B99A65]" aria-hidden="true" />
                          <p className="mt-1.5 font-serif text-2xl font-bold text-[#4B3D33]">28</p>
                          <p className="text-[11px] text-[#68574A]/75">Fotos en Aurevia Social</p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#EDE2D2] bg-[#FFFDFA] p-3">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8C6E3F]">
                          <Heart className="h-3 w-3" aria-hidden="true" /> Dedicatoria reciente
                        </div>
                        <p className="mt-1 font-serif text-sm italic text-[#4B3D33]">
                          «¡Qué alegría celebrar este momento con ustedes!»
                        </p>
                      </div>

                      {selectedPlan === 'experience' && (
                        <div className="rounded-xl border border-[#B99A65]/45 bg-[#FFFDFA] p-3">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#68574A]">
                              <Trophy className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
                              Resultados de Play
                            </span>
                            <span className="text-[11px] font-semibold text-[#8C6E3F]">34 jugadores</span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#68574A]/80">
                            Top 1: Camila R. · 940 pts (ejemplo demostrativo)
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Columna derecha: beneficios, accesos incluidos, precio y CTA */}
            <div className="space-y-5 lg:col-span-7">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#8C6E3F]">
                  Plan {planSpec.displayName} · {categoryInfo.label}
                </p>
                <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#4B3D33]">
                  {planSpec.commercialTitle}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#68574A]/90">
                  {PLAN_COMMERCIAL_SUMMARY[selectedPlan]}
                </p>
              </div>

              <ul className="space-y-2.5 border-y border-[#EDE2D2] py-4">
                {PLAN_INCLUDED_ITEMS[selectedPlan].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#4B3D33]">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EDE2D2] text-[#8C6E3F]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Accesos directos únicamente a las experiencias del plan */}
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#68574A]/70">
                  Explorar módulos incluidos en este plan
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={demoPortalHref}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C8B3] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#68574A] transition hover:border-[#B99A65] hover:bg-[#EDE2D2]/50"
                  >
                    <MailOpen className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
                    Invitación
                  </Link>

                  {selectedPlan !== 'essential' && (
                    <>
                      <Link
                        to={socialDemoHref}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C8B3] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#68574A] transition hover:border-[#B99A65] hover:bg-[#EDE2D2]/50"
                      >
                        <Camera className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
                        Aurevia Social
                      </Link>
                      <Link
                        to={screenRoute}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C8B3] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#68574A] transition hover:border-[#B99A65] hover:bg-[#EDE2D2]/50"
                      >
                        <MonitorPlay className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
                        Pantalla Live 16:9
                      </Link>
                    </>
                  )}

                  {selectedPlan === 'experience' && (
                    <Link
                      to={playDemoHref}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C8B3] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#68574A] transition hover:border-[#B99A65] hover:bg-[#EDE2D2]/50"
                    >
                      <Gamepad2 className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
                      Aurevia Play
                    </Link>
                  )}
                </div>
              </div>

              {/* Precio al final + Botón principal luminoso + Botón comercial */}
              <div className="space-y-4 rounded-2xl border border-[#D9C8B3] bg-[#FAF7F2] p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C6E3F]">
                      Pago único por celebración · Plan {planSpec.displayName}
                    </p>
                    <p className="play-tabular font-serif text-3xl font-bold text-[#4B3D33] sm:text-4xl">
                      {formatCop(planPrice)} <span className="font-sans text-xs font-medium text-[#68574A]/70">COP</span>
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#68574A]/75">
                    Sin mensualidades
                  </span>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <Link
                    to={demoPortalHref}
                    className="home-metallic-btn inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#B99A65] bg-gradient-to-r from-[#EDE2D2] via-[#E6D4B8] to-[#EDE2D2] px-5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4B3D33] shadow-[0_14px_30px_-14px_rgba(185,154,101,0.65)] transition hover:-translate-y-0.5 hover:brightness-[1.03]"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-[#8C6E3F]" aria-hidden="true" />
                    <span>{PLAN_PRIMARY_CTA[selectedPlan]}</span>
                  </Link>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#68574A] transition hover:border-[#B99A65] hover:bg-[#EDE2D2]/40"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0 text-[#B99A65]" aria-hidden="true" />
                    <span>QUIERO ESTE PLAN</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Acceso discreto a estilos visuales de la categoría */}
        {categoryStyles.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#68574A]/85">
                ¿Quieres explorar estilos visuales adicionales para {categoryInfo.label}?
              </p>
              <button
                type="button"
                onClick={() => setShowStylesDrawer((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#8C6E3F] underline underline-offset-4"
              >
                <span>{showStylesDrawer ? 'Ocultar estilos' : `Ver estilos (${categoryStyles.length})`}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {showStylesDrawer && (
              <div className="home-hero-chapter-enter grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {categoryStyles.map((styleItem) => (
                  <InvitationMiniatureCard
                    key={styleItem.id}
                    styleItem={styleItem}
                    isSelected={false}
                    onExplore={(item) => setPreviewingStyle(item)}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <ShowroomStylePreviewModal
        styleItem={previewingStyle}
        returnCategoryLabel={categoryInfo.label}
        onClose={() => setPreviewingStyle(null)}
        onSelectStyle={() => setPreviewingStyle(null)}
      />
    </div>
  );
}
