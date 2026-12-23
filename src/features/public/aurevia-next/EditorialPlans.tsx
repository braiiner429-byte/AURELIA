/**
 * EditorialPlans — Planes y Precios · Editorial Motion
 * Mecánica de compresión tipográfica vertical y expansión/contracción fotográfica
 * inspirada en Codrops LoopScrolling (MIT License, Copyright 2009-2022 Codrops),
 * adaptada sin bucle infinito global al flujo editorial de Aurevia.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AureviaAmbient3D, AureviaScrollFade, AureviaTextReveal } from '@/animations';
import { AureviaAnimatedTitle } from '@/components/brand';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  MessageCircle,
  MonitorPlay,
} from 'lucide-react';
import {
  formatPlanPriceLabel,
  RESTRUCTURED_PLANS,
} from '@/features/commercial/commercialCatalog';
import {
  CELEBRATION_CATEGORY_LABELS,
  CELEBRATION_SHOWROOM_CATEGORIES,
} from '@/features/demo/experiencesCatalog';
import { SIGNATURE_DEMO } from '@/features/demo/signatureDemo';
import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import { appendReturnTo, buildCleanDemoHref, buildPlanReturnHref } from '@/lib/demoReturnNavigation';
import { navigateToCinematicScene } from './motionDesignSystem';
import { PlanProductStage } from './plans-parallax/PlanProductStage';
import {
  getCategoryVisualForPlan,
  NARRATIVE_PLANS,
  PLAN_COMPARISON_ROWS,
  type NarrativePlanSpec,
} from './plans-parallax/plansCatalogData';
import type {
  CommercialExperienceJourney,
  PortalPlanCode,
} from './useCommercialExperienceJourney';

gsap.registerPlugin(ScrollTrigger);

interface EditorialPlansProps {
  journey: CommercialExperienceJourney;
  signatureDemoHref?: string;
}

const PLAN_EDITORIAL_HEADLINE: Record<PortalPlanCode, string> = {
  essential: 'Todo comienza aquí.',
  memories: 'Que ningún momento se pierda.',
  experience: 'Haz que todos sean protagonistas.',
  signature: 'Tu celebración convertida en película.',
};

function detectReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const attrReduced =
    document.querySelector('[data-aurevia-motion="reduced"]') !== null ||
    document.documentElement.dataset.aureviaMotion === 'reduced';
  return mediaReduced || attrReduced;
}

export function EditorialPlans({ journey }: EditorialPlansProps) {
  const {
    selectedCategory,
    setSelectedCategory,
    selectedPlan,
    setSelectedPlan,
    demoSlug,
  } = journey;
  const activeCategoryLabel = CELEBRATION_CATEGORY_LABELS[selectedCategory];

  const sectionRef = useRef<HTMLElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => detectReducedMotion());
  const [openDetails, setOpenDetails] = useState<Partial<Record<PortalPlanCode, boolean>>>({});
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(detectReducedMotion());
    syncMotion();
    media?.addEventListener('change', syncMotion);

    const observer = new MutationObserver(syncMotion);
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-aurevia-motion'],
    });

    return () => {
      media?.removeEventListener('change', syncMotion);
      observer.disconnect();
    };
  }, []);

  // Mecánica fiel a Codrops LoopScrolling:
  // 1) Palabra monumental con compresión vertical (scaleY) y cambio dinámico de transformOrigin.
  // 2) Fotografía protagonista con expansión al entrar (transformOrigin 50% 0%) y contracción al salir (50% 100%).
  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current) return;

      const words = sectionRef.current.querySelectorAll<HTMLElement>('[data-loop-word]');
      words.forEach((word) => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: word,
            start: 'top 96%',
            end: 'bottom 4%',
            scrub: 0.4,
            invalidateOnRefresh: true,
          },
        });
        tl.fromTo(
          word,
          { scaleY: 0.28, opacity: 0.65, transformOrigin: '50% 0%' },
          { scaleY: 1, opacity: 1, duration: 0.26, ease: 'power2.out' },
        )
          .to(word, { scaleY: 1, opacity: 1, duration: 0.48, ease: 'none' })
          .to(word, {
            scaleY: 0.28,
            opacity: 0.65,
            transformOrigin: '50% 100%',
            duration: 0.26,
            ease: 'power2.in',
          });
      });

      const photos = sectionRef.current.querySelectorAll<HTMLElement>('[data-loop-photo]');
      photos.forEach((photo) => {
        gsap.set(photo, { transformOrigin: '50% 0%', scale: 0.28 });

        gsap.fromTo(
          photo,
          { scale: 0.28 },
          {
            scale: 1,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: photo,
              start: 'top 94%',
              end: 'center 58%',
              scrub: true,
              onEnter: () => gsap.set(photo, { transformOrigin: '50% 0%' }),
              onEnterBack: () => gsap.set(photo, { transformOrigin: '50% 0%' }),
              onLeave: () => gsap.set(photo, { transformOrigin: '50% 100%' }),
              onLeaveBack: () => gsap.set(photo, { transformOrigin: '50% 0%' }),
            },
          },
        );

        gsap.fromTo(
          photo,
          { scale: 1 },
          {
            scale: 0.28,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: photo,
              start: 'center 32%',
              end: 'bottom top',
              scrub: true,
              onEnter: () => gsap.set(photo, { transformOrigin: '50% 100%' }),
              onEnterBack: () => gsap.set(photo, { transformOrigin: '50% 100%' }),
              onLeave: () => gsap.set(photo, { transformOrigin: '50% 100%' }),
              onLeaveBack: () => gsap.set(photo, { transformOrigin: '50% 0%' }),
            },
          },
        );
      });
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  const buildPlanWhatsApp = (plan: NarrativePlanSpec) => {
    const spec = RESTRUCTURED_PLANS[plan.code];
    const priceLabel = formatPlanPriceLabel(spec);
    return buildAureviaWhatsAppUrl(
      `Hola AUREVIA, quiero información para contratar el plan ${spec.displayName} (${priceLabel}) para mi celebración de ${activeCategoryLabel}.`,
    );
  };

  const liveOptionalHref = appendReturnTo(
    SIGNATURE_DEMO.live,
    buildPlanReturnHref(selectedCategory, selectedPlan),
  );

  const scrollToPlan = (code: PortalPlanCode) => {
    setSelectedPlan(code);
    const el = document.getElementById(`plan-editorial-${code}`);
    if (el) {
      el.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="planes"
      ref={sectionRef}
      aria-labelledby="editorial-plans-heading"
      className="scroll-mt-16 relative overflow-x-clip border-t border-[#D9C8B3]/70 bg-[#FAF7F2] px-4 py-14 text-[#342D27] sm:px-8 sm:py-20 lg:px-10"
    >
      <AureviaAmbient3D section="planes" reducedMotion={reducedMotion} />
      <div className="relative z-10 mx-auto max-w-[1360px]">
        {/* Cabecera editorial sobria + selector de categoría */}
        <header className="mx-auto max-w-3xl text-center">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em] text-[#6B4E23]">
            Planes y precios · {activeCategoryLabel}
          </p>
          <AureviaTextReveal
            as="h2"
            id="editorial-plans-heading"
            reducedMotion={reducedMotion}
            className="mt-2.5 font-serif text-[clamp(2.25rem,4.6vw,4.1rem)] font-light leading-[1.06] tracking-[-0.02em] text-[#211C18]"
          >
            Tres formas de celebrar,{' '}
            <span className="italic text-[#735428]">un solo pago por evento.</span>
          </AureviaTextReveal>

          <div
            role="group"
            aria-label="Categoría de celebración para los planes"
            className="mt-5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
          >
            {CELEBRATION_SHOWROOM_CATEGORIES.map((cat) => {
              const active = cat.id === selectedCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  aria-pressed={active}
                  className={`min-h-[40px] rounded-full border px-4 text-xs font-semibold uppercase tracking-[0.12em] transition ${
                    active
                      ? 'border-[#342D27] bg-[#342D27] text-[#FAF7F2]'
                      : 'border-[#D9C8B3] bg-[#FFFDFA] text-[#57483D] hover:border-[#876637] hover:text-[#211C18]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <nav aria-label="Ir directamente a un plan" className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#876637]">
            {NARRATIVE_PLANS.map((plan) => (
              <button
                key={plan.code}
                type="button"
                onClick={() => scrollToPlan(plan.code)}
                className={`min-h-[40px] border-b py-2 transition ${
                  selectedPlan === plan.code
                    ? 'border-[#342D27] text-[#211C18]'
                    : 'border-transparent hover:border-[#876637] hover:text-[#211C18]'
                }`}
              >
                {plan.indexLabel} · {plan.navLabel}
              </button>
            ))}
          </nav>
        </header>

        {/* SECUENCIA CONTINUA EDITORIAL: INVITA -> RECUERDA -> CELEBRA */}
        <div className="mt-10 space-y-16 sm:mt-14 sm:space-y-24">
          {NARRATIVE_PLANS.map((plan, idx) => {
            const visual = getCategoryVisualForPlan(selectedCategory, plan.code);
            const rawDemoHref = buildCleanDemoHref(demoSlug, plan.code);
            const planReturnOrigin = buildPlanReturnHref(selectedCategory, plan.code);
            const demoHref = appendReturnTo(rawDemoHref, planReturnOrigin);
            const isExpanded = Boolean(openDetails[plan.code]);
            const topBenefits = plan.scannableBenefits.slice(0, 3);
            const extraBenefits = plan.scannableBenefits.slice(3);

            return (
              <article
                key={plan.code}
                id={`plan-editorial-${plan.code}`}
                className="scroll-mt-20 border-t border-[#D9C8B3]/70 pt-8 sm:pt-12"
              >
                {/* 1. PALABRA MONUMENTAL CON IDENTIDAD, "A" SIMÉTRICA Y MOVIMIENTO DE AUREVIA */}
                <div className="overflow-hidden py-2 text-center sm:py-4">
                  <div data-loop-word className="will-change-transform">
                    <AureviaAnimatedTitle
                      text={plan.navLabel}
                      tone="dark"
                      reducedMotion={reducedMotion}
                    />
                  </div>
                </div>

                {/* 2. ESCENA DEMOSTRATIVA DEL PRODUCTO CON EXPANSIÓN Y CONTRACCIÓN */}
                <div className="mx-auto mt-4 max-w-[920px] sm:mt-6">
                  <div
                    data-loop-photo
                    className="will-change-transform overflow-hidden shadow-[0_28px_70px_-34px_rgba(33,28,24,0.34)]"
                  >
                    <PlanProductStage
                      category={selectedCategory}
                      planCode={plan.code}
                      primarySrc={visual.src}
                      primaryPos={visual.pos}
                      secondarySrc={visual.secondarySrc}
                      categoryLabel={activeCategoryLabel}
                      priority={idx === 0}
                    />
                  </div>
                </div>

                {/* 3. MENSAJE COMERCIAL BREVE, MÁX. 3 BENEFICIOS, PRECIO Y ACCIONES */}
                <div className="mx-auto mt-6 max-w-[780px] sm:mt-8">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#876637]">
                        {plan.indexLabel} — {plan.navLabel} · {activeCategoryLabel}
                      </p>
                      <AureviaTextReveal
                        as="h3"
                        reducedMotion={reducedMotion}
                        className="mt-1.5 font-serif text-[clamp(1.7rem,3.4vw,2.6rem)] font-light leading-[1.06] tracking-[-0.02em] text-[#211C18]"
                      >
                        {PLAN_EDITORIAL_HEADLINE[plan.code]}
                      </AureviaTextReveal>
                      <AureviaScrollFade
                        reducedMotion={reducedMotion}
                        className="mt-2 max-w-xl text-sm leading-relaxed text-[#57483D] sm:text-base"
                      >
                        {plan.shortDescription}
                      </AureviaScrollFade>
                    </div>

                    <div className="shrink-0 sm:text-right">
                      {RESTRUCTURED_PLANS[plan.code].pricePending ? (
                        <p className="font-serif text-[1.45rem] italic leading-tight tracking-[-0.01em] text-[#6B4E23] sm:text-[1.65rem]">
                          {formatPlanPriceLabel(RESTRUCTURED_PLANS[plan.code])}
                        </p>
                      ) : (
                        <p className="font-serif text-[2.15rem] leading-none tracking-[-0.02em] text-[#211C18]">
                          {formatPlanPriceLabel(RESTRUCTURED_PLANS[plan.code]).replace(/\s*COP$/, '')}
                          <span className="ml-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#876637]">
                            COP
                          </span>
                        </p>
                      )}
                      <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#57483D]">
                        {plan.billingNote}
                      </p>
                    </div>
                  </div>

                  {/* Máximo 3 beneficios principales inicialmente */}
                  <ul className="mt-5 grid gap-2 border-t border-[#D9C8B3]/70 pt-4 text-sm leading-relaxed text-[#342D27] sm:grid-cols-3 sm:gap-5">
                    {topBenefits.map((benefit) => (
                      <li key={benefit} className="border-l border-[#B99A65]/70 pl-3">
                        {benefit}
                      </li>
                    ))}
                  </ul>

                  {/* Desplegable discreto para detalles técnicos adicionales */}
                  {(extraBenefits.length > 0 || plan.detailSpecs.length > 0) && (
                    <div className="mt-3">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setOpenDetails((prev) => ({ ...prev, [plan.code]: !isExpanded }))
                        }
                        className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#876637] transition hover:text-[#211C18]"
                      >
                        <span>
                          {isExpanded ? 'Ocultar especificaciones' : 'Ver especificaciones'}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-300 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {isExpanded && (
                        <ul className="mt-2 space-y-1 border-l-2 border-[#D9C8B3] pl-4 text-xs leading-relaxed text-[#57483D] sm:text-sm">
                          {extraBenefits.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                          {plan.detailSpecs.map((spec) => (
                            <li key={spec}>{spec}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* Acciones comerciales conservadas */}
                  <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <a
                      href={buildPlanWhatsApp(plan)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-[#342D27] bg-[#342D27] px-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#FAF7F2] transition hover:bg-[#211C18]"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{plan.contractCtaLabel}</span>
                    </a>

                    <Link
                      to={demoHref}
                      className="inline-flex min-h-[48px] items-center justify-center gap-1.5 border border-[#D9C8B3] bg-[#FFFDFA] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#342D27] transition hover:border-[#876637]"
                    >
                      <span>{plan.exploreCtaLabel}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Comparativa rápida desplegable + Plus opcional Aurevia Live */}
        <div className="mx-auto mt-14 max-w-[920px] space-y-5 border-t border-[#D9C8B3]/70 pt-8">
          <div>
            <button
              type="button"
              aria-expanded={compareOpen}
              onClick={() => setCompareOpen((prev) => !prev)}
              className="flex min-h-[44px] w-full items-center justify-between gap-4 border border-[#D9C8B3] bg-[#FFFDFA] px-5 py-3 text-left transition hover:border-[#876637]"
            >
              <span className="font-serif text-lg font-light text-[#211C18] sm:text-xl">
                Comparar Invita, Recuerda y Celebra
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#876637] transition-transform duration-300 ${
                  compareOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {compareOpen && (
              <div className="mt-2 overflow-x-auto border border-[#D9C8B3] bg-[#FFFDFA] p-4">
                <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#D9C8B3] text-[11px] uppercase tracking-[0.14em] text-[#876637]">
                      <th className="pb-2.5 pr-3 font-semibold">Experiencia</th>
                      <th className="pb-2.5 px-2.5 font-semibold">Invita · {formatPlanPriceLabel(RESTRUCTURED_PLANS.essential)}</th>
                      <th className="pb-2.5 px-2.5 font-semibold">Recuerda · {formatPlanPriceLabel(RESTRUCTURED_PLANS.memories)}</th>
                      <th className="pb-2.5 pl-2.5 font-semibold">Celebra · {formatPlanPriceLabel(RESTRUCTURED_PLANS.experience)}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9C8B3]/60 text-[#342D27]">
                    {PLAN_COMPARISON_ROWS.map((row) => (
                      <tr key={row.label}>
                        <td className="py-2.5 pr-3 font-medium text-[#211C18]">{row.label}</td>
                        <td className="py-2.5 px-2.5">{row.invita}</td>
                        <td className="py-2.5 px-2.5">{row.recuerda}</td>
                        <td className="py-2.5 pl-2.5 font-semibold text-[#6B4E23]">{row.celebra}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <aside
            aria-label="Aurevia Live y Aurevia Film — Incluidos en Celebra"
            className="flex flex-col items-start justify-between gap-5 border border-[#D9C8B3] bg-[#FFFDFA] p-5 sm:p-7 lg:flex-row lg:items-center"
          >
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#876637]">
                <MonitorPlay className="h-4 w-4 text-[#876637]" aria-hidden="true" />
                <span>Incluido en Celebra · Aurevia Live + Aurevia Film</span>
              </p>
              <h3 className="mt-1.5 font-serif text-xl font-light text-[#211C18] sm:text-2xl">
                En vivo en la gran pantalla y en un{' '}
                <span className="italic text-[#876637]">video recordatorio postevento.</span>
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#57483D]">
                Proyecta fotografías, dedicatorias y resultados durante la celebración y recibe
                después del evento tu video personalizado con los mejores momentos compartidos.
              </p>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <Link
                to={liveOptionalHref}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#342D27] bg-[#342D27] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition hover:bg-[#211C18]"
              >
                <span>Ver Aurevia Live</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => navigateToCinematicScene('live')}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-[#D9C8B3] bg-[#FAF7F2] px-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#342D27] transition hover:border-[#876637]"
              >
                <span>Escena en el salón</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default EditorialPlans;
