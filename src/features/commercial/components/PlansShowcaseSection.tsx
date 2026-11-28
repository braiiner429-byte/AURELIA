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
    wrapper: 'border-[#E6D9BE] bg-[#FFFDF9] text-[#202320] hover:border-[#C5A059]',
    badge: 'bg-[#FAF3E3] text-[#826735]',
    accent: 'text-[#826735]',
    pillBg: 'bg-[#FAF8F3] text-[#202320]',
    ctaPrimary: 'bg-[#193B32] text-[#FAF8F3] hover:bg-[#235044]',
    ctaSecondary: 'border-[#E6D9BE] text-[#193B32] hover:bg-[#FAF8F3]',
  },
  memories: {
    wrapper: 'border-[#DFCDB8] bg-[#FCF7F0] text-[#202320] hover:border-[#B88B58]',
    badge: 'bg-[#F3E6D8] text-[#7A4E24]',
    accent: 'text-[#7A4E24]',
    pillBg: 'bg-white/90 text-[#202320]',
    ctaPrimary: 'bg-[#7A4E24] text-[#FAF8F3] hover:bg-[#613C1A]',
    ctaSecondary: 'border-[#DFCDB8] text-[#7A4E24] hover:bg-white',
  },
  experience: {
    wrapper: 'border-[#193B32] bg-[#193B32] text-[#FAF8F3] shadow-luxury',
    badge: 'bg-[#B99A61] text-[#193B32]',
    accent: 'text-[#B99A61]',
    pillBg: 'bg-white/10 text-[#FAF8F3]',
    ctaPrimary: 'bg-[#B99A61] text-[#193B32] hover:bg-[#FAF8F3]',
    ctaSecondary: 'border-white/25 text-[#FAF8F3] hover:bg-white/10',
  },
  signature: {
    wrapper: 'border-[#D4AF37]/50 bg-[#0F1115] text-[#FAF6EE] hover:border-[#D4AF37]',
    badge: 'bg-[#D4AF37]/20 text-[#E7C873] border border-[#D4AF37]/40',
    accent: 'text-[#E7C873]',
    pillBg: 'bg-white/5 text-[#FAF6EE]',
    ctaPrimary: 'bg-gradient-to-r from-[#D4AF37] to-[#E7C873] text-[#0B0B0D] hover:opacity-95',
    ctaSecondary: 'border-[#D4AF37]/40 text-[#E7C873] hover:bg-white/5',
  },
};

