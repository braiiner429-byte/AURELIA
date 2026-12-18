import { useState } from 'react';
import { Link } from 'react-router-dom';
import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Disc3,
  Download,
  ExternalLink,
  Film,
  Heart,
  Images,
  MapPin,
  Mic,
  Monitor,
  Music,
  Palette,
  PenTool,
  QrCode,
  Sparkles,
  Trophy,
  Utensils,
  Zap,
} from 'lucide-react';
import { RevealOnScroll } from '@/components/cinematic/RevealOnScroll';
import {
  COMMERCIAL_EXCLUSIONS,
  PUBLIC_PLAN_CODES,
  RESTRUCTURED_PLANS,
  type PlanBenefitHighlight,
  type PlanCode,
  type StructuredPlanSpec,
} from '@/features/commercial/commercialCatalog';
import { formatCop, type CommercialPackage } from '@/features/commercial/api/commercialApi';

const ICON_MAP: Record<PlanBenefitHighlight['iconKey'], typeof Sparkles> = {
  sparkles: Sparkles,
  music: Music,
  palette: Palette,
  map: MapPin,
  check: Check,
  clock: Clock,
  camera: Camera,
  images: Images,
  mic: Mic,
  heart: Heart,
  pen: PenTool,
  qr: QrCode,
  download: Download,
  table: Utensils,
  trophy: Trophy,
  zap: Zap,
  compass: Compass,
  disc: Disc3,
  monitor: Monitor,
  film: Film,
};

const PLAN_CARD_THEMES: Record<
  PlanCode,
  { wrapper: string; badge: string; accent: string; pillBg: string; ctaPrimary: string; ctaSecondary: string }
> = {
  essential: {
    wrapper: 'border-[#E5D8C5] bg-[#FFFDF9] text-[#342D27] hover:border-[#C5A059]',
    badge: 'bg-[#EDE2D2] text-[#876637]',
    accent: 'text-[#876637]',
    pillBg: 'bg-[#FFFDFA] text-[#342D27]',
    ctaPrimary: 'bg-[#68574A] text-[#FFFDFA] hover:bg-[#342D27]',
    ctaSecondary: 'border-[#E5D8C5] text-[#68574A] hover:bg-[#FFFDFA]',
  },
  memories: {
    wrapper: 'border-[#E5D8C5] bg-[#FCF7F0] text-[#342D27] hover:border-[#B88B58]',
    badge: 'bg-[#EDE2D2] text-[#68574A]',
    accent: 'text-[#68574A]',
    pillBg: 'bg-white/90 text-[#342D27]',
    ctaPrimary: 'bg-[#68574A] text-[#FFFDFA] hover:bg-[#342D27]',
    ctaSecondary: 'border-[#E5D8C5] text-[#68574A] hover:bg-white',
  },
  experience: {
    wrapper: 'border-[#D9C8B3] bg-[#EDE2D2] text-[#342D27] shadow-luxury hover:border-[#B99A65]',
    badge: 'bg-[#FFFDFA] text-[#68574A]',
    accent: 'text-[#68574A]',
    pillBg: 'bg-[#FFFDFA]/80 text-[#342D27]',
    ctaPrimary: 'bg-[#876637] text-[#FFFDFA] hover:bg-[#68574A]',
    ctaSecondary: 'border-[#B99A65]/50 text-[#68574A] hover:bg-[#FFFDFA]/70',
  },
  signature: {
    wrapper: 'border-[#B99A65]/50 bg-[#FAF7F2] text-[#FAF6EE] hover:border-[#B99A65]',
    badge: 'bg-[#B99A65]/20 text-[#876637] border border-[#B99A65]/40',
    accent: 'text-[#876637]',
    pillBg: 'bg-white/5 text-[#FAF6EE]',
    ctaPrimary: 'bg-gradient-to-r from-[#B99A65] to-[#876637] text-[#FFFDFA] hover:opacity-95',
    ctaSecondary: 'border-[#B99A65]/40 text-[#876637] hover:bg-white/5',
  },
};

