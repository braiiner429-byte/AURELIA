import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Gamepad2,
  Heart,
  MailOpen,
  MessageCircle,
  MonitorPlay,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { formatCop } from '@/features/commercial/api/commercialApi';
import { RESTRUCTURED_PLANS } from '@/features/commercial/commercialCatalog';
import { CELEBRATION_SHOWROOM_CATEGORIES } from '@/features/demo/experiencesCatalog';
import { AureviaEmblemAnimated } from './AureviaEmblemAnimated';

const LazyInvitationMiniatureCard = lazy(() =>
  import('@/features/public/components/ShowroomStylePreviewModal').then((m) => ({
    default: m.InvitationMiniatureCard,
  })),
);

const LazyShowroomStylePreviewModal = lazy(() =>
  import('@/features/public/components/ShowroomStylePreviewModal').then((m) => ({
    default: m.ShowroomStylePreviewModal,
  })),
);
import { EditorialPicture } from './EditorialPicture';
import {
  PLAN_COMMERCIAL_SUMMARY,
  PLAN_INCLUDED_ITEMS,
  PLAN_PRIMARY_CTA,
  PORTAL_PLANS,
  type CommercialExperienceJourney,
} from './useCommercialExperienceJourney';

interface Scene05ExperienceSelectorProps {
  journey: CommercialExperienceJourney;
  standalone?: boolean;
}

/**
 * ESCENA 05 — SELECTOR INTELIGENTE DE EXPERIENCIAS
 * Motor único compartido entre `/` (`#selector`) y `/experiencias?cat=...&plan=...`.
 * Conserva las 18 combinaciones comerciales, vista invitado/anfitrión y estilos reales sin duplicar catálogos.
 */
