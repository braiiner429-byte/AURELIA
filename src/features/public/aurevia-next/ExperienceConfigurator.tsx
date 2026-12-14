import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  Check,
  Eye,
  Film,
  Gamepad2,
  MailOpen,
  MessageCircle,
  MonitorPlay,
} from 'lucide-react';
import {
  formatPlanPriceLabel,
  RESTRUCTURED_PLANS,
} from '@/features/commercial/commercialCatalog';
import { CELEBRATION_SHOWROOM_CATEGORIES } from '@/features/demo/experiencesCatalog';
import { AureviaEmblemAnimated } from './AureviaEmblemAnimated';
import { EditorialPicture } from './EditorialPicture';
import {
  PLAN_COMMERCIAL_SUMMARY,
  PLAN_INCLUDED_ITEMS,
  PLAN_PRIMARY_CTA,
  PORTAL_PLANS,
  type CommercialExperienceJourney,
} from './useCommercialExperienceJourney';

const LazyShowroomStylePreviewModal = lazy(() =>
  import('@/features/public/components/ShowroomStylePreviewModal').then((m) => ({
    default: m.ShowroomStylePreviewModal,
  })),
);

interface ExperienceConfiguratorProps {
  journey: CommercialExperienceJourney;
  standalone?: boolean;
}

/**
 * ESCENA 11 — CONFIGURADOR INTELIGENTE EN 6 PASOS (`ExperienceConfigurator`)
 * Motor único compartido entre `/` (`#personaliza` / `#selector`) y `/experiencias?cat=...&plan=...`.
 * Conserva las 18 combinaciones comerciales, parámetros URL y demostraciones reales con estética editorial.
 */
