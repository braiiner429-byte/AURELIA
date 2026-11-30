import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowRight,
  Check,
  Mail,
  MessageCircle,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import {
  RESTRUCTURED_PLANS,
  type PlanCode,
} from '@/features/commercial/commercialCatalog';
import {
  formatCop,
  listCommercialPackages,
} from '@/features/commercial/api/commercialApi';
import {
  AUREVIA_EXCLUSIVE_EXPERIENCES,
  CELEBRATION_CATEGORY_LABELS,
  CELEBRATION_SHOWROOM_CATEGORIES,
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
        styleId: null,
        planCode: 'experience',
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedShowroomJourney>;
    return {
      category:
        parsed.category && VALID_CATEGORIES.has(parsed.category) ? parsed.category : null,
      styleId: parsed.styleId ?? null,
      planCode:
        parsed.planCode && VALID_PLANS.has(parsed.planCode) ? parsed.planCode : 'experience',
    };
  } catch {
    return {
      category: null,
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
    title: 'Experiencias y Colecciones · AUREVIA',
    description:
      'Invitaciones digitales y experiencias interactivas diseñadas para Bodas, XV años, Cumpleaños, Baby Shower, Graduaciones y Corporativos.',
    canonicalPath: '/experiencias',
  });

  const [searchParams, setSearchParams] = useSearchParams();

  // Conservar categoría, estilo y plan al regresar de cualquier demostración
  const [selectedCategory, setSelectedCategory] = useState<CelebrationCategoryId | null>(() => {
    const urlCat = searchParams.get('cat');
    if (urlCat && VALID_CATEGORIES.has(urlCat)) return urlCat as CelebrationCategoryId;
    return loadSavedJourney().category;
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

  useEffect(() => {
    try {
      const payload: SavedShowroomJourney = {
        category: selectedCategory,
        styleId: selectedStyleId,
        planCode: selectedPlanCode,
      };
      window.sessionStorage.setItem(JOURNEY_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }

    const nextParams = new URLSearchParams();
    if (selectedCategory) nextParams.set('cat', selectedCategory);
    if (selectedStyleId) nextParams.set('style', selectedStyleId);
    if (selectedPlanCode !== 'experience') nextParams.set('plan', selectedPlanCode);
    setSearchParams(nextParams, { replace: true });
  }, [selectedCategory, selectedStyleId, selectedPlanCode, setSearchParams]);

  const packagesQuery = useQuery({
    queryKey: ['commercial', 'packages', 'public'],
    queryFn: () => listCommercialPackages(false),
  });
  const remotePackages = packagesQuery.data ?? [];

  const resolvePlanPrice = (code: PlanCode): number => {
    const remote = remotePackages.find((p) => p.code === code);
    return remote?.price_cop ?? RESTRUCTURED_PLANS[code].priceCop;
  };

  // Selección inicial reducida de plantillas destacadas; al elegir categoría muestra únicamente sus diseños
  const displayedStyles = useMemo(() => {
    if (selectedCategory) {
      return STUDIO_SHOWROOM_STYLES.filter((s) => s.category === selectedCategory);
    }
    return STUDIO_SHOWROOM_STYLES.filter((s) => s.featured);
  }, [selectedCategory]);

  const selectedStyleObj = useMemo(
    () => STUDIO_SHOWROOM_STYLES.find((s) => s.id === selectedStyleId) ?? null,
    [selectedStyleId],
  );

  const handleSelectStyleFromPreview = (item: ShowroomStyleEntry) => {
    setSelectedStyleId(item.id);
    setSelectedCategory(item.category);
    setPreviewingStyle(null);
    window.setTimeout(() => scrollToSection('planes'), 80);
  };

  const effectiveCategoryLabel = selectedCategory
    ? CELEBRATION_CATEGORY_LABELS[selectedCategory]
    : selectedStyleObj
      ? CELEBRATION_CATEGORY_LABELS[selectedStyleObj.category]
      : 'Por definir';

  const effectiveStyleLabel = selectedStyleObj ? selectedStyleObj.name : 'Por definir';
  const effectivePlanSpec = RESTRUCTURED_PLANS[selectedPlanCode];

  const contextualWhatsAppMessage = useMemo(() => {
    return [
      'Hola, quiero cotizar mi celebración con Aurevia.',
      '',
      `Celebración: ${effectiveCategoryLabel}`,
      `Diseño: ${effectiveStyleLabel}`,
      `Plan: ${effectivePlanSpec.displayName}`,
    ].join('\n');
  }, [effectiveCategoryLabel, effectiveStyleLabel, effectivePlanSpec.displayName]);

  const contextualWhatsAppUrl = buildAureviaWhatsAppUrl(contextualWhatsAppMessage);

  const returnLabelForModal = selectedCategory
    ? CELEBRATION_CATEGORY_LABELS[selectedCategory]
    : 'Destacados';

  return (
    <div
      className="min-h-screen overflow-x-clip"
      style={{
        backgroundColor: brand.colors.ivory,
        color: brand.colors.graphite,
      }}
    >
      {/* Cabecera limpia y silenciosa */}
      <header className="sticky top-0 z-40 border-b border-[#EDE5D8] bg-[#FAF8F3]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
          <Link to="/" aria-label="Volver al inicio de Aurevia" className="shrink-0">
            <AureviaLogo variant="dark" size="sm" />
          </Link>

          <nav
            aria-label="Secciones"
            className="hidden items-center gap-8 text-xs font-semibold uppercase tracking-[0.16em] text-[#585E58] md:flex"
          >
            <button
              type="button"
              onClick={() => scrollToSection('colecciones')}
              className="transition hover:text-[#193B32]"
            >
              Colecciones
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

          <Link
            to="/admin/login"
            className="whitespace-nowrap rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#235044]"
          >
            Mi Evento
          </Link>
        </div>
      </header>

      <main>
        {/* ═════════════════════════════════════════════════════════════════════
         * 1. PORTADA
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="portada"
          className="relative overflow-hidden bg-[#193B32] px-5 py-16 text-[#FAF8F3] sm:px-6 sm:py-24"
        >
          <div className="pointer-events-none absolute inset-0">
            <img
              src="/images/editorial/hero-celebration.jpg"
              alt=""
              className="h-full w-full object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#132D26]/90 via-[#193B32]/85 to-[#142F28]/95" />
          </div>

          <div className="relative z-10 mx-auto max-w-3xl text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B99A61]">
              Aurevia Signature
            </p>

            <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
              Momentos únicos. Experiencias inolvidables.
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#EDE5D8]/90 sm:text-base">
              Invitaciones digitales y experiencias interactivas diseñadas para tu celebración.
            </p>

            <div className="mt-8">
              <button
                type="button"
                onClick={() => scrollToSection('colecciones')}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#B99A61] px-8 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#193B32] transition hover:bg-[#FAF8F3]"
              >
                <span>Explorar diseños</span>
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 2. COLECCIONES AUREVIA
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="colecciones"
          className="scroll-mt-20 mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#826735]">
                Colecciones Aurevia
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
                Tu celebración, a tu estilo.
              </h2>
            </div>

            {/* Selector compacto, elegante y adaptable a móviles */}
            <div
              role="tablist"
              aria-label="Categorías de celebración"
              className="play-no-scrollbar -mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 md:flex-wrap"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === null}
                onClick={() => setSelectedCategory(null)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  selectedCategory === null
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
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat.id)}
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
          </div>

          {/* Cuadrícula editorial uniforme 4:5 */}
          <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {displayedStyles.map((styleItem) => (
              <InvitationMiniatureCard
                key={styleItem.id}
                styleItem={styleItem}
                isSelected={selectedStyleId === styleItem.id}
                onExplore={(item) => setPreviewingStyle(item)}
              />
            ))}
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 3. EXPERIENCIAS EXCLUSIVAS
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="experiencias"
          className="scroll-mt-20 border-y border-[#EDE5D8] bg-white px-5 py-16 sm:px-6 sm:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#826735]">
                Experiencias Exclusivas
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
                Más allá de la invitación.
              </h2>
            </div>

            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {AUREVIA_EXCLUSIVE_EXPERIENCES.map((exp) => (
                <article key={exp.id} className="group flex flex-col justify-between">
                  <div>
                    <Link
                      to={exp.demoPath}
                      className="block aspect-[4/5] overflow-hidden rounded-[1.5rem] border border-[#EDE5D8] bg-[#F6F2EA]"
                    >
                      <img
                        src={exp.imageUrl}
                        alt={exp.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </Link>

                    <div className="mt-5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#826735]">
                        {exp.name}
                      </p>
                      <h3 className="mt-1 font-serif text-2xl font-semibold leading-snug text-[#193B32]">
                        {exp.tagline}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#585E58] sm:text-sm">
                        {exp.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <Link
                      to={exp.demoPath}
                      className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#193B32] underline decoration-[#B99A61] decoration-2 underline-offset-8 transition hover:text-[#826735]"
                    >
                      <span>Ver demostración</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 4. PLANES Y PRECIOS (CON COTIZACIÓN Y WHATSAPP INTEGRADOS)
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="planes"
          className="scroll-mt-20 mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24"
        >
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#826735]">
              Planes y Precios
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
              Elige tu experiencia Aurevia.
            </h2>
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
                  onClick={() => setSelectedPlanCode(code)}
                  className={`flex cursor-pointer flex-col justify-between rounded-[1.5rem] border p-6 transition-all duration-300 ${
                    isRecommended
                      ? 'border-[#193B32] bg-[#193B32] text-[#FAF8F3]'
                      : 'border-[#EDE5D8] bg-white text-[#202320]'
                  } ${
                    isSelected
                      ? 'ring-2 ring-[#B99A61] ring-offset-2 ring-offset-[#FAF8F3]'
                      : 'hover:border-[#B99A61]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-[0.18em] ${
                          isRecommended ? 'text-[#B99A61]' : 'text-[#826735]'
                        }`}
                      >
                        {plan.displayName}
                      </span>
                      {isRecommended && (
                        <span className="rounded-full bg-[#B99A61] px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#193B32]">
                          Recomendado
                        </span>
                      )}
                    </div>

                    <div
                      className={`mt-4 border-b pb-4 ${
                        isRecommended ? 'border-white/15' : 'border-[#EDE5D8]'
                      }`}
                    >
                      <p className="play-tabular font-serif text-3xl font-bold">
                        {formatCop(priceCop)}
                      </p>
                      <p
                        className={`mt-1 text-[11px] ${
                          isRecommended ? 'text-[#EDE5D8]/75' : 'text-[#585E58]'
                        }`}
                      >
                        Hasta {plan.maxGuests} invitados
                        {plan.framesIncluded > 0 ? ` · ${plan.framesIncluded} marcos` : ''}
                      </p>
                    </div>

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
                    <span
                      className={`inline-flex min-h-[40px] w-full items-center justify-center rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] transition ${
                        isSelected
                          ? 'bg-[#B99A61] text-[#193B32]'
                          : isRecommended
                            ? 'border border-white/25 text-[#FAF8F3]'
                            : 'border border-[#EDE5D8] text-[#193B32]'
                      }`}
                    >
                      {isSelected ? 'Seleccionado' : `Elegir ${plan.displayName}`}
                    </span>

                    <Link
                      to={plan.demoPath}
                      onClick={(e) => e.stopPropagation()}
                      className={`block py-1 text-center text-[11px] font-semibold underline underline-offset-4 ${
                        isRecommended
                          ? 'text-[#EDE5D8]/85 hover:text-white'
                          : 'text-[#585E58] hover:text-[#193B32]'
                      }`}
                    >
                      Ver demostración {plan.displayName}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Barra integrada de cotización y WhatsApp (sin sección repetida) */}
          <div className="mt-10 flex flex-col justify-between gap-6 rounded-[1.75rem] border border-[#EDE5D8] bg-white p-6 sm:p-8 lg:flex-row lg:items-center">
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#826735]">
                Cotización Directa
              </p>
              <p className="font-serif text-2xl font-semibold text-[#193B32] sm:text-3xl">
                Plan {effectivePlanSpec.displayName}
                {selectedStyleObj ? ` · ${selectedStyleObj.name}` : ''}
                {selectedCategory ? ` · ${CELEBRATION_CATEGORY_LABELS[selectedCategory]}` : ''}
              </p>
              <p className="text-xs text-[#585E58]">
                Todos los estilos de la colección pueden combinarse con cualquiera de los cuatro planes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={contextualWhatsAppUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#193B32] px-7 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#FAF8F3] transition hover:bg-[#235044]"
              >
                <MessageCircle className="h-4 w-4 text-[#B99A61]" />
                <span>Cotizar por WhatsApp</span>
              </a>

              <a
                href={`${AUREVIA_CONTACT.mailtoUrl}?subject=${encodeURIComponent(
                  `Cotización Aurevia · Plan ${effectivePlanSpec.displayName}`,
                )}&body=${encodeURIComponent(contextualWhatsAppMessage)}`}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#EDE5D8] px-5 py-3 text-xs font-semibold text-[#193B32] transition hover:border-[#B99A61]"
              >
                <Mail className="h-4 w-4 text-[#826735]" />
                <span>Correo</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#EDE5D8] bg-[#FAF8F3] px-5 py-8 text-xs text-[#585E58]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <AureviaLogo variant="dark" size="sm" />
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/" className="hover:text-[#193B32]">
              Inicio
            </Link>
            <Link to="/privacidad" className="hover:text-[#193B32]">
              Privacidad
            </Link>
            <Link to="/terminos" className="hover:text-[#193B32]">
              Términos
            </Link>
          </div>
        </div>
      </footer>

      <ShowroomStylePreviewModal
        styleItem={previewingStyle}
        returnCategoryLabel={returnLabelForModal}
        onClose={() => setPreviewingStyle(null)}
        onSelectStyle={handleSelectStyleFromPreview}
      />
    </div>
  );
}