function GuidedBenefitIllustration({ plan }: { plan: StructuredPlanSpec }) {
  return (
    <div className="rounded-2xl border border-[#EDE2D2] bg-[#FFFDFA] p-5 text-[#342D27]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#876637]">
          Ilustración del flujo real · Plan {plan.displayName}
        </span>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#716457]">
          Ejemplo visual
        </span>
      </div>

      {plan.code === 'essential' && (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] p-5 text-center text-[#342D27]">
          <div className="flex h-14 w-14 rotate-45 items-center justify-center rounded-xl border border-[#B99A65] bg-[#EDE2D2] text-[#68574A] shadow-sm">
            <span className="-rotate-45 font-serif text-lg font-bold">R</span>
          </div>
          <p className="text-xs font-semibold text-[#876637]">
            1. Comparte tu invitación → 2. Cada invitado responde Sí o No → 3. Consulta las respuestas en Mi celebración.
          </p>
        </div>
      )}

      {plan.code === 'memories' && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E5D8C5] bg-white p-3 text-center">
            <Camera className="mx-auto h-5 w-5 text-[#68574A]" />
            <p className="mt-1.5 text-xs font-bold">1. Toma su foto</p>
            <p className="text-[11px] text-[#716457]">Elige uno de los 3 marcos personalizados.</p>
          </div>
          <div className="rounded-xl border border-[#E5D8C5] bg-white p-3 text-center">
            <Images className="mx-auto h-5 w-5 text-[#68574A]" />
            <p className="mt-1.5 text-xs font-bold">2. Crece la galería</p>
            <p className="text-[11px] text-[#716457]">Aparece en vivo dentro de la invitación.</p>
          </div>
          <div className="rounded-xl border border-[#E5D8C5] bg-white p-3 text-center">
            <Monitor className="mx-auto h-5 w-5 text-[#68574A]" />
            <p className="mt-1.5 text-xs font-bold">3. Recuerdos en Live</p>
            <p className="text-[11px] text-[#716457]">Proyecta fotografías y dedicatorias autorizadas.</p>
          </div>
        </div>
      )}

      {plan.code === 'experience' && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] p-3 text-center">
            <Sparkles className="mx-auto h-5 w-5 text-[#876637]" />
            <p className="mt-1.5 text-xs font-bold">1. Responde trivia</p>
            <p className="text-[11px] text-[#716457]">Diez preguntas personalizadas.</p>
          </div>
          <div className="rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] p-3 text-center">
            <Camera className="mx-auto h-5 w-5 text-[#876637]" />
            <p className="mt-1.5 text-xs font-bold">2. Juega a tu ritmo</p>
            <p className="text-[11px] text-[#716457]">Dilema, fotos y mensaje secreto.</p>
          </div>
          <div className="rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] p-3 text-center">
            <Trophy className="mx-auto h-5 w-5 text-[#876637]" />
            <p className="mt-1.5 text-xs font-bold">3. Resultados oficiales</p>
            <p className="text-[11px] text-[#716457]">Sorteo al cierre si hay empate.</p>
          </div>
        </div>
      )}

      {plan.code === 'signature' && (
        <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-[#B99A65]/40 bg-[#FAF7F2] p-5 text-center text-[#FAF6EE]">
          <Monitor className="h-7 w-7 text-[#876637]" />
          <p className="text-xs font-semibold text-[#876637]">
            Fotos, dedicatorias, ruleta, votaciones y hora loca proyectadas al instante en la pantalla gigante del salón.
          </p>
        </div>
      )}
    </div>
  );
}

interface PlansShowcaseSectionProps {
  packages: CommercialPackage[];
  onSelectPackageForQuote?: (packageId: string) => void;
}

