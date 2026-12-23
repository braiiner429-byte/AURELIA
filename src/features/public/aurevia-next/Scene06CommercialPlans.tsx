import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, MessageCircle } from 'lucide-react';
import { formatCop } from '@/features/commercial/api/commercialApi';
import { RESTRUCTURED_PLANS } from '@/features/commercial/commercialCatalog';
import { CELEBRATION_CATEGORY_LABELS } from '@/features/demo/experiencesCatalog';
import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import { buildCleanDemoHref } from '@/lib/demoReturnNavigation';
import { scrollToScene } from './CinematicNavHeader';
import {
  PLAN_INCLUDED_ITEMS,
  PORTAL_PLANS,
  type CommercialExperienceJourney,
  type PortalPlanCode,
} from './useCommercialExperienceJourney';

interface Scene06CommercialPlansProps {
  journey: CommercialExperienceJourney;
}

/**
 * ESCENA 06 — PLANES COMERCIALES OFICIALES
 * Invita ($50.000 COP), Recuerda ($80.000 COP) y Celebra ($130.000 COP).
 * Comparativa arquitectónica clara conectada directamente al configurador y demostraciones.
 */
export function Scene06CommercialPlans({ journey }: Scene06CommercialPlansProps) {
  const { selectedCategory, selectedPlan, setSelectedPlan, demoSlug } = journey;
  const activeCategoryLabel = CELEBRATION_CATEGORY_LABELS[selectedCategory];

  const buildPlanWhatsApp = (code: PortalPlanCode) => {
    const spec = RESTRUCTURED_PLANS[code];
    return buildAureviaWhatsAppUrl(
      `Hola AUREVIA, quiero contratar el Plan ${spec.displayName} (${formatCop(spec.priceCop)} COP) para mi celebración de ${activeCategoryLabel}.`,
    );
  };

  return (
    <section
      id="planes"
      className="scroll-mt-16 relative overflow-hidden bg-[#0E0B09] px-5 py-24 text-[#FAF6EE] sm:px-9 sm:py-32"
    >
      <div className="mx-auto max-w-[1320px]">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#C6A56B]">
            Escena 06 · Planes Oficiales · Pago Único por Celebración
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold uppercase leading-[0.98] text-[#FAF6EE] sm:text-5xl">
            Transparencia total. Cero suscripciones.
          </h2>
          <p className="mt-3 text-sm text-[#E8DCC8]/80 sm:text-base">
            Precios definitivos en pesos colombianos para tu celebración de{' '}
            <span className="font-semibold text-[#C6A56B]">{activeCategoryLabel}</span> o cualquier tipo de evento.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {PORTAL_PLANS.map((code) => {
            const spec = RESTRUCTURED_PLANS[code];
            const isRecommended = code === 'experience';
            const isSelected = code === selectedPlan;

            return (
              <article
                key={code}
                className={`flex flex-col justify-between rounded-[2rem] border p-7 transition-all duration-300 sm:p-8 ${
                  isRecommended
                    ? 'border-[#C6A56B] bg-gradient-to-b from-[#1D1611] to-[#120E0B] shadow-[0_28px_70px_-28px_rgba(198,165,107,0.35)]'
                    : 'border-[#E8DCC8]/15 bg-[#15110E] hover:border-[#C6A56B]/55'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#C6A56B]">
                      Plan {spec.displayName}
                    </span>
                    {isRecommended ? (
                      <span className="rounded-full bg-[#C6A56B] px-3 py-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-[#0B0907]">
                        Experiencia Completa
                      </span>
                    ) : isSelected ? (
                      <span className="rounded-full border border-[#C6A56B]/50 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#C6A56B]">
                        Seleccionado
                      </span>
                    ) : null}
                  </div>

                  <h3 className="mt-4 font-serif text-2xl font-semibold text-[#FAF6EE] sm:text-3xl">
                    {spec.commercialTitle}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#E8DCC8]/75 sm:text-sm">
                    {spec.tagline}
                  </p>

                  <div className="mt-6 border-y border-[#E8DCC8]/12 py-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E8DCC8]/65">
                      Pago único por evento
                    </p>
                    <p className="play-tabular mt-1 font-serif text-4xl font-bold text-[#FAF6EE] sm:text-5xl">
                      {formatCop(spec.priceCop)}{' '}
                      <span className="font-sans text-xs font-medium text-[#E8DCC8]/65">COP</span>
                    </p>
                  </div>

                  {/* Capacidades técnicas verificadas del plan */}
                  <div className="mt-5 grid grid-cols-2 gap-2 text-[11px] text-[#E8DCC8]/80">
                    <div className="rounded-xl bg-[#0E0B09] px-3 py-2">
                      Hasta <strong className="text-[#FAF6EE]">{spec.maxGuests}</strong> invitados
                    </div>
                    <div className="rounded-xl bg-[#0E0B09] px-3 py-2">
                      Vigencia <strong className="text-[#FAF6EE]">{spec.invitationValidityDays}</strong> días
                    </div>
                    <div className="rounded-xl bg-[#0E0B09] px-3 py-2">
                      Marcos: <strong className="text-[#FAF6EE]">{spec.framesIncluded}</strong>
                    </div>
                    <div className="rounded-xl bg-[#0E0B09] px-3 py-2">
                      Entrega <strong className="text-[#FAF6EE]">{spec.deliveryHours}</strong>
                    </div>
                  </div>

                  <ul className="mt-5 space-y-2.5">
                    {PLAN_INCLUDED_ITEMS[code].map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-xs text-[#E8DCC8]/90 sm:text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 space-y-2.5">
                  <a
                    href={buildPlanWhatsApp(code)}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 text-xs font-bold uppercase tracking-[0.16em] transition ${
                      isRecommended
                        ? 'bg-[#C6A56B] text-[#0B0907] hover:bg-[#DFC08A]'
                        : 'border border-[#C6A56B]/60 bg-[#1B1510] text-[#FAF6EE] hover:bg-[#C6A56B] hover:text-[#0B0907]'
                    }`}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Contratar {spec.displayName}</span>
                  </a>

                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPlan(code);
                        scrollToScene('selector');
                      }}
                      className="font-semibold text-[#E8DCC8]/75 underline underline-offset-4 hover:text-[#C6A56B]"
                    >
                      Ver en configurador
                    </button>

                    <Link
                      to={buildCleanDemoHref(demoSlug, code)}
                      className="inline-flex items-center gap-1 font-semibold text-[#C6A56B] hover:text-[#FAF6EE]"
                    >
                      <span>Abrir demo</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
