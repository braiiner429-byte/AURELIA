import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Mail,
  MessageCircle,
  MonitorPlay,
  Sparkles,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { AmbientAudioControl } from '@/components/cinematic/AmbientAudioControl';
import { EffectsToggleButton } from '@/components/cinematic/RevealOnScroll';
import { CustomExperienceBuilder } from '@/features/commercial/components/CustomExperienceBuilder';
import {
  RESTRUCTURED_PLANS,
  type PlanCode,
} from '@/features/commercial/commercialCatalog';
import {
  formatCop,
  listCommercialPackages,
} from '@/features/commercial/api/commercialApi';
import {
  AUREVIA_EXPERIENCE_PILLARS,
  CELEBRATION_CATEGORY_LABELS,
  CELEBRATION_SHOWROOM_CATEGORIES,
  INTERACTIVE_DEMOS_SHOWCASE,
  STUDIO_SHOWROOM_STYLES,
  type CelebrationCategoryId,
  type ShowroomStyleEntry,
  type ShowroomStyleId,
} from '@/features/demo/experiencesCatalog';
import {
  InvitationMiniatureCard,
  ShowroomStylePreviewModal,
} from '@/features/public/components/ShowroomStylePreviewModal';
import {
  AUREVIA_CONTACT,
  buildAureviaWhatsAppUrl,
  getBrandConfig,
} from '@/lib/brandConfig';
import { usePageSeo } from '@/lib/seo';

const JOURNEY_STORAGE_KEY = 'aurevia_experiencias_journey_v2';

interface SavedShowroomJourney {
  category: CelebrationCategoryId | null;
  showAllStyles: boolean;
  styleId: ShowroomStyleId | null;
  planCode: PlanCode;
}

const VALID_CATEGORIES = new Set<string>([
  'wedding',
  'quinceanera',
  'birthday',
  'baby_shower',
  'graduation',
  'corporate',
]);

const VALID_PLANS = new Set<string>(['essential', 'memories', 'experience', 'signature']);