export function PlansShowcaseSection({
  packages,
  onSelectPackageForQuote,
}: PlansShowcaseSectionProps) {
  const [expandedCode, setExpandedCode] = useState<PlanCode>('experience');
  const [showServiceDetails, setShowServiceDetails] = useState(false);

  const orderedCodes: PlanCode[] = PUBLIC_PLAN_CODES;

  const resolvePkg = (code: PlanCode) => {
    const found = packages.find((p) => p.code === code);
    const spec = RESTRUCTURED_PLANS[code];
    return {
      pkgId: found?.id ?? code,
      priceCop: spec.priceCop,
      spec,
    };
  };

  const expanded = resolvePkg(expandedCode);

  return (
    <div className="space-y-10">
      {/* Encabezado */}
      <RevealOnScroll variant="fade-up">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#876637]">
            Planes y Experiencias AUREVIA
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#68574A] sm:text-5xl">
            Tres maneras de celebrar. Una experiencia inolvidable.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#716457]">
            Desde una invitación que enamora hasta una fiesta donde todos son protagonistas. Elige cómo quieres vivir tu celebración y nosotros personalizamos cada detalle.
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#EDE2D2] bg-[#FFFDFA] px-4 py-1 text-xs font-semibold text-[#68574A]">
            Un solo pago por celebración. Sin instalar aplicaciones.
          </p>
        </div>
      </RevealOnScroll>

      {/* PRIMER NIVEL: 4 Tarjetas Compactas */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {orderedCodes.map((code, idx) => {
          const { pkgId, priceCop, spec } = resolvePkg(code);
          const theme = PLAN_CARD_THEMES[code];
          const isExpanded = expandedCode === code;

          return (
            <RevealOnScroll key={code} variant="fade-up" delayMs={idx * 70}>
              <article
                className={`flex h-full flex-col justify-between overflow-hidden rounded-3xl border transition duration-300 hover:-translate-y-1 ${theme.wrapper} ${
                  isExpanded ? 'ring-2 ring-[#C5A059] ring-offset-2 ring-offset-[#FFFDFA]' : ''
                }`}
              >
                <div>
                  <div className="relative h-40 w-full overflow-hidden">
                    <img
                      src={spec.coverImageUrl}
                      alt={`${spec.displayName} · ${spec.demoEventLabel}`}
                      className="h-full w-full object-cover object-top"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${theme.badge}`}>
                        {spec.displayName}
                      </span>
                      {spec.recommended && (
                        <span className="rounded-full bg-[#B99A65] px-2.5 py-0.5 text-[10px] font-bold text-[#68574A]">
                          Recomendado
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-5">
                    <p className="font-serif text-3xl font-semibold">{formatCop(priceCop)}</p>
                    <h3 className={`mt-1.5 text-sm font-bold ${theme.accent}`}>
                      {spec.commercialTitle}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed opacity-85">
                      {spec.tagline}
                    </p>

                    <ul className="mt-4 space-y-2 text-xs leading-snug">
                      {spec.features.slice(0, 4).map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${theme.accent}`} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-2 px-5 pb-5">
                  <Link
                    to={spec.demoPath}
                    className={`block rounded-full py-2.5 text-center text-xs font-bold uppercase tracking-wider transition ${theme.ctaPrimary}`}
                  >
                    Ver demostración
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedCode(code);
                      document.getElementById('plan-detail-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className={`block w-full rounded-full border py-2 text-center text-[11px] font-semibold transition ${theme.ctaSecondary}`}
                  >
                    Conocer todos los beneficios
                  </button>
                  <a
                    href={buildAureviaWhatsAppUrl(
                      `Hola AUREVIA, me interesa el paquete ${spec.displayName} y quiero solicitar cotización para mi evento.`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onSelectPackageForQuote?.(pkgId)}
                    className="block pt-1 text-center text-[11px] font-semibold underline underline-offset-4 opacity-80 hover:opacity-100"
                  >
                    Solicitar cotización
                  </a>
                </div>
              </article>
            </RevealOnScroll>
          );
        })}
      </div>

      {/* SEGUNDO NIVEL: Presentación Completa del Plan Seleccionado */}
      <div
        id="plan-detail-panel"
        className="rounded-[2rem] border border-[#EDE2D2] bg-white p-6 shadow-luxury sm:p-10"
      >
        {/* Tabs rápidos para cambiar de plan en el segundo nivel */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE2D2] pb-4">
          <div className="flex flex-wrap gap-2">
            {orderedCodes.map((code) => {
              const s = RESTRUCTURED_PLANS[code];
              const active = expandedCode === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setExpandedCode(code)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#68574A] text-[#FFFDFA]'
                      : 'border border-[#EDE2D2] bg-[#FFFDFA] text-[#716457] hover:text-[#68574A]'
                  }`}
                >
                  {s.displayName} · {formatCop(s.priceCop)}
                </button>
              );
            })}
          </div>
          {expanded.spec.recommended && (
            <span className="rounded-full bg-[#B99A65]/20 px-3 py-1 text-[11px] font-bold text-[#876637]">
              Opción Recomendada
            </span>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#876637]">
              Plan {expanded.spec.displayName} · {formatCop(expanded.priceCop)}
            </p>
            <h3 className="font-serif text-3xl font-semibold text-[#68574A]">
              {expanded.spec.commercialTitle}
            </h3>
            <p className="text-sm leading-relaxed text-[#716457]">
              {expanded.spec.commercialDescription}
            </p>

            <GuidedBenefitIllustration plan={expanded.spec} />

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={expanded.spec.demoPath}
                className="inline-flex items-center gap-2 rounded-full bg-[#68574A] px-6 py-3 text-xs font-bold text-[#FFFDFA] transition hover:bg-[#342D27]"
              >
                {expanded.spec.primaryCtaLabel}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <a
                href={buildAureviaWhatsAppUrl(
                  `Hola AUREVIA, quiero solicitar información y disponibilidad del paquete ${expanded.spec.displayName}.`,
                )}
                target="_blank"
                rel="noreferrer"
                onClick={() => onSelectPackageForQuote?.(expanded.pkgId)}
                className="inline-flex items-center gap-2 rounded-full border border-[#68574A]/30 bg-[#FFFDFA] px-5 py-3 text-xs font-semibold text-[#68574A] transition hover:bg-[#EDE2D2]"
              >
                {expanded.spec.secondaryCtaLabel}
              </a>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
            {expanded.spec.benefitHighlights.map((item) => {
              const Icon = ICON_MAP[item.iconKey] ?? Sparkles;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#EDE2D2] bg-[#FFFDFA]/75 p-4"
                >
                  <div className="flex items-center gap-2 text-[#68574A]">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#B99A65]/20 text-[#876637]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h4 className="text-xs font-bold uppercase tracking-wider">{item.title}</h4>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#716457]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* DESPLEGABLE: DETALLES DEL SERVICIO (Condiciones transparentes) */}
        <div className="mt-8 border-t border-[#EDE2D2] pt-5">
          <button
            type="button"
            onClick={() => setShowServiceDetails((v) => !v)}
            className="flex w-full items-center justify-between rounded-2xl border border-[#EDE2D2] bg-[#FFFDFA] px-5 py-3.5 text-left text-xs font-bold text-[#68574A] transition hover:bg-[#EDE2D2]/60"
          >
            <span>Detalles del servicio — Plan {expanded.spec.displayName} (condiciones transparentes antes de contratar)</span>
            {showServiceDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showServiceDetails && (
            <div className="mt-3 grid gap-4 rounded-2xl border border-[#EDE2D2] bg-white p-5 text-xs text-[#716457] sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="font-bold text-[#68574A]">Capacidad y alcance</p>
                <p className="mt-1">Hasta {expanded.spec.maxGuests} invitados · {expanded.spec.framesIncluded > 0 ? `${expanded.spec.framesIncluded} marcos fotográficos personalizados` : 'Invitación digital sin cabina de marcos'}.</p>
              </div>
              <div>
                <p className="font-bold text-[#68574A]">Disponibilidad y álbum</p>
                <p className="mt-1">
                  Invitación activa por {expanded.spec.invitationValidityDays} días.{' '}
                  {expanded.spec.galleryDaysAfterEvent > 0
                    ? `Álbum descargable durante ${expanded.spec.galleryDaysAfterEvent} días tras el evento (${expanded.spec.storageGb} GB para fotos y audios).`
                    : 'No incluye galería colaborativa ni almacenamiento ilimitado.'}
                </p>
              </div>
              <div>
                <p className="font-bold text-[#68574A]">Entrega, ajustes y soporte</p>
                <p className="mt-1">
                  Entrega en {expanded.spec.deliveryHours} · {expanded.spec.adjustmentRounds} rondas de ajustes · Acompañamiento por WhatsApp ({expanded.spec.code === 'signature' ? 'incluye 1 sesión de preparación técnica' : 'soporte remoto en horario hábil'}).
                </p>
              </div>
              <div className="sm:col-span-2 lg:col-span-3 border-t border-[#EDE2D2] pt-3">
                <p className="font-bold text-[#68574A]">Privacidad, conexión y aclaraciones</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  <li>Moderación previa disponible para fotos, mensajes escritos y grabaciones de voz antes de mostrarse.</li>
                  {COMMERCIAL_EXCLUSIONS.map((exc) => (
                    <li key={exc}>{exc}</li>
                  ))}
                  <li>No se promete disponibilidad permanente ni almacenamiento ilimitado; te recomendamos descargar tus recuerdos antes del cierre de vigencia.</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