export function ExperienceConfigurator({
  journey,
  standalone = false,
}: ExperienceConfiguratorProps) {
  const {
    selectedCategory,
    setSelectedCategory,
    selectedPlan,
    setSelectedPlan,
    selectedStyle,
    setSelectedStyleId,
    previewingStyle,
    setPreviewingStyle,
    categoryInfo,
    demoEvent,
    screenRoute,
    planSpec,
    activeCover,
    categoryIdentity,
    demoPortalHref,
    socialDemoHref,
    playDemoHref,
    categoryStyles,
    whatsappUrl,
  } = journey;

  return (
    <section
      id="personaliza"
      className="scroll-mt-16 relative bg-[#FAF7F2] text-[#342D27]"
    >
      {/* Alias de ancla conservado para compatibilidad con enlaces existentes */}
      <div id="selector" className="scroll-mt-16" />

      {standalone && (
        <header className="sticky top-0 z-40 border-b border-[#342D27]/12 bg-[#FAF7F2]/95 px-4 py-3 backdrop-blur-md sm:px-8">
          <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                to="/"
                className="inline-flex shrink-0 items-center gap-1.5 border border-[#342D27]/20 bg-[#FFFDFA] px-3 py-1.5 text-xs font-medium text-[#342D27] transition hover:border-[#B99A65]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#876637]" />
                <span className="sm:hidden">Inicio</span>
                <span className="hidden sm:inline">Experiencia completa</span>
              </Link>
              <AureviaEmblemAnimated tone="dark" size="nav" />
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 bg-[#211C18] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition hover:bg-[#B99A65] hover:text-[#080808] sm:text-[11px]"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#D7BD91]" />
              <span className="hidden sm:inline">Contratar plan</span>
              <span className="sm:hidden">Cotizar</span>
            </a>
          </div>
        </header>
      )}

      <div className="mx-auto max-w-[1380px] px-5 py-20 sm:px-9 sm:py-28">
        {/* Encabezado editorial */}
        <div className="flex flex-col items-start justify-between gap-6 border-b border-[#342D27]/12 pb-10 lg:flex-row lg:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#876637]">
              {standalone
                ? 'Portal Oficial de Experiencias · 24 Combinaciones'
                : 'Personalización a Medida · Configurador Inteligente'}
            </p>
            <h2 className="mt-3 font-serif text-4xl font-light leading-[0.98] tracking-[-0.02em] text-[#342D27] sm:text-6xl">
              Configura tu celebración{' '}
              <span className="italic text-[#876637]">paso a paso.</span>
            </h2>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-[#342D27]/76">
            Elige tu celebración, explora el estilo visual y compara los cuatro planes oficiales para
            probar la demostración exacta antes de contratar.
          </p>
        </div>

        {/* Matriz editorial de los 6 pasos */}
        <div className="mt-12 grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* COLUMNA IZQUIERDA: Pasos 1, 2 y 3 (Selección) */}
          <div className="space-y-9 lg:col-span-6">
            {/* PASO 1: Categoría */}
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#876637]">
                Paso 01 · Selecciona categoría de celebración
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CELEBRATION_SHOWROOM_CATEGORIES.map((cat) => {
                  const active = cat.id === selectedCategory;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`min-h-[44px] border px-3.5 py-2.5 text-left text-xs font-semibold uppercase tracking-[0.12em] transition ${
                        active
                          ? 'border-[#211C18] bg-[#211C18] text-[#FAF7F2]'
                          : 'border-[#342D27]/18 bg-[#FFFDFA] text-[#342D27]/80 hover:border-[#B99A65]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PASO 2: Diseño o estilo disponible */}
            {categoryStyles.length > 0 && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#876637]">
                    Paso 02 · Selecciona diseño o estilo disponible
                  </p>
                  {selectedStyle && (
                    <button
                      type="button"
                      onClick={() => setPreviewingStyle(selectedStyle)}
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#876637] underline underline-offset-4 hover:text-[#342D27]"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Vista previa del estilo</span>
                    </button>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {categoryStyles.map((st) => {
                    const active = selectedStyle?.id === st.id;
                    const swatch =
                      st.paletteSwatches[st.paletteSwatches.length - 1]?.color ?? '#B99A65';
                    return (
                      <button
                        key={st.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedStyleId(st.id)}
                        className={`inline-flex min-h-[38px] items-center gap-2 border px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'border-[#B99A65] bg-[#EDE2D2] text-[#342D27]'
                            : 'border-[#342D27]/15 bg-[#FFFDFA] text-[#342D27]/78 hover:border-[#B99A65]/65'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 border border-[#342D27]/25"
                          style={{ backgroundColor: swatch }}
                        />
                        <span>{st.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PASO 3: Plan oficial */}
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#876637]">
                Paso 03 · Selecciona plan oficial (pago único)
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PORTAL_PLANS.map((code) => {
                  const spec = RESTRUCTURED_PLANS[code];
                  const active = selectedPlan === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedPlan(code)}
                      className={`border p-3 text-left transition sm:p-3.5 ${
                        active
                          ? 'border-[#B99A65] bg-[#211C18] text-[#FAF7F2]'
                          : 'border-[#342D27]/18 bg-[#FFFDFA] text-[#342D27] hover:border-[#B99A65]'
                      }`}
                    >
                      <span
                        className={`block text-[10px] font-semibold uppercase tracking-[0.18em] ${
                          active ? 'text-[#D7BD91]' : 'text-[#876637]'
                        }`}
                      >
                        {spec.displayName}
                      </span>
                      <span
                        className={`play-tabular mt-1.5 block font-serif font-semibold ${
                          spec.pricePending ? 'text-sm italic leading-snug' : 'text-lg sm:text-xl'
                        }`}
                      >
                        {formatPlanPriceLabel(spec)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PASO 4: Servicios incluidos */}
            <div className="border-t border-[#342D27]/12 pt-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#876637]">
                Paso 04 · Servicios incluidos en {planSpec.displayName}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#342D27]/78 sm:text-sm">
                {PLAN_COMMERCIAL_SUMMARY[selectedPlan]}
              </p>

              <ul className="mt-4 space-y-2.5">
                {PLAN_INCLUDED_ITEMS[selectedPlan].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-xs text-[#342D27] sm:text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#876637]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* COLUMNA DERECHA: Composición visual reactiva + Paso 5 (Demostración) + Paso 6 (Contratar) */}
          <div className="lg:col-span-6">
            <div
              className="border bg-[#FFFDFA] p-5 shadow-[0_32px_80px_-38px_rgba(33,28,24,0.24)] sm:p-8"
              style={{ borderColor: categoryIdentity.border }}
            >
              {/* Fotografía editorial con altura generosa en móvil para evitar solapamientos */}
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#141210] sm:aspect-[16/10]">
                <EditorialPicture
                  src={activeCover.src}
                  alt={activeCover.alt}
                  loading={standalone ? 'eager' : 'lazy'}
                  style={{ objectPosition: categoryInfo.objectPosition ?? 'center' }}
                  className="h-full w-full rounded-none object-cover transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080808]/90 via-[#080808]/25 to-transparent" />

                <div className="absolute left-3.5 top-3.5 max-w-[85%] truncate bg-[#080808]/80 px-3 py-1 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#D7BD91] backdrop-blur-sm">
                  {categoryInfo.label} · {selectedStyle?.name ?? categoryIdentity.identityName}
                </div>

                <div className="absolute inset-x-5 bottom-4 flex flex-wrap items-end justify-between gap-2 text-[#FAF7F2]">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.24em] text-[#EDE2D2]/85">
                      {demoEvent.config.title}
                    </p>
                    <h3 className="font-serif text-3xl font-light sm:text-4xl">
                      {demoEvent.coupleOrHonoree}
                    </h3>
                  </div>

                  <div className="text-right">
                    <span className="block text-[9.5px] uppercase tracking-[0.2em] text-[#D7BD91]">
                      Plan {planSpec.displayName}
                    </span>
                    <span
                      className={`play-tabular font-serif font-semibold text-[#FAF7F2] ${
                        planSpec.pricePending ? 'text-xl italic' : 'text-3xl'
                      }`}
                    >
                      {formatPlanPriceLabel(planSpec)}
                    </span>
                  </div>
                </div>
              </div>

              {/* PASO 5: Explorar la demostración (24 combinaciones + módulos reales del plan) */}
              <div className="mt-6 border-b border-[#342D27]/12 pb-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#876637]">
                  Paso 05 · Explora la demostración funcional
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    to={demoPortalHref}
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#342D27]/20 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#342D27] transition hover:border-[#B99A65]"
                  >
                    <MailOpen className="h-3.5 w-3.5 text-[#876637]" />
                    <span>Invitación &amp; RSVP</span>
                  </Link>

                  {planSpec.permissions.liveGallery && (
                    <Link
                      to={socialDemoHref}
                      className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#342D27]/20 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#342D27] transition hover:border-[#B99A65]"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#876637]" />
                      <span>Aurevia Social</span>
                    </Link>
                  )}

                  {planSpec.permissions.games && (
                    <Link
                      to={playDemoHref}
                      className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#342D27]/20 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#342D27] transition hover:border-[#B99A65]"
                    >
                      <Gamepad2 className="h-3.5 w-3.5 text-[#876637]" />
                      <span>Aurevia Play</span>
                    </Link>
                  )}

                  {planSpec.permissions.bigScreen && (
                    <Link
                      to={screenRoute}
                      className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#342D27]/20 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#342D27] transition hover:border-[#B99A65]"
                    >
                      <MonitorPlay className="h-3.5 w-3.5 text-[#876637]" />
                      <span>Aurevia Live 16:9</span>
                    </Link>
                  )}
                </div>

                {planSpec.permissions.film && (
                  <p className="mt-3 flex items-start gap-2 border border-[#B99A65]/45 bg-[#FAF7F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#342D27]">
                    <Film className="mt-0.5 h-4 w-4 shrink-0 text-[#876637]" />
                    <span>
                      <strong>Aurevia Film incluido:</strong> elaboración y entrega posterior al evento de un video personalizado con las fotografías y momentos especiales, listo para guardar y compartir.
                    </span>
                  </p>
                )}
              </div>

              {/* PASO 6: Contactar para contratar */}
              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#342D27]/72">
                  <span className="font-semibold uppercase tracking-[0.2em] text-[#876637]">
                    Paso 06 · Contratar o vivir experiencia
                  </span>
                  <span>Pago único · Sin mensualidades</span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Link
                    to={demoPortalHref}
                    className="inline-flex min-h-[50px] items-center justify-center gap-2 bg-[#211C18] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition hover:bg-[#342D27]"
                  >
                    <span>{PLAN_PRIMARY_CTA[selectedPlan]}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#D7BD91]" />
                  </Link>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[50px] items-center justify-center gap-2 border border-[#B99A65] bg-[#B99A65] px-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#080808] transition hover:bg-[#D7BD91]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Contratar este plan</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {previewingStyle && (
        <Suspense fallback={null}>
          <LazyShowroomStylePreviewModal
            styleItem={previewingStyle}
            returnCategoryLabel={categoryInfo.label}
            onClose={() => setPreviewingStyle(null)}
            onSelectStyle={(st) => {
              setSelectedStyleId(st.id);
              setPreviewingStyle(null);
            }}
          />
        </Suspense>
      )}
    </section>
  );
}
