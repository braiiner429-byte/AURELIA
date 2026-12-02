import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Sparkles } from 'lucide-react';
import {
  RESTRUCTURED_PLANS,
  type PlanCode,
} from '@/features/commercial/commercialCatalog';
import { formatCop, type CommercialPackage } from '@/features/commercial/api/commercialApi';

const ADVISOR_OPTIONS = [
  { id: 'invitation', label: 'Una invitación elegante', minPlan: 'essential' as PlanCode },
  { id: 'photos', label: 'Fotografías, historias y dedicatorias', minPlan: 'memories' as PlanCode },
  { id: 'live', label: 'Proyección automática de recuerdos', minPlan: 'memories' as PlanCode },
  { id: 'games', label: 'Aurevia Play con cuatro experiencias', minPlan: 'experience' as PlanCode },
];

const PLAN_RANK: Record<PlanCode, number> = {
  essential: 1,
  memories: 2,
  experience: 3,
  signature: 4,
};

interface CommercialAdvisorSectionProps {
  packages: CommercialPackage[];
  onSelectPackageForQuote: (packageId: string) => void;
}

export function CommercialAdvisorSection({
  packages,
  onSelectPackageForQuote,
}: CommercialAdvisorSectionProps) {
  const [selected, setSelected] = useState<string[]>(['invitation']);

  const toggleOption = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // Regla determinista (sin IA): elige el paquete mínimo que cubra todo lo seleccionado
  const recommendedCode = useMemo<PlanCode>(() => {
    let best: PlanCode = 'essential';
    for (const id of selected) {
      const opt = ADVISOR_OPTIONS.find((o) => o.id === id);
      if (opt && PLAN_RANK[opt.minPlan] > PLAN_RANK[best]) {
        best = opt.minPlan;
      }
    }
    return best;
  }, [selected]);

  const spec = RESTRUCTURED_PLANS[recommendedCode];
  const pkgMatch = packages.find((p) => p.code === recommendedCode);
  const priceCop = spec.priceCop;

  return (
    <div className="rounded-[2rem] border border-[#E5D8C5] bg-[#FAF7F2] p-6 text-[#342D27] shadow-luxury sm:p-10">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-4 lg:col-span-7">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#876637]">
            <Sparkles className="h-3.5 w-3.5" />
            Asesor de Celebración
          </p>
          <h3 className="font-serif text-3xl font-semibold text-[#342D27] sm:text-4xl">
            ¿Cómo sueñas tu celebración?
          </h3>
          <p className="text-xs leading-relaxed text-[#716457]">
            Marca lo que te gustaría vivir con tus invitados y te recomendaremos el paquete exacto que lo incluye, sin pagar de más.
          </p>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {ADVISOR_OPTIONS.map((opt) => {
              const checked = selected.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleOption(opt.id)}
                  className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-left text-xs font-semibold transition ${
                    checked
                      ? 'border-[#B99A65] bg-[#EDE2D2] text-[#342D27]'
                      : 'border-[#E5D8C5] bg-[#FFFDFA] text-[#68574A] hover:border-[#B99A65]'
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      checked ? 'text-[#876637]' : 'text-[#D9C8B3]'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-[#E5D8C5] bg-[#FFFDFA] p-6 lg:col-span-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#876637]">
            Paquete ideal para ti
          </p>
          <h4 className="mt-1 font-serif text-3xl font-bold text-[#342D27]">
            Aurevia {spec.displayName}
          </h4>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#876637]">
            {formatCop(priceCop)}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#716457]">
            {spec.commercialDescription}
          </p>

          <div className="mt-5 space-y-2.5">
            <Link
              to={spec.demoPath}
              className="block rounded-full bg-[#876637] py-3 text-center text-xs font-bold uppercase tracking-wider text-[#FFFDFA] transition hover:bg-[#68574A]"
            >
              Probar demostración {spec.displayName}
            </Link>
            <a
              href="#cotizador"
              onClick={() => onSelectPackageForQuote(pkgMatch?.id ?? recommendedCode)}
              className="block rounded-full border border-[#E5D8C5] py-2.5 text-center text-xs font-semibold text-[#68574A] transition hover:bg-[#FAF7F2]"
            >
              Solicitar cotización con {spec.displayName}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