function GuidedBenefitIllustration({ plan }: { plan: StructuredPlanSpec }) {
  return (
    <div className="rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] p-5 text-[#202320]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#826735]">
          Ilustración del flujo real · Plan {plan.displayName}
        </span>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#585E58]">
          Ejemplo visual
        </span>
      </div>

      {plan.code === 'essential' && (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-[#D4AF37]/40 bg-[#0B0B0D] p-5 text-center text-[#FAF6EE]">
          <div className="flex h-14 w-14 rotate-45 items-center justify-center rounded-xl border border-[#E7C873] bg-[#D4AF37] text-[#0B0B0D] shadow-lg">
            <span className="-rotate-45 font-serif text-lg font-bold">XV</span>
          </div>
          <p className="text-xs font-semibold text-[#E7C873]">
            1. El invitado toca el sello → 2. El sobre se abre con música → 3. Confirma su asistencia en segundos.
          </p>
        </div>
      )}

      {plan.code === 'memories' && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#DFCDB8] bg-white p-3 text-center">
            <Camera className="mx-auto h-5 w-5 text-[#7A4E24]" />
            <p className="mt-1.5 text-xs font-bold">1. Toma su foto</p>
            <p className="text-[11px] text-[#585E58]">Elige uno de los 3 marcos personalizados.</p>
          </div>
          <div className="rounded-xl border border-[#DFCDB8] bg-white p-3 text-center">
            <Images className="mx-auto h-5 w-5 text-[#7A4E24]" />
            <p className="mt-1.5 text-xs font-bold">2. Crece la galería</p>
            <p className="text-[11px] text-[#585E58]">Aparece en vivo dentro de la invitación.</p>
          </div>
          <div className="rounded-xl border border-[#DFCDB8] bg-white p-3 text-center">
            <Mic className="mx-auto h-5 w-5 text-[#7A4E24]" />
            <p className="mt-1.5 text-xs font-bold">3. Deja su voz</p>
            <p className="text-[11px] text-[#585E58]">Graba un saludo especial para recordar.</p>
          </div>
        </div>
      )}

      {plan.code === 'experience' && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#193B32]/20 bg-white p-3 text-center">
            <Sparkles className="mx-auto h-5 w-5 text-[#193B32]" />
            <p className="mt-1.5 text-xs font-bold">1. Responde trivia</p>
            <p className="text-[11px] text-[#585E58]">Todos participan desde su celular.</p>
          </div>
          <div className="rounded-xl border border-[#193B32]/20 bg-white p-3 text-center">
            <Disc3 className="mx-auto h-5 w-5 text-[#193B32]" />
            <p className="mt-1.5 text-xs font-bold">2. Vota la música</p>
            <p className="text-[11px] text-[#585E58]">Eligen sus canciones favoritas para el DJ.</p>
          </div>
          <div className="rounded-xl border border-[#193B32]/20 bg-white p-3 text-center">
            <Trophy className="mx-auto h-5 w-5 text-[#193B32]" />
            <p className="mt-1.5 text-xs font-bold">3. Sube su mesa</p>
            <p className="text-[11px] text-[#585E58]">Compiten en la tabla de puntos en vivo.</p>
          </div>
        </div>
      )}

      {plan.code === 'signature' && (
        <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#0F1115] p-5 text-center text-[#FAF6EE]">
          <Monitor className="h-7 w-7 text-[#E7C873]" />
          <p className="text-xs font-semibold text-[#E7C873]">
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

  const orderedCodes: PlanCode[] = ['essential', 'memories', 'experience', 'signature'];

  const resolvePkg = (code: PlanCode) => {
    const found = packages.find((p) => p.code === code);
    const spec = RESTRUCTURED_PLANS[code];
    return {
      pkgId: found?.id ?? code,
      priceCop: found?.price_cop ?? spec.priceCop,
      spec,
    };
  };

  const expanded = resolvePkg(expandedCode);

  return (
    <div className="space-y-10">
      {/* Encabezado */}
      <RevealOnScroll variant="fade-up">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#826735]">
            Planes y Experiencias AUREVIA
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
            Cuatro maneras de celebrar. Una experiencia inolvidable.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#585E58]">
            Desde una invitación que enamora hasta una fiesta donde todos son protagonistas. Elige cómo quieres vivir tu celebración y nosotros personalizamos cada detalle.
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#EDE5D8] bg-[#FAF8F3] px-4 py-1 text-xs font-semibold text-[#193B32]">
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
                  isExpanded ? 'ring-2 ring-[#C5A059] ring-offset-2 ring-offset-[#FAF8F3]' : ''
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
                        <span className="rounded-full bg-[#B99A61] px-2.5 py-0.5 text-[10px] font-bold text-[#193B32]">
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
        className="rounded-[2rem] border border-[#EDE5D8] bg-white p-6 shadow-luxury sm:p-10"
      >
        {/* Tabs rápidos para cambiar de plan en el segundo nivel */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE5D8] pb-4">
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
                      ? 'bg-[#193B32] text-[#FAF8F3]'
                      : 'border border-[#EDE5D8] bg-[#FAF8F3] text-[#585E58] hover:text-[#193B32]'
                  }`}
                >
                  {s.displayName} · {formatCop(s.priceCop)}
                </button>
              );
            })}
          </div>
          {expanded.spec.recommended && (
            <span className="rounded-full bg-[#B99A61]/20 px-3 py-1 text-[11px] font-bold text-[#826735]">
              Opción Recomendada
            </span>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#826735]">
              Plan {expanded.spec.displayName} · {formatCop(expanded.priceCop)}
            </p>
            <h3 className="font-serif text-3xl font-semibold text-[#193B32]">
              {expanded.spec.commercialTitle}
            </h3>
            <p className="text-sm leading-relaxed text-[#585E58]">
              {expanded.spec.commercialDescription}
            </p>

            <GuidedBenefitIllustration plan={expanded.spec} />

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={expanded.spec.demoPath}
                className="inline-flex items-center gap-2 rounded-full bg-[#193B32] px-6 py-3 text-xs font-bold text-[#FAF8F3] transition hover:bg-[#235044]"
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
                className="inline-flex items-center gap-2 rounded-full border border-[#193B32]/30 bg-[#FAF8F3] px-5 py-3 text-xs font-semibold text-[#193B32] transition hover:bg-[#EDE5D8]"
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
                  className="rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3]/75 p-4"
                >
                  <div className="flex items-center gap-2 text-[#193B32]">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#B99A61]/20 text-[#826735]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h4 className="text-xs font-bold uppercase tracking-wider">{item.title}</h4>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#585E58]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* DESPLEGABLE: DETALLES DEL SERVICIO (Condiciones transparentes) */}
        <div className="mt-8 border-t border-[#EDE5D8] pt-5">
          <button
            type="button"
            onClick={() => setShowServiceDetails((v) => !v)}
            className="flex w-full items-center justify-between rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] px-5 py-3.5 text-left text-xs font-bold text-[#193B32] transition hover:bg-[#EDE5D8]/60"
          >
            <span>Detalles del servicio — Plan {expanded.spec.displayName} (condiciones transparentes antes de contratar)</span>
            {showServiceDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showServiceDetails && (
            <div className="mt-3 grid gap-4 rounded-2xl border border-[#EDE5D8] bg-white p-5 text-xs text-[#585E58] sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="font-bold text-[#193B32]">Capacidad y alcance</p>
                <p className="mt-1">Hasta {expanded.spec.maxGuests} invitados · {expanded.spec.framesIncluded > 0 ? `${expanded.spec.framesIncluded} marcos fotográficos personalizados` : 'Invitación digital sin cabina de marcos'}.</p>
              </div>
              <div>
                <p className="font-bold text-[#193B32]">Disponibilidad y álbum</p>
                <p className="mt-1">
                  Invitación activa por {expanded.spec.invitationValidityDays} días.{' '}
                  {expanded.spec.galleryDaysAfterEvent > 0
                    ? `Álbum descargable durante ${expanded.spec.galleryDaysAfterEvent} días tras el evento (${expanded.spec.storageGb} GB para fotos y audios).`
                    : 'No incluye galería colaborativa ni almacenamiento ilimitado.'}
                </p>
              </div>
              <div>
                <p className="font-bold text-[#193B32]">Entrega, ajustes y soporte</p>
                <p className="mt-1">
                  Entrega en {expanded.spec.deliveryHours} · {expanded.spec.adjustmentRounds} rondas de ajustes · Acompañamiento por WhatsApp ({expanded.spec.code === 'signature' ? 'incluye 1 sesión de preparación técnica' : 'soporte remoto en horario hábil'}).
                </p>
              </div>
              <div className="sm:col-span-2 lg:col-span-3 border-t border-[#EDE5D8] pt-3">
                <p className="font-bold text-[#193B32]">Privacidad, conexión y aclaraciones</p>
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