function loadSavedJourney(): SavedShowroomJourney {
  try {
    const raw = window.sessionStorage.getItem(JOURNEY_STORAGE_KEY);
    if (!raw) {
      return {
        category: null,
        showAllStyles: false,
        styleId: null,
        planCode: 'experience',
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedShowroomJourney>;
    return {
      category:
        parsed.category && VALID_CATEGORIES.has(parsed.category) ? parsed.category : null,
      showAllStyles: Boolean(parsed.showAllStyles),
      styleId: parsed.styleId ?? null,
      planCode:
        parsed.planCode && VALID_PLANS.has(parsed.planCode) ? parsed.planCode : 'experience',
    };
  } catch {
    return {
      category: null,
      showAllStyles: false,
      styleId: null,
      planCode: 'experience',
    };
  }
}

function scrollToSection(sectionId: string) {
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export function DemoHubPage() {
  const brand = getBrandConfig();

  usePageSeo({
    title: 'Experiencias y Colección de Estilos · AUREVIA',
    description:
      'Explora estilos de invitaciones digitales, demostraciones interactivas, recuerdos compartidos y planes para Bodas, XV años, Cumpleaños, Baby Shower, Graduaciones y Eventos Corporativos.',
    canonicalPath: '/experiencias',
  });

  const [searchParams, setSearchParams] = useSearchParams();

  // Inicializar estado desde URL o desde sessionStorage (conserva selecciones al volver de una demo)
  const [selectedCategory, setSelectedCategory] = useState<CelebrationCategoryId | null>(() => {
    const urlCat = searchParams.get('cat');
    if (urlCat && VALID_CATEGORIES.has(urlCat)) return urlCat as CelebrationCategoryId;
    return loadSavedJourney().category;
  });

  const [showAllStyles, setShowAllStyles] = useState<boolean>(() => {
    if (searchParams.get('view') === 'all') return true;
    return loadSavedJourney().showAllStyles;
  });

  const [selectedStyleId, setSelectedStyleId] = useState<ShowroomStyleId | null>(() => {
    const urlStyle = searchParams.get('style') as ShowroomStyleId | null;
    if (urlStyle && STUDIO_SHOWROOM_STYLES.some((s) => s.id === urlStyle)) return urlStyle;
    return loadSavedJourney().styleId;
  });

  const [selectedPlanCode, setSelectedPlanCode] = useState<PlanCode>(() => {
    const urlPlan = searchParams.get('plan');
    if (urlPlan && VALID_PLANS.has(urlPlan)) return urlPlan as PlanCode;
    return loadSavedJourney().planCode;
  });

  const [previewingStyle, setPreviewingStyle] = useState<ShowroomStyleEntry | null>(null);
  const [showAllDemos, setShowAllDemos] = useState(false);
  const [customBuilderOpen, setCustomBuilderOpen] = useState(false);
  const [guestNotes, setGuestNotes] = useState('');

  // Persistir selecciones en sessionStorage y parámetros discretos de URL sin recargar
  useEffect(() => {
    try {
      const payload: SavedShowroomJourney = {
        category: selectedCategory,
        showAllStyles,
        styleId: selectedStyleId,
        planCode: selectedPlanCode,
      };
      window.sessionStorage.setItem(JOURNEY_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }

    const nextParams = new URLSearchParams();
    if (selectedCategory) nextParams.set('cat', selectedCategory);
    if (showAllStyles && !selectedCategory) nextParams.set('view', 'all');
    if (selectedStyleId) nextParams.set('style', selectedStyleId);
    if (selectedPlanCode !== 'experience') nextParams.set('plan', selectedPlanCode);
    setSearchParams(nextParams, { replace: true });
  }, [selectedCategory, showAllStyles, selectedStyleId, selectedPlanCode, setSearchParams]);

  const packagesQuery = useQuery({
    queryKey: ['commercial', 'packages', 'public'],
    queryFn: () => listCommercialPackages(false),
  });
  const remotePackages = packagesQuery.data ?? [];

  const resolvePlanPrice = (code: PlanCode): number => {
    const remote = remotePackages.find((p) => p.code === code);
    return remote?.price_cop ?? RESTRUCTURED_PLANS[code].priceCop;
  };

  // Estilos visibles según la selección actual
  const displayedStyles = useMemo(() => {
    if (selectedCategory) {
      return STUDIO_SHOWROOM_STYLES.filter((s) => s.category === selectedCategory);
    }
    if (showAllStyles) {
      return STUDIO_SHOWROOM_STYLES;
    }
    // Vista inicial curada: selección editorial destacada sin mezclar caóticamente las 18 plantillas
    return STUDIO_SHOWROOM_STYLES.filter((s) => s.featured);
  }, [selectedCategory, showAllStyles]);

  const selectedStyleObj = useMemo(
    () => STUDIO_SHOWROOM_STYLES.find((s) => s.id === selectedStyleId) ?? null,
    [selectedStyleId],
  );

  // Demostraciones contextualizadas con la celebración o estilo elegido
  const displayedDemos = useMemo(() => {
    if (showAllDemos || !selectedCategory) {
      return INTERACTIVE_DEMOS_SHOWCASE;
    }
    return INTERACTIVE_DEMOS_SHOWCASE.filter((d) => d.category === selectedCategory);
  }, [selectedCategory, showAllDemos]);

  const handleChooseCategory = (catId: CelebrationCategoryId, shouldScroll = true) => {
    setSelectedCategory(catId);
    setShowAllStyles(false);
    setShowAllDemos(false);
    // Si el estilo elegido pertenecía a otra categoría, sugerir el destacado de esta categoría
    if (selectedStyleObj && selectedStyleObj.category !== catId) {
      const firstMatch = STUDIO_SHOWROOM_STYLES.find((s) => s.category === catId);
      setSelectedStyleId(firstMatch?.id ?? null);
    }
    if (shouldScroll) {
      window.setTimeout(() => scrollToSection('estilos'), 60);
    }
  };

  const handleSelectStyleFromPreview = (item: ShowroomStyleEntry) => {
    setSelectedStyleId(item.id);
    setSelectedCategory(item.category);
    setPreviewingStyle(null);
    window.setTimeout(() => scrollToSection('planes'), 90);
  };

  const handleSelectPlan = (code: PlanCode) => {
    setSelectedPlanCode(code);
    window.setTimeout(() => scrollToSection('cotizar'), 80);
  };

  // Mensaje contextualizado inteligente para WhatsApp (sin envío automático)
  const effectiveCategoryLabel = selectedCategory
    ? CELEBRATION_CATEGORY_LABELS[selectedCategory]
    : selectedStyleObj
      ? CELEBRATION_CATEGORY_LABELS[selectedStyleObj.category]
      : 'Por definir';

  const effectiveStyleLabel = selectedStyleObj ? selectedStyleObj.name : 'Por definir';
  const effectivePlanSpec = RESTRUCTURED_PLANS[selectedPlanCode];

  const contextualWhatsAppMessage = useMemo(() => {
    const lines = [
      'Hola, estoy interesado en una celebración Aurevia.',
      '',
      `Evento: ${effectiveCategoryLabel}.`,
      `Estilo: ${effectiveStyleLabel}.`,
      `Plan: ${effectivePlanSpec.displayName}.`,
    ];
    if (guestNotes.trim()) {
      lines.push(`Detalles adicionales: ${guestNotes.trim()}.`);
    }
    lines.push('', 'Quisiera recibir más información.');
    return lines.join('\n');
  }, [effectiveCategoryLabel, effectiveStyleLabel, effectivePlanSpec.displayName, guestNotes]);

  const contextualWhatsAppUrl = buildAureviaWhatsAppUrl(contextualWhatsAppMessage);

  const returnLabelForModal = selectedCategory
    ? CELEBRATION_CATEGORY_LABELS[selectedCategory]
    : showAllStyles
      ? 'Todos los estilos'
      : 'Colección destacada';

  return (
    <div
      className="min-h-screen overflow-x-clip"
      style={{
        backgroundColor: brand.colors.ivory,
        color: brand.colors.graphite,
      }}
    >
      {/* ── CABECERA PRINCIPAL + NAVEGACIÓN COMPACTA MÓVIL / ESCRITORIO ── */}
      <header className="sticky top-0 z-40 border-b border-[#EDE5D8] bg-[#FAF8F3]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link to="/" aria-label="Volver al inicio de Aurevia" className="shrink-0">
            <AureviaLogo variant="dark" size="sm" />
          </Link>

          {/* Saltos rápidos en escritorio */}
          <nav
            aria-label="Secciones del showroom"
            className="hidden items-center gap-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#585E58] lg:flex"
          >
            <button
              type="button"
              onClick={() => scrollToSection('celebraciones')}
              className="transition hover:text-[#193B32]"
            >
              Celebraciones
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('estilos')}
              className="transition hover:text-[#193B32]"
            >
              Estilos
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('demostraciones')}
              className="transition hover:text-[#193B32]"
            >
              Demostraciones
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('experiencias')}
              className="transition hover:text-[#193B32]"
            >
              Experiencias
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('planes')}
              className="transition hover:text-[#193B32]"
            >
              Planes
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden xl:flex items-center gap-1.5">
              <AmbientAudioControl mood="commercial" />
              <EffectsToggleButton />
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('cotizar')}
              className="whitespace-nowrap rounded-full border border-[#193B32]/25 px-3.5 py-2 text-xs font-semibold text-[#193B32] transition hover:bg-[#EDE5D8]/60 sm:px-4"
            >
              Cotizar
            </button>

            <Link
              to="/admin/login"
              className="whitespace-nowrap rounded-full bg-[#193B32] px-3.5 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#235044] sm:px-4"
            >
              Mi Evento
            </Link>
          </div>
        </div>

        {/* Barra compacta de salto en móvil y tablet (Celebraciones · Estilos · Experiencias · Planes) */}
        <div className="border-t border-[#EDE5D8]/80 bg-[#FAF8F3] px-3 py-2 lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-around gap-1 text-[11px] font-semibold text-[#585E58]">
            {(
              [
                { id: 'celebraciones', label: 'Celebraciones' },
                { id: 'estilos', label: 'Estilos' },
                { id: 'experiencias', label: 'Experiencias' },
                { id: 'planes', label: 'Planes' },
              ] as const
            ).map((navItem) => (
              <button
                key={navItem.id}
                type="button"
                onClick={() => scrollToSection(navItem.id)}
                className="whitespace-nowrap rounded-full px-2.5 py-1 transition hover:bg-[#EDE5D8]/60 hover:text-[#193B32]"
              >
                {navItem.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main>
        {/* ═════════════════════════════════════════════════════════════════════
         * 1. PORTADA COMERCIAL (EDITORIAL Y DE ALTURA MODERADA)
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="portada"
          className="relative overflow-hidden border-b border-[#EDE5D8] bg-[#193B32] px-5 py-14 text-[#FAF8F3] sm:px-6 sm:py-20"
        >
          <div className="pointer-events-none absolute inset-0">
            <img
              src="/images/editorial/hero-celebration.jpg"
              alt=""
              className="h-full w-full object-cover opacity-25"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F251F]/95 via-[#193B32]/88 to-[#193B32]/75" />
          </div>

          <div className="relative z-10 mx-auto max-w-4xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#B99A61]/45 bg-black/20 px-4 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B99A61]">
              <Sparkles className="h-3 w-3" />
              Showroom Oficial Aurevia
            </p>

            <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.1] text-white sm:text-5xl lg:text-6xl">
              Cada celebración merece una experiencia única.
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#EDE5D8]/95 sm:text-base">
              Invitaciones digitales, recuerdos compartidos y experiencias interactivas diseñadas para los momentos más importantes de tu vida.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('celebraciones')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#B99A61] px-7 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#193B32] transition hover:bg-[#FAF8F3]"
              >
                <span>Explorar celebraciones</span>
                <ArrowDown className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('demostraciones')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#FAF8F3]/35 bg-white/5 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F3] transition hover:bg-white/15"
              >
                <span>Ver demostraciones</span>
              </button>
            </div>
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 2. SELECCIÓN VISUAL DEL TIPO DE CELEBRACIÓN
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="celebraciones"
          className="scroll-mt-28 mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#826735]">
              Paso 1 · Tu Ocasión
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#193B32] sm:text-4xl">
              ¿Qué momento vas a celebrar?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#585E58] sm:text-sm">
              Selecciona tu tipo de evento para explorar los estilos y ejemplos creados para esa ocasión.
            </p>
          </div>

          {/* Móvil: 2 columnas · Tablet y Escritorio: 3 columnas */}
          <div className="mt-8 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3">
            {CELEBRATION_SHOWROOM_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleChooseCategory(cat.id, true)}
                  aria-pressed={active}
                  className={`group relative flex aspect-[4/5] w-full flex-col justify-end overflow-hidden rounded-[1.5rem] p-4 text-left transition-all duration-300 sm:aspect-[5/6] sm:rounded-[1.85rem] sm:p-6 ${
                    active
                      ? 'ring-2 ring-[#193B32] ring-offset-2 ring-offset-[#FAF8F3] shadow-luxury'
                      : 'shadow-sm hover:-translate-y-1 hover:shadow-luxury'
                  }`}
                >
                  <img
                    src={cat.coverUrl}
                    alt={cat.label}
                    loading="lazy"
                    style={{ objectPosition: cat.objectPosition ?? 'center center' }}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/10" />

                  {active && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#B99A61] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#193B32] sm:right-4 sm:top-4">
                      <Check className="h-3 w-3" />
                      Activa
                    </span>
                  )}

                  <div className="relative z-10">
                    <h3 className="font-serif text-2xl font-semibold leading-tight text-white sm:text-3xl">
                      {cat.label}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#EDE5D8]/90 sm:text-xs">
                      {cat.shortDescription}
                    </p>
                    <span className="mt-2.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#E7C873] sm:mt-3 sm:text-[11px]">
                      <span>Ver estilos</span>
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 3. COLECCIÓN DE ESTILOS Y PLANTILLAS (DESDE AUREVIA STUDIO)
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="estilos"
          className="scroll-mt-28 border-y border-[#EDE5D8] bg-[#F6F2EA] px-4 py-16 sm:px-6 sm:py-20"
        >
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#826735]">
                  COLECCIÓN AUREVIA
                </p>
                <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
                  Tu celebración, a tu estilo.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#585E58]">
                  Descubre nuestras colecciones y personaliza cada detalle de tu evento.
                </p>
              </div>

              {/* Acceso secundario a todos los estilos (no obligatorio al inicio) */}
              <div className="flex items-center gap-3">
                {(selectedCategory !== null || showAllStyles) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(null);
                      setShowAllStyles(false);
                    }}
                    className="text-xs font-semibold text-[#585E58] underline underline-offset-4 hover:text-[#193B32]"
                  >
                    Selección destacada
                  </button>
                )}
                {!showAllStyles && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(null);
                      setShowAllStyles(true);
                    }}
                    className="rounded-full border border-[#193B32]/25 bg-white px-4 py-2 text-xs font-semibold text-[#193B32] transition hover:border-[#B99A61]"
                  >
                    Ver todos los estilos
                  </button>
                )}
              </div>
            </div>

            {/* Selector compacto de categorías dentro de la colección */}
            <div className="play-no-scrollbar mt-7 flex items-center gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(null);
                  setShowAllStyles(false);
                }}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  !selectedCategory && !showAllStyles
                    ? 'bg-[#193B32] text-[#FAF8F3]'
                    : 'border border-[#EDE5D8] bg-white text-[#585E58] hover:border-[#B99A61] hover:text-[#193B32]'
                }`}
              >
                Destacados
              </button>

              {CELEBRATION_SHOWROOM_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleChooseCategory(cat.id, false)}
                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#193B32] text-[#FAF8F3]'
                        : 'border border-[#EDE5D8] bg-white text-[#585E58] hover:border-[#B99A61] hover:text-[#193B32]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Explicación única y discreta exigida por pauta comercial */}
            <p className="mt-4 text-xs text-[#585E58]">
              Todos nuestros estilos pueden combinarse con cualquiera de los planes Aurevia.
            </p>

            {/* Cuadrícula de miniaturas verticales fieles a la invitación real */}
            <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {displayedStyles.map((styleItem) => (
                <InvitationMiniatureCard
                  key={styleItem.id}
                  styleItem={styleItem}
                  isSelected={selectedStyleId === styleItem.id}
                  onExplore={(item) => setPreviewingStyle(item)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 4. DEMOSTRACIONES INTERACTIVAS (ESTÉTICA ≠ FUNCIONALIDAD ≠ PRUEBA)
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="demostraciones"
          className="scroll-mt-28 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-[#EDE5D8] pb-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#826735]">
                Pruébalo en Tiempo Real
              </p>
              <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#193B32] sm:text-4xl">
                Demostraciones interactivas
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#585E58] sm:text-sm">
                Un estilo define la apariencia visual, mientras que tu plan define las herramientas activas. Entra a estos eventos de ejemplo para vivir la experiencia como lo harán tus invitados.
              </p>
            </div>

            {selectedCategory && (
              <button
                type="button"
                onClick={() => setShowAllDemos((v) => !v)}
                className="self-start rounded-full border border-[#EDE5D8] bg-white px-4 py-2 text-xs font-semibold text-[#193B32] transition hover:border-[#B99A61] md:self-auto"
              >
                {showAllDemos
                  ? `Ver solo ${CELEBRATION_CATEGORY_LABELS[selectedCategory]}`
                  : 'Ver ejemplos de otras celebraciones'}
              </button>
            )}
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {displayedDemos.map((demo) => (
              <article
                key={demo.id}
                className="flex flex-col justify-between overflow-hidden rounded-[1.85rem] border border-[#EDE5D8] bg-white shadow-sm transition hover:border-[#B99A61]/70 hover:shadow-luxury"
              >
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden">
                    <img
                      src={demo.coverUrl}
                      alt={demo.title}
                      loading="lazy"
                      className="h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-black/65 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FAF8F3] backdrop-blur-sm">
                        {demo.occasionLabel}
                      </span>
                      <span className="rounded-full bg-[#FAF8F3]/95 px-3 py-0.5 text-[10px] font-bold text-[#193B32]">
                        Estilo: {demo.styleName}
                      </span>
                    </div>
                  </div>

                  <div className="p-6">
                    <h3 className="font-serif text-2xl font-semibold text-[#193B32] sm:text-3xl">
                      {demo.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#585E58] sm:text-sm">
                      {demo.description}
                    </p>

                    <div className="mt-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#826735]">
                        Qué puedes probar en este ejemplo
                      </p>
                      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                        {demo.includedCapabilities.map((cap) => (
                          <li
                            key={cap}
                            className="flex items-center gap-1.5 text-xs text-[#202320]"
                          >
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#B99A61]" />
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 border-t border-[#EDE5D8]/80 bg-[#FAF8F3]/60 px-6 py-4">
                  <Link
                    to={demo.invitePath}
                    onClick={() => {
                      setSelectedCategory(demo.category);
                      setSelectedStyleId(demo.styleId);
                    }}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-[#193B32] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#FAF8F3] transition hover:bg-[#235044]"
                  >
                    <span>Abrir demostración</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  {demo.screenPath && (
                    <Link
                      to={demo.screenPath}
                      target="_blank"
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#193B32]/25 bg-white px-4 py-2.5 text-xs font-semibold text-[#193B32] transition hover:border-[#B99A61]"
                    >
                      <MonitorPlay className="h-3.5 w-3.5 text-[#826735]" />
                      <span>Pantalla 16:9</span>
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Aviso honesto únicamente en entorno de desarrollo local para Play V2 */}
          {import.meta.env.DEV && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[#B99A61]/60 bg-[#FAF8F3] px-5 py-3.5 text-xs text-[#585E58]">
              <div>
                <span className="mr-2 rounded-full bg-[#EDE5D8] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#193B32]">
                  Desarrollo Local · No publicado
                </span>
                <span>
                  Prototipo local de <strong>Aurevia Play V2</strong> disponible únicamente en este entorno de pruebas.
                </span>
              </div>
              <Link
                to="/demo/play"
                className="font-semibold text-[#193B32] underline underline-offset-4"
              >
                Abrir vista previa local →
              </Link>
            </div>
          )}
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 5. EXPERIENCIAS DISPONIBLES ("MUCHO MÁS QUE UNA INVITACIÓN.")
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="experiencias"
          className="scroll-mt-28 border-y border-[#EDE5D8] bg-white px-4 py-16 sm:px-6 sm:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#826735]">
                Ecosistema de Celebración
              </p>
              <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
                Mucho más que una invitación.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#585E58]">
                Acompañamos cada etapa de tu evento: desde la emoción del anuncio hasta los recuerdos que revivirás con tu familia.
              </p>
            </div>

            <div className="mt-14 space-y-12 sm:space-y-16">
              {AUREVIA_EXPERIENCE_PILLARS.map((pillar, idx) => {
                const reversed = idx % 2 === 1;
                return (
                  <div
                    key={pillar.id}
                    className="grid items-center gap-7 lg:grid-cols-12 lg:gap-12"
                  >
                    <div
                      className={`overflow-hidden rounded-[1.85rem] border border-[#EDE5D8] shadow-sm lg:col-span-6 ${
                        reversed ? 'lg:order-2' : ''
                      }`}
                    >
                      <img
                        src={pillar.imageUrl}
                        alt={pillar.title}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover object-center"
                      />
                    </div>

                    <div className={`space-y-3.5 lg:col-span-6 ${reversed ? 'lg:order-1' : ''}`}>
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#826735]">
                        0{idx + 1} · {pillar.eyebrow}
                      </p>
                      <h3 className="font-serif text-3xl font-semibold leading-tight text-[#193B32] sm:text-4xl">
                        {pillar.title}
                      </h3>
                      <p className="text-base font-medium text-[#202320]">
                        {pillar.benefit}
                      </p>
                      <p className="text-sm leading-relaxed text-[#585E58]">
                        {pillar.details}
                      </p>
                      <div className="pt-2">
                        <Link
                          to={pillar.demoPath}
                          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#193B32] underline decoration-[#B99A61] decoration-2 underline-offset-8 transition hover:text-[#826735]"
                        >
                          <span>{pillar.demoLabel}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 6. PLANES Y PRECIOS (AL FINAL DEL RECORRIDO DE DESCUBRIMIENTO)
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="planes"
          className="scroll-mt-28 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
        >
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#826735]">
              Inversión Transparente · Un Solo Pago por Evento
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
              Elige cómo quieres vivir tu celebración.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#585E58]">
              Selecciona el alcance ideal para tu evento. Todos los planes funcionan desde el navegador del celular sin instalar aplicaciones.
            </p>

            {/* Indicador si el cliente ya eligió un estilo arriba */}
            {selectedStyleObj && (
              <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#B99A61]/55 bg-white px-4 py-1.5 text-xs text-[#193B32] shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#B99A61]" />
                <span>
                  Combinando con tu estilo elegido: <strong>{selectedStyleObj.name}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => scrollToSection('estilos')}
                  className="ml-1 font-semibold text-[#826735] underline"
                >
                  Cambiar
                </button>
              </div>
            )}
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {(['essential', 'memories', 'experience', 'signature'] as PlanCode[]).map((code) => {
              const plan = RESTRUCTURED_PLANS[code];
              const priceCop = resolvePlanPrice(code);
              const isSelected = selectedPlanCode === code;
              const isRecommended = Boolean(plan.recommended);

              return (
                <article
                  key={code}
                  className={`flex flex-col justify-between rounded-[1.85rem] border p-6 transition-all duration-300 ${
                    isRecommended
                      ? 'border-[#193B32] bg-[#193B32] text-[#FAF8F3] shadow-luxury'
                      : 'border-[#EDE5D8] bg-white text-[#202320] shadow-sm'
                  } ${
                    isSelected
                      ? 'ring-2 ring-[#B99A61] ring-offset-2 ring-offset-[#FAF8F3]'
                      : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.16em] ${
                          isRecommended ? 'text-[#B99A61]' : 'text-[#826735]'
                        }`}
                      >
                        Plan {plan.displayName}
                      </span>
                      {isRecommended && (
                        <span className="shrink-0 rounded-full bg-[#B99A61] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#193B32]">
                          Recomendado
                        </span>
                      )}
                    </div>

                    {/* Primero el beneficio comercial principal */}
                    <h3 className="mt-3 font-serif text-2xl font-semibold leading-snug">
                      {plan.commercialTitle}
                    </h3>
                    <p
                      className={`mt-1.5 text-xs leading-relaxed ${
                        isRecommended ? 'text-[#EDE5D8]/90' : 'text-[#585E58]'
                      }`}
                    >
                      {plan.tagline}
                    </p>

                    {/* Precio real intacto */}
                    <div
                      className={`mt-5 border-y py-3.5 ${
                        isRecommended ? 'border-white/15' : 'border-[#EDE5D8]'
                      }`}
                    >
                      <p className="play-tabular font-serif text-3xl font-bold">
                        {formatCop(priceCop)}
                      </p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          isRecommended ? 'text-[#EDE5D8]/75' : 'text-[#585E58]'
                        }`}
                      >
                        Hasta {plan.maxGuests} invitados
                        {plan.framesIncluded > 0
                          ? ` · ${plan.framesIncluded} marcos incluidos`
                          : ''}
                      </p>
                    </div>

                    {/* Características reales del plan */}
                    <ul className="mt-4 space-y-2.5 text-xs leading-snug">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              isRecommended ? 'text-[#B99A61]' : 'text-[#826735]'
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 space-y-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleSelectPlan(code)}
                      className={`min-h-[44px] w-full rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition ${
                        isRecommended
                          ? 'bg-[#B99A61] text-[#193B32] hover:bg-[#FAF8F3]'
                          : 'bg-[#193B32] text-[#FAF8F3] hover:bg-[#235044]'
                      }`}
                    >
                      {isSelected ? `Plan ${plan.displayName} seleccionado` : `Elegir ${plan.displayName}`}
                    </button>

                    <Link
                      to={plan.demoPath}
                      className={`block py-1.5 text-center text-[11px] font-semibold underline underline-offset-4 ${
                        isRecommended ? 'text-[#EDE5D8]/85 hover:text-white' : 'text-[#585E58] hover:text-[#193B32]'
                      }`}
                    >
                      Ver ejemplo de alcance
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Acordeón discreto para servicios sueltos a medida (reutiliza CustomExperienceBuilder) */}
          <div className="mt-8">
            <button
              type="button"
              onClick={() => setCustomBuilderOpen((v) => !v)}
              className="mx-auto flex items-center gap-2 rounded-full border border-[#EDE5D8] bg-white px-5 py-2.5 text-xs font-semibold text-[#193B32] shadow-sm transition hover:border-[#B99A61]"
            >
              <span>¿Deseas contratar únicamente servicios puntuales a medida?</span>
              {customBuilderOpen ? (
                <ChevronUp className="h-4 w-4 text-[#826735]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#826735]" />
              )}
            </button>

            {customBuilderOpen && (
              <div className="mt-6">
                <CustomExperienceBuilder
                  onSelectRecommendedPackage={(code) => {
                    setSelectedPlanCode(code);
                    setCustomBuilderOpen(false);
                    scrollToSection('cotizar');
                  }}
                />
              </div>
            )}
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 7. COTIZACIÓN INTELIGENTE Y CONTACTO (CONSERVA TODAS LAS SELECCIONES)
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="cotizar"
          className="scroll-mt-28 border-t border-[#EDE5D8] bg-[#193B32] px-4 py-16 text-[#FAF8F3] sm:px-6 sm:py-20"
        >
          <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#B99A61]">
                Atención Personalizada
              </p>
              <h2 className="font-serif text-3xl font-semibold leading-tight text-white sm:text-4xl">
                Prepara tu solicitud en segundos.
              </h2>
              <p className="text-sm leading-relaxed text-[#EDE5D8]/90">
                Hemos reunido las opciones que exploraste durante tu recorrido. Puedes ajustar cualquiera de ellas antes de abrir la conversación por WhatsApp con nuestro equipo.
              </p>

              <div className="space-y-2 pt-3 text-xs text-[#EDE5D8]/85">
                <p>
                  <strong>WhatsApp directo:</strong> {AUREVIA_CONTACT.whatsappDisplay}
                </p>
                <p>
                  <strong>Correo comercial:</strong>{' '}
                  <a
                    href={AUREVIA_CONTACT.mailtoUrl}
                    className="underline decoration-[#B99A61] underline-offset-4 hover:text-white"
                  >
                    {AUREVIA_CONTACT.email}
                  </a>
                </p>
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/15 bg-[#FAF8F3] p-6 text-[#202320] shadow-2xl sm:p-8 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-3">
                {/* 1. Celebración */}
                <div>
                  <label
                    htmlFor="quote-category"
                    className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#826735]"
                  >
                    Celebración
                  </label>
                  <select
                    id="quote-category"
                    value={selectedCategory ?? ''}
                    onChange={(e) => {
                      const val = e.target.value as CelebrationCategoryId | '';
                      setSelectedCategory(val ? val : null);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[#EDE5D8] bg-white px-3 py-2.5 text-xs font-semibold text-[#193B32]"
                  >
                    <option value="">Por definir</option>
                    {CELEBRATION_SHOWROOM_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Estilo */}
                <div>
                  <label
                    htmlFor="quote-style"
                    className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#826735]"
                  >
                    Estilo Visual
                  </label>
                  <select
                    id="quote-style"
                    value={selectedStyleId ?? ''}
                    onChange={(e) => {
                      const val = e.target.value as ShowroomStyleId | '';
                      setSelectedStyleId(val ? val : null);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[#EDE5D8] bg-white px-3 py-2.5 text-xs font-semibold text-[#193B32]"
                  >
                    <option value="">Por definir</option>
                    {STUDIO_SHOWROOM_STYLES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({CELEBRATION_CATEGORY_LABELS[s.category]})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Plan */}
                <div>
                  <label
                    htmlFor="quote-plan"
                    className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#826735]"
                  >
                    Plan Elegido
                  </label>
                  <select
                    id="quote-plan"
                    value={selectedPlanCode}
                    onChange={(e) => setSelectedPlanCode(e.target.value as PlanCode)}
                    className="mt-1.5 w-full rounded-xl border border-[#EDE5D8] bg-white px-3 py-2.5 text-xs font-semibold text-[#193B32]"
                  >
                    {(['essential', 'memories', 'experience', 'signature'] as PlanCode[]).map(
                      (code) => (
                        <option key={code} value={code}>
                          {RESTRUCTURED_PLANS[code].displayName} ({formatCop(resolvePlanPrice(code))})
                        </option>
                      ),
                    )}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="quote-notes"
                  className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#585E58]"
                >
                  Fecha aproximada o comentario <span className="font-normal">(opcional)</span>
                </label>
                <input
                  id="quote-notes"
                  type="text"
                  value={guestNotes}
                  onChange={(e) => setGuestNotes(e.target.value)}
                  placeholder="Ej. Octubre 2027 · 140 invitados en Medellín"
                  className="mt-1.5 w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2.5 text-xs text-[#202320] outline-none focus:border-[#B99A61]"
                />
              </div>

              {/* Vista previa transparente del mensaje */}
              <div className="mt-5 rounded-2xl border border-[#EDE5D8] bg-white p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#826735]">
                  Mensaje listo para WhatsApp
                </p>
                <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#202320]">
                  {contextualWhatsAppMessage}
                </pre>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={contextualWhatsAppUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full bg-[#193B32] px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#FAF8F3] transition hover:bg-[#235044]"
                >
                  <MessageCircle className="h-4 w-4 text-[#B99A61]" />
                  <span>Solicitar cotización por WhatsApp</span>
                </a>

                <a
                  href={`${AUREVIA_CONTACT.mailtoUrl}?subject=${encodeURIComponent(
                    `Cotización Aurevia · ${effectiveCategoryLabel}`,
                  )}&body=${encodeURIComponent(contextualWhatsAppMessage)}`}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-[#193B32]/25 bg-white px-5 py-3 text-xs font-semibold text-[#193B32] transition hover:border-[#B99A61]"
                >
                  <Mail className="h-4 w-4 text-[#826735]" />
                  <span>Por correo</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#142D26] px-5 py-8 text-xs text-[#EDE5D8]/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AureviaLogo variant="light" size="sm" />
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{brand.slogan}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/" className="hover:text-white">
              Inicio
            </Link>
            <Link to="/privacidad" className="hover:text-white">
              Privacidad
            </Link>
            <Link to="/terminos" className="hover:text-white">
              Términos
            </Link>
          </div>
        </div>
      </footer>

      {/* Modal / Pantalla completa de Vista Previa de Estilo con Invitación Real */}
      <ShowroomStylePreviewModal
        styleItem={previewingStyle}
        returnCategoryLabel={returnLabelForModal}
        onClose={() => setPreviewingStyle(null)}
        onSelectStyle={handleSelectStyleFromPreview}
      />
    </div>
  );
}
