import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Sparkles, Tag } from 'lucide-react';
import {
  findBetterPackageRecommendation,
  loadConfigurableServices,
  loadPromotions,
  validateServiceDependencies,
  type PlanCode,
} from '@/features/commercial/commercialCatalog';
import { formatCop } from '@/features/commercial/api/commercialApi';
import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';

interface CustomExperienceBuilderProps {
  planPricesOverride?: Partial<Record<PlanCode, number>>;
  onSelectRecommendedPackage?: (code: PlanCode) => void;
  onPromoApplied?: (promo: { code: string; discountCop: number; extraBenefit: string } | null) => void;
}

export function CustomExperienceBuilder({
  planPricesOverride,
  onSelectRecommendedPackage,
  onPromoApplied,
}: CustomExperienceBuilderProps) {
  const services = useMemo(() => loadConfigurableServices(), []);
  const promos = useMemo(() => loadPromotions(), []);

  const [selectedIds, setSelectedIds] = useState<string[]>([
    'memories_qr',
    'play_games',
  ]);
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [appliedDiscountCop, setAppliedDiscountCop] = useState(0);

  const toggleService = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const subtotal = services
    .filter((s) => selectedIds.includes(s.id))
    .reduce((acc, s) => acc + s.priceCop, 0);

  const depCheck = validateServiceDependencies(selectedIds, services);
  const betterPlan = findBetterPackageRecommendation(
    selectedIds,
    subtotal,
    planPricesOverride,
  );

  const finalTotal = Math.max(0, subtotal - appliedDiscountCop);

  const applyPromoCode = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedDiscountCop(0);
      setPromoFeedback(null);
      onPromoApplied?.(null);
      return;
    }

    const found = promos.find(
      (p) => p.code.toUpperCase() === code && p.authorized,
    );
    if (!found) {
      setAppliedDiscountCop(0);
      onPromoApplied?.(null);
      setPromoFeedback({
        tone: 'err',
        text: 'Código no válido, vencido o aún pendiente de autorización.',
      });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (
      (found.validFrom && today < found.validFrom) ||
      (found.validUntil && today > found.validUntil) ||
      (found.maxUses > 0 && found.currentUses >= found.maxUses)
    ) {
      setAppliedDiscountCop(0);
      onPromoApplied?.(null);
      setPromoFeedback({
        tone: 'err',
        text: 'Esta promoción superó su vigencia o límite de uso.',
      });
      return;
    }

    const discount =
      found.discountType === 'percent'
        ? Math.round((subtotal * found.discountValue) / 100)
        : found.discountValue;

    setAppliedDiscountCop(discount);
    onPromoApplied?.({
      code: found.code,
      discountCop: discount,
      extraBenefit: found.extraBenefit,
    });
    setPromoFeedback({
      tone: 'ok',
      text: `Promoción "${found.title}" aplicada (-${formatCop(discount)})${found.extraBenefit ? ` · Incluye: ${found.extraBenefit}` : ''}.`,
    });
  };

  return (
    <div className="space-y-5 rounded-[2rem] border border-[#EDE5D8] bg-white p-6 shadow-luxury sm:p-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#826735]">
          Arma tu celebración a medida
        </p>
        <h3 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
          Crea tu propia experiencia
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#585E58]">
          Elige únicamente los servicios que necesitas, incluso sin contratar invitación digital. Si un paquete existente te ofrece lo mismo por menos valor, te lo indicaremos al instante.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((srv) => {
          const active = selectedIds.includes(srv.id);
          return (
            <button
              key={srv.id}
              type="button"
              onClick={() => toggleService(srv.id)}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-[#193B32] bg-[#193B32]/5 shadow-sm'
                  : 'border-[#EDE5D8] bg-[#FAF8F3] hover:border-[#B99A61]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-[#193B32]">{srv.name}</span>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? 'border-[#193B32] bg-[#193B32] text-white'
                        : 'border-[#D5CBB8] bg-white'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#585E58]">
                  {srv.description}
                </p>
              </div>
              <p className="mt-3 font-mono text-sm font-bold text-[#826735]">
                {formatCop(srv.priceCop)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Validación de dependencias */}
      {!depCheck.valid && (
        <div className="space-y-1 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          {depCheck.warnings.map((w) => (
            <p key={w} className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              {w}
            </p>
          ))}
        </div>
      )}

      {/* Recomendación automática si un paquete sale más económico */}
      {betterPlan && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B99A61] bg-[#193B32] p-4 text-[#FAF8F3]">
          <div className="space-y-0.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B99A61]">
              <Sparkles className="h-3.5 w-3.5" />
              Ahorro Inteligente Detectado
            </p>
            <p className="text-xs">
              El paquete <strong>{betterPlan.plan.displayName}</strong> ({formatCop(betterPlan.effectivePriceCop)}) incluye estas mismas funcionalidades y te ahorra{' '}
              <strong>{formatCop(betterPlan.savingsCop)}</strong>.
            </p>
          </div>
          <a
            href="#paquetes"
            onClick={() => onSelectRecommendedPackage?.(betterPlan.plan.code)}
            className="rounded-full bg-[#B99A61] px-4 py-2 text-xs font-bold text-[#193B32] transition hover:bg-[#FAF8F3]"
          >
            Elegir paquete {betterPlan.plan.displayName}
          </a>
        </div>
      )}

      {/* Código promocional opcional */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EDE5D8] pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Tag className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#826735]" />
            <input
              type="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="Código promocional (opcional)"
              className="rounded-full border border-[#EDE5D8] bg-[#FAF8F3] py-1.5 pl-8 pr-3 text-xs uppercase"
            />
          </div>
          <button
            type="button"
            onClick={applyPromoCode}
            className="rounded-full border border-[#193B32]/30 px-3.5 py-1.5 text-xs font-semibold text-[#193B32] hover:bg-[#EDE5D8]/60"
          >
            Aplicar código
          </button>
          {promoFeedback && (
            <span
              className={`text-[11px] font-semibold ${
                promoFeedback.tone === 'ok' ? 'text-emerald-800' : 'text-rose-700'
              }`}
            >
              {promoFeedback.text}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-[#585E58]">
              Total experiencia a medida
            </p>
            <p className="font-serif text-3xl font-semibold text-[#193B32]">
              {formatCop(finalTotal)}
            </p>
          </div>
          {selectedIds.length > 0 && (
            <a
              href={buildAureviaWhatsAppUrl(
                `Hola AUREVIA, armé una experiencia a medida (${services
                  .filter((s) => selectedIds.includes(s.id))
                  .map((s) => s.name)
                  .join(', ')}) por ${formatCop(finalTotal)}. Quisiera cotizar disponibilidad.`,
              )}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-[#193B32] px-5 py-2.5 text-xs font-bold text-[#FAF8F3] transition hover:bg-[#235044]"
            >
              Cotizar por WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