export function Scene05ExperienceSelector({
  journey,
  standalone = false,
}: Scene05ExperienceSelectorProps) {
  const {
    selectedCategory,
    setSelectedCategory,
    selectedPlan,
    setSelectedPlan,
    perspective,
    setPerspective,
    showStylesDrawer,
    setShowStylesDrawer,
    previewingStyle,
    setPreviewingStyle,
    resolvePlanPrice,
    categoryInfo,
    demoEvent,
    screenRoute,
    planSpec,
    planPrice,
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
      id="selector"
      className="scroll-mt-16 relative bg-gradient-to-b from-[#F5EFE6] via-[#FAF7F2] to-[#EFE5D6] text-[#2B231D]"
    >
      {/* Barra dedicada solo cuando se visita directamente `/experiencias` o `/demo` */}
      {standalone && (
        <header className="sticky top-0 z-40 border-b border-[#DFD2BE] bg-[#FAF7F2]/95 px-3.5 py-3 backdrop-blur-xl sm:px-8">
          <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <Link
                to="/"
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#D4C3AA] bg-[#FFFDFA] px-3 py-1.5 text-xs font-semibold text-[#4B3D33] transition hover:border-[#B99A65]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#9A7842]" />
                <span className="sm:hidden">Inicio</span>
                <span className="hidden sm:inline">Historia completa</span>
              </Link>
              <AureviaEmblemAnimated tone="dark" size="nav" />
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#261F1A] px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FAF6EE] transition hover:bg-[#9A7842] sm:px-4 sm:text-[11px]"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#C6A56B]" />
              <span className="hidden sm:inline">Contratar plan</span>
              <span className="sm:hidden">Cotizar</span>
            </a>
          </div>
        </header>
      )}

      <div className="mx-auto max-w-[1280px] space-y-9 px-5 py-20 sm:px-9 sm:py-24">
        {/* Cabecera del selector */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#C6A56B]/50 bg-[#EDE2D2]/75 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.26em] text-[#7A5E32]">
            <Sparkles className="h-3 w-3 text-[#9A7842]" />
            <span>{standalone ? 'Portal Oficial de Experiencias' : 'Escena 05 · Configurador Interactivo'}</span>
          </p>
          <h2 className="mt-4 font-display text-3xl font-semibold uppercase leading-[1.04] text-[#261F1A] sm:text-5xl">
            Vive exactamente lo que{' '}
            <em className="font-serif font-normal lowercase italic text-[#9A7842]">recibirás</em>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5E5044] sm:text-base">
            Combina cualquiera de nuestras 6 celebraciones con los 3 planes oficiales para explorar su
            demostración real, plantillas y alcance.
          </p>
        </div>

        {/* PASO 1: 6 CATEGORÍAS (Grid responsive sin desbordamiento horizontal en móvil) */}
        <div aria-label="Tipo de celebración" className="space-y-3">
          <p className="text-center text-[10px] font-bold uppercase tracking-[0.24em] text-[#8C6E3F]">
            1. Elige tu tipo de celebración
          </p>
          <div className="mx-auto grid max-w-4xl grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {CELEBRATION_SHOWROOM_CATEGORIES.map((cat) => {
              const active = cat.id === selectedCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-full border px-3.5 py-2.5 text-center text-xs font-semibold transition-all duration-300 ${
                    active
                      ? 'border-[#261F1A] bg-[#261F1A] text-[#FAF6EE] shadow-md'
                      : 'border-[#D4C3AA] bg-[#FFFDFA] text-[#5E5044] hover:border-[#9A7842] hover:text-[#261F1A]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* PASO 2: 3 PLANES OFICIALES */}
        <div aria-label="Planes disponibles" className="space-y-3">
          <p className="text-center text-[10px] font-bold uppercase tracking-[0.24em] text-[#8C6E3F]">
            2. Selecciona un plan oficial
          </p>
          <div className="mx-auto grid max-w-3xl grid-cols-3 gap-2 sm:gap-3.5">
            {PORTAL_PLANS.map((code) => {
              const spec = RESTRUCTURED_PLANS[code];
              const price = resolvePlanPrice(code);
              const active = selectedPlan === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setSelectedPlan(code)}
                  className={`rounded-2xl border p-3 text-left transition-all duration-300 sm:p-4 ${
                    active
                      ? 'border-[#9A7842] bg-[#FFFDFA] text-[#261F1A] shadow-[0_18px_38px_-18px_rgba(154,120,66,0.45)] ring-2 ring-[#C6A56B]/55'
                      : 'border-[#D4C3AA]/80 bg-[#FAF7F2] text-[#68574A] hover:border-[#9A7842]/65 hover:bg-[#FFFDFA]'
                  }`}
                >
                  <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#8C6E3F]">
                    {spec.displayName}
                  </span>
                  <span className="play-tabular mt-1 block font-serif text-lg font-bold text-[#261F1A] sm:text-2xl">
                    {formatCop(price)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* PANEL PROTAGONISTA DE LA COMBINACIÓN (1 de 18) */}
        <div className="overflow-hidden rounded-[2rem] border border-[#C6A56B]/45 bg-[#FFFDFA] shadow-[0_30px_70px_-34px_rgba(52,45,39,0.22)]">
          {/* Barra superior con conmutador Invitado / Anfitrión */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 sm:px-8"
            style={{
              backgroundColor: categoryIdentity.bg,
              borderColor: categoryIdentity.border,
            }}
          >
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-[#261F1A]">
                {categoryInfo.label} · Plan {planSpec.displayName}
              </span>
              <span className="hidden text-[#68574A]/45 sm:inline">·</span>
              <span className="hidden text-[#8C6E3F] sm:inline">
                {categoryIdentity.identityName}
              </span>
            </div>

            <div className="inline-flex rounded-full border border-[#D4C3AA] bg-[#FFFDFA] p-1">
              <button
                type="button"
                onClick={() => setPerspective('guest')}
                className={`rounded-full px-3.5 py-1 text-[11px] font-semibold transition ${
                  perspective === 'guest'
                    ? 'bg-[#261F1A] text-[#FAF6EE]'
                    : 'text-[#68574A] hover:text-[#261F1A]'
                }`}
              >
                Vivir como invitado
              </button>
              <button
                type="button"
                onClick={() => setPerspective('host')}
                className={`rounded-full px-3.5 py-1 text-[11px] font-semibold transition ${
                  perspective === 'host'
                    ? 'bg-[#261F1A] text-[#FAF6EE]'
                    : 'text-[#68574A] hover:text-[#261F1A]'
                }`}
              >
                Descubrir como anfitrión
              </button>
            </div>
          </div>

          <div className="grid items-center gap-7 p-5 sm:p-9 lg:grid-cols-12 lg:gap-10">
            {/* Vista izquierda (18 portadas diferenciadas o simulación de Mi Celebración) */}
            <div className="lg:col-span-5">
              {perspective === 'guest' ? (
                <div className="relative overflow-hidden rounded-[1.75rem] border border-[#D4C3AA] bg-[#FAF7F2] p-2 shadow-lg">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-[1.35rem]">
                    <EditorialPicture
                      src={activeCover.src}
                      alt={activeCover.alt}
                      loading="eager"
                      style={{ objectPosition: categoryInfo.objectPosition ?? 'center' }}
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#261F1A]/85 via-[#261F1A]/15 to-transparent" />
                    <span className="absolute left-3.5 top-3.5 rounded-full border border-[#EDE2D2]/70 bg-[#FFFDFA]/90 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[#4B3D33] backdrop-blur-md">
                      Ejemplo · Plan {planSpec.displayName}
                    </span>
                    <div className="absolute inset-x-5 bottom-5 text-[#FFFDFA]">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#EDE2D2]">
                        {demoEvent.config.title}
                      </p>
                      <h3 className="mt-1 font-serif text-3xl font-semibold leading-tight">
                        {demoEvent.coupleOrHonoree}
                      </h3>
                      <p className="mt-1 text-xs text-[#FAF7F2]/90">
                        {activeCover.caption}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-[1.75rem] border border-[#D4C3AA] bg-[#FAF7F2] p-5 shadow-inner">
                  <div className="flex items-center justify-between border-b border-[#E5D8C5] pb-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#8C6E3F]">
                        Mi celebración · Portal del anfitrión
                      </p>
                      <p className="font-serif text-xl font-semibold text-[#261F1A]">
                        {demoEvent.coupleOrHonoree}
                      </p>
                    </div>
                    <span className="rounded-full border border-[#B99A65]/40 bg-[#EDE2D2] px-2.5 py-1 text-[10px] font-semibold text-[#4B3D33]">
                      Privado
                    </span>
                  </div>

                  {selectedPlan === 'essential' ? (
                    <div className="rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] p-4 text-xs text-[#5E5044]">
                      <p className="font-semibold text-[#261F1A]">Invitación y confirmaciones activas</p>
                      <p className="mt-1 leading-relaxed">
                        Consulta en tiempo real quiénes confirmaron asistencia, cupos y mensajes desde tu enlace privado.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] p-3">
                          <Users className="h-4 w-4 text-[#9A7842]" />
                          <p className="mt-1.5 font-serif text-2xl font-bold text-[#261F1A]">42</p>
                          <p className="text-[11px] text-[#68574A]">Confirmaciones recibidas</p>
                        </div>
                        <div className="rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] p-3">
                          <Camera className="h-4 w-4 text-[#9A7842]" />
                          <p className="mt-1.5 font-serif text-2xl font-bold text-[#261F1A]">28</p>
                          <p className="text-[11px] text-[#68574A]">Fotos en Aurevia Social</p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E5D8C5] bg-[#FFFDFA] p-3">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8C6E3F]">
                          <Heart className="h-3 w-3" /> Dedicatoria reciente
                        </div>
                        <p className="mt-1 font-serif text-sm italic text-[#261F1A]">
                          «¡Qué alegría celebrar este momento con ustedes!»
                        </p>
                      </div>

                      {selectedPlan === 'experience' && (
                        <div className="rounded-xl border border-[#C6A56B]/50 bg-[#FFFDFA] p-3">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#4B3D33]">
                              <Trophy className="h-3.5 w-3.5 text-[#9A7842]" />
                              Resultados de Play
                            </span>
                            <span className="text-[11px] font-semibold text-[#8C6E3F]">34 jugadores</span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#68574A]">
                            Top 1: Camila R. · 940 pts (ejemplo demostrativo)
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Columna derecha: beneficios, módulos reales, precio y contratación */}
            <div className="space-y-5 lg:col-span-7">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#8C6E3F]">
                  Plan {planSpec.displayName} · {categoryInfo.label}
                </p>
                <h3 className="mt-1.5 font-serif text-3xl font-semibold text-[#261F1A]">
                  {planSpec.commercialTitle}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5E5044]">
                  {PLAN_COMMERCIAL_SUMMARY[selectedPlan]}
                </p>
              </div>

              <ul className="space-y-2.5 border-y border-[#E5D8C5] py-4">
                {PLAN_INCLUDED_ITEMS[selectedPlan].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#261F1A]">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EDE2D2] text-[#8C6E3F]">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Chips directos a cada experiencia incluida */}
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#68574A]">
                  Abrir módulos demostrativos incluidos
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={demoPortalHref}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D4C3AA] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#4B3D33] transition hover:border-[#9A7842]"
                  >
                    <MailOpen className="h-3.5 w-3.5 text-[#9A7842]" />
                    Invitación
                  </Link>

                  {selectedPlan !== 'essential' && (
                    <>
                      <Link
                        to={socialDemoHref}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D4C3AA] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#4B3D33] transition hover:border-[#9A7842]"
                      >
                        <Camera className="h-3.5 w-3.5 text-[#9A7842]" />
                        Aurevia Social
                      </Link>
                      <Link
                        to={screenRoute}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D4C3AA] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#4B3D33] transition hover:border-[#9A7842]"
                      >
                        <MonitorPlay className="h-3.5 w-3.5 text-[#9A7842]" />
                        Pantalla Live 16:9
                      </Link>
                    </>
                  )}

                  {selectedPlan === 'experience' && (
                    <Link
                      to={playDemoHref}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D4C3AA] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#4B3D33] transition hover:border-[#9A7842]"
                    >
                      <Gamepad2 className="h-3.5 w-3.5 text-[#9A7842]" />
                      Aurevia Play
                    </Link>
                  )}
                </div>
              </div>

              {/* Bloque de precio y conversión */}
              <div className="space-y-4 rounded-2xl border border-[#D4C3AA] bg-[#FAF7F2] p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C6E3F]">
                      Pago único por celebración · Plan {planSpec.displayName}
                    </p>
                    <p className="play-tabular font-serif text-3xl font-bold text-[#261F1A] sm:text-4xl">
                      {formatCop(planPrice)}{' '}
                      <span className="font-sans text-xs font-medium text-[#68574A]">COP</span>
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#68574A]">
                    Sin mensualidades · Hasta {planSpec.maxGuests} invitados
                  </span>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <Link
                    to={demoPortalHref}
                    className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[#261F1A] px-5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#FAF6EE] transition hover:bg-[#9A7842]"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-[#C6A56B]" />
                    <span>{PLAN_PRIMARY_CTA[selectedPlan]}</span>
                  </Link>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border border-[#9A7842] bg-[#EDE2D2] px-5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#261F1A] transition hover:bg-[#E2D2BC]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0 text-[#8C6E3F]" />
                    <span>QUIERO ESTE PLAN</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Explorador desplegable de plantillas de la categoría activa */}
        {categoryStyles.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#5E5044]">
                Plantillas editoriales disponibles para {categoryInfo.label}:
              </p>
              <button
                type="button"
                onClick={() => setShowStylesDrawer((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#8C6E3F] underline underline-offset-4"
              >
                <span>
                  {showStylesDrawer
                    ? 'Ocultar plantillas'
                    : `Explorar plantillas (${categoryStyles.length})`}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {showStylesDrawer && (
              <Suspense
                fallback={
                  <div className="py-8 text-center text-xs uppercase tracking-[0.2em] text-[#8C6E3F]">
                    Cargando colección editorial...
                  </div>
                }
              >
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {categoryStyles.map((styleItem) => (
                    <LazyInvitationMiniatureCard
                      key={styleItem.id}
                      styleItem={styleItem}
                      isSelected={false}
                      onExplore={(item) => setPreviewingStyle(item)}
                    />
                  ))}
                </div>
              </Suspense>
            )}
          </div>
        )}
      </div>

      {previewingStyle && (
        <Suspense fallback={null}>
          <LazyShowroomStylePreviewModal
            styleItem={previewingStyle}
            returnCategoryLabel={categoryInfo.label}
            onClose={() => setPreviewingStyle(null)}
            onSelectStyle={() => setPreviewingStyle(null)}
          />
        </Suspense>
      )}
    </section>
  );
}
