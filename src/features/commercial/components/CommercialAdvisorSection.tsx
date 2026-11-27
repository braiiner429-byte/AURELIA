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
  { id: 'photos', label: 'Fotografías de todos mis invitados', minPlan: 'memories' as PlanCode },
  { id: 'voice', label: 'Mensajes y felicitaciones de voz', minPlan: 'memories' as PlanCode },
  { id: 'tables', label: 'Organización de mesas', minPlan: 'experience' as PlanCode },
  { id: 'games', label: 'Juegos y concursos', minPlan: 'experience' as PlanCode },
  { id: 'dj', label: 'Votaciones musicales', minPlan: 'experience' as PlanCode },
  { id: 'screen', label: 'Pantalla gigante', minPlan: 'signature' as PlanCode },
  { id: 'full_av', label: 'Experiencia audiovisual completa', minPlan: 'signature' as PlanCode },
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
  const priceCop = pkgMatch?.price_cop ?? spec.priceCop;

  return (
    <div className="rounded-[2rem] border border-[#EDE5D8] bg-[#193B32] p-6 text-[#FAF8F3] shadow-luxury sm:p-10">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-4 lg:col-span-7">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#B99A61]">
            <Sparkles className="h-3.5 w-3.5" />
            Asesor de Celebración
          </p>
          <h3 className="font-serif text-3xl font-semibold text-white sm:text-4xl">
            ¿Cómo sueñas tu celebración?
          </h3>
          <p className="text-xs leading-relaxed text-[#EDE5D8]/85">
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
                      ? 'border-[#B99A61] bg-[#B99A61]/20 text-white'
                      : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      checked ? 'text-[#B99A61]' : 'text-white/35'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-[#B99A61]/45 bg-[#112922] p-6 lg:col-span-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#B99A61]">
            Paquete ideal para ti
          </p>
          <h4 className="mt-1 font-serif text-3xl font-bold text-white">
            Aurevia {spec.displayName}
          </h4>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#E7C873]">
            {formatCop(priceCop)}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#EDE5D8]/85">
            {spec.commercialDescription}
          </p>

          <div className="mt-5 space-y-2.5">
            <Link
              to={spec.demoPath}
              className="block rounded-full bg-[#B99A61] py-3 text-center text-xs font-bold uppercase tracking-wider text-[#193B32] transition hover:bg-[#FAF8F3]"
            >
              Probar demostración {spec.displayName}
            </Link>
            <a
              href="#cotizador"
              onClick={() => onSelectPackageForQuote(pkgMatch?.id ?? recommendedCode)}
              className="block rounded-full border border-white/25 py-2.5 text-center text-xs font-semibold text-white transition hover:bg-white/10"
            >
              Solicitar cotización con {spec.displayName}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
