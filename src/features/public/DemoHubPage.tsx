import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ExternalLink, MessageCircle, MonitorPlay, Share2, Sparkles } from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { AmbientAudioControl } from '@/components/cinematic/AmbientAudioControl';
import {
  AmbientGlow,
  CinematicLight,
  GoldenBokeh,
  MetallicShine,
  SoftParallax,
} from '@/components/cinematic/LightingEffects';
import { EffectsToggleButton, RevealOnScroll } from '@/components/cinematic/RevealOnScroll';
import { RESTRUCTURED_PLANS, type PlanCode } from '@/features/commercial/commercialCatalog';
import { DEMO_EVENTS_LIST } from '@/features/demo/demoEventsData';
import {
  EXPERIENCE_CATEGORY_FILTERS,
  NEW_CATEGORY_EXPERIENCES,
  type ExperienceCategoryFilterId,
} from '@/features/demo/experiencesCatalog';
import { formatCop } from '@/features/commercial/api/commercialApi';
import { getPublicOrigin } from '@/lib/publicLinks';
import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import { usePageSeo } from '@/lib/seo';

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

const DEMO_CTA_LABELS: Record<string, string> = {
  'boda-valeria-alejandro': 'Vive la experiencia de una boda',
  'xv-isabella': 'Descubre unos XV años diferentes',
  'cumpleanos-golden-night': 'Explora una celebración de cumpleaños',
};

const DEMO_SHORT_PATHS: Record<string, { invite: string; screen: string }> = {
  'boda-valeria-alejandro': { invite: '/boda', screen: '/boda/pantalla' },
  'xv-isabella': { invite: '/xv', screen: '/xv/pantalla' },
  'cumpleanos-golden-night': { invite: '/cumpleanos', screen: '/cumpleanos/pantalla' },
};

const DEMO_MOOD_SUBTITLES: Record<string, string> = {
  'boda-valeria-alejandro': 'Romantic Cinema · Sobre con sello, pétalos e iluminación cálida',
  'xv-isabella': 'Royal Fantasy · Gala esmeralda, partículas doradas y revelación',
  'cumpleanos-golden-night': 'Golden Night · Atmósfera nocturna en grafito y oro metálico',
};

export function DemoHubPage() {
  usePageSeo({
    title: 'Experiencias Digitales · AUREVIA',
    description:
      'Explora experiencias digitales para Bodas, XV años, Cumpleaños, Baby Shower, Graduaciones y Eventos Corporativos con invitación interactiva, confirmación, fotos en vivo y pantalla gigante.',
    canonicalPath: '/experiencias',
  });

  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [occasionFilter, setOccasionFilter] = useState<ExperienceCategoryFilterId>('all');
  const origin = getPublicOrigin();

  const handleShare = async (key: string, title: string, path: string) => {
    const fullUrl = `${origin}${path}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url: fullUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(fullUrl);
    setCopiedSlug(key);
    window.setTimeout(() => setCopiedSlug(null), 2200);
  };

  const whatsappCommercialUrl = buildAureviaWhatsAppUrl(
    `Hola AUREVIA, estuve explorando sus experiencias en ${origin}/experiencias y quiero cotizar para mi celebración.`,
  );

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      <header className="sticky top-0 z-40 border-b border-[#EDE5D8] bg-[#FAF8F3]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
          <Link to="/" aria-label="Inicio" className="transition-opacity hover:opacity-85">
            <AureviaLogo variant="dark" size="md" />
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-2">
              <AmbientAudioControl mood="commercial" />
              <EffectsToggleButton />
            </div>
            <Link
              to="/#paquetes"
              className="rounded-full border border-[#193B32]/25 px-4 py-2 text-xs font-semibold text-[#193B32] transition hover:bg-[#EDE5D8]/60"
            >
              Cotizar mi Evento
            </Link>
            <Link
              to="/admin/login"
              className="rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#235044]"
            >
              Ingresar a mi Evento
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Editorial Cinematográfico del Showroom */}
      <section className="relative overflow-hidden border-b border-[#EDE5D8] bg-[#193B32] px-5 pb-16 pt-16 text-center text-[#FAF8F3]">
        <AmbientGlow color="rgba(185, 154, 97, 0.25)" position="top" />
        <GoldenBokeh count={5} tone="champagne" />
        <CinematicLight intensity="soft" />

        <div className="relative z-10 mx-auto max-w-4xl">
          <p className="anim-subtle_fade inline-flex items-center gap-2 rounded-full border border-[#B99A61]/40 bg-black/20 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B99A61]">
            <Sparkles className="h-3.5 w-3.5" />
            Galería de Experiencias · Prueba Sin Compromiso
          </p>
          <h1 className="anim-editorial_reveal mt-5 font-serif text-4xl font-semibold leading-tight text-white sm:text-6xl">
            Conoce cómo vivirán tus invitados cada momento
          </h1>
          <p className="anim-subtle_fade mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#EDE5D8]/90">
            Cada ejemplo es una celebración interactiva completa con su propia identidad audiovisual. Abre la invitación, confirma asistencia, consulta tu mesa, sube fotos de prueba, juega por puntos, pide música y observa la pantalla gigante en vivo.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void handleShare('hub', 'Experiencias Digitales AUREVIA', '/experiencias')}
              className="inline-flex items-center gap-2 rounded-full border border-[#B99A61]/50 bg-black/25 px-5 py-2.5 text-xs font-semibold text-[#FAF8F3] transition hover:bg-black/40"
            >
              {copiedSlug === 'hub' ? <Check className="h-3.5 w-3.5 text-[#B99A61]" /> : <Share2 className="h-3.5 w-3.5 text-[#B99A61]" />}
              {copiedSlug === 'hub' ? 'Enlace copiado para compartir' : 'Compartir catálogo'}
            </button>
            <a
              href={whatsappCommercialUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#B99A61] px-5 py-2.5 text-xs font-bold text-[#193B32] transition hover:bg-[#FAF8F3]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Hablar por WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Catálogo organizado por Paquete y por Estilo de Celebración */}
      <main className="mx-auto max-w-6xl space-y-16 px-5 py-16">
        {/* SECCIÓN 1: EXPERIENCIAS POR PAQUETE */}
        <section className="space-y-6">
          <div className="border-b border-[#EDE5D8] pb-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#826735]">
              EXPERIENCIAS POR PAQUETE
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
              Prueba exactamente lo que incluye cada plan
            </h2>
            <p className="mt-1 text-xs text-[#585E58]">
              Cada demostración refleja únicamente las funciones autorizadas de su paquete, para que experimentes antes de elegir.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {(['essential', 'memories', 'experience', 'signature'] as PlanCode[]).map((code) => {
              const plan = RESTRUCTURED_PLANS[code];
              return (
                <article
                  key={code}
                  className={`flex flex-col justify-between overflow-hidden rounded-3xl border p-5 transition hover:-translate-y-1 ${
                    plan.recommended
                      ? 'border-[#193B32] bg-[#193B32] text-[#FAF8F3] shadow-luxury'
                      : 'border-[#EDE5D8] bg-white text-[#202320] shadow-sm'
                  }`}
                >
                  <div>
                    <div className="relative mb-4 h-36 overflow-hidden rounded-2xl">
                      <img
                        src={plan.coverImageUrl}
                        alt={plan.demoEventLabel}
                        className="h-full w-full object-cover object-top"
                      />
                      <span className="absolute bottom-2 left-2 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-bold text-[#E7C873]">
                        {plan.demoStyleName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-widest text-[#B99A61]">
                        Plan {plan.displayName}
                      </span>
                      {plan.recommended && (
                        <span className="rounded-full bg-[#B99A61] px-2 py-0.5 text-[10px] font-bold text-[#193B32]">
                          Recomendado
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-serif text-2xl font-bold">{formatCop(plan.priceCop)}</p>
                    <p className="mt-1 text-xs font-semibold opacity-90">{plan.demoEventLabel}</p>
                    <p className="mt-1.5 text-[11px] leading-relaxed opacity-80">
                      {plan.commercialDescription}
                    </p>
                  </div>

                  <div className="mt-5 space-y-2">
                    <Link
                      to={plan.demoPath}
                      className={`block rounded-full py-2.5 text-center text-xs font-bold transition ${
                        plan.recommended
                          ? 'bg-[#B99A61] text-[#193B32] hover:bg-[#FAF8F3]'
                          : 'bg-[#193B32] text-[#FAF8F3] hover:bg-[#235044]'
                      }`}
                    >
                      Probar Plan {plan.displayName}
                    </Link>
                    {plan.demoScreenPath && (
                      <Link
                        to={plan.demoScreenPath}
                        target="_blank"
                        className="block rounded-full border border-[#B99A61]/50 py-2 text-center text-[11px] font-semibold text-[#826735] hover:bg-[#FAF8F3]"
                      >
                        Abrir Pantalla Gigante
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* SECCIÓN 2: ESTILOS PARA TU CELEBRACIÓN (CON FILTRO POR OCASIÓN) */}
        <section className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EDE5D8] pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#826735]">
                ESTILOS PARA TU CELEBRACIÓN
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
                Elige la estética que mejor refleja tu historia
              </h2>
              <p className="mt-1 text-xs text-[#585E58]">
                Cualquier estilo visual puede combinarse con el plan que elijas (Invita, Recuerda, Celebra o Impresiona).
              </p>
            </div>

            <div className="flex w-full items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:w-auto md:flex-wrap md:overflow-visible md:pb-0">
              {EXPERIENCE_CATEGORY_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOccasionFilter(f.id)}
                  aria-pressed={occasionFilter === f.id}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition duration-300 ${
                    occasionFilter === f.id
                      ? 'bg-[#193B32] text-[#FAF8F3] shadow-sm'
                      : 'border border-[#EDE5D8] bg-white text-[#585E58] hover:border-[#B99A61]/60 hover:text-[#193B32]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-10 transition-opacity duration-300">
            {(occasionFilter === 'all' || occasionFilter === 'quinceanera') && (
              <RevealOnScroll variant="fade-up" durationMs={750}>
                <MetallicShine className="group rounded-[2.25rem]">
                  <article className="grid overflow-hidden rounded-[2.25rem] border border-[#D4AF37]/45 bg-[#0B0B0D] text-[#FAF6EE] shadow-luxury transition duration-500 hover:border-[#D4AF37]/80 lg:grid-cols-12">
                    <div className="relative overflow-hidden lg:col-span-5">
                      <SoftParallax speed={0.04} className="h-full">
                        <img
                          src="/images/demo/xv-glam-portrait.jpg"
                          alt="Mis XV Años — Isabella · Aurevia XV Glam"
                          className="h-full min-h-[280px] w-full object-cover object-top transition-transform duration-[2000ms] ease-out group-hover:scale-105"
                        />
                      </SoftParallax>
                      <span className="absolute bottom-4 left-4 rounded-full bg-black/65 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E7C873] backdrop-blur-md">
                        Demuestra: Plan Invita · $49.900 COP
                      </span>
                    </div>
                    <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-7">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
                          XV Glam · Negro Cálido, Marfil y Dorado Champaña
                        </p>
                        <h3 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
                          Los XV de Isabella (Plan Invita)
                        </h3>
                        <p className="mt-3 text-sm leading-relaxed text-[#FAF6EE]/80">
                          Sobre Art Deco con sello XV, melodía de bienvenida, padres y padrinos, cuenta regresiva, ceremonia y recepción independientes, cronograma, vestuario, regalos y confirmación RSVP.
                        </p>
                      </div>
                      <div className="mt-7 flex flex-wrap gap-3">
                        <Link
                          to="/demo/invita"
                          className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#0B0B0D] transition hover:bg-[#E7C873]"
                        >
                          Ver invitación de ejemplo
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            void handleShare('xv-glam', 'Aurevia Invita — Una invitación que enamora', '/demo/invita')
                          }
                          className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-xs font-semibold text-white hover:bg-white/10"
                        >
                          {copiedSlug === 'xv-glam' ? (
                            <Check className="h-3.5 w-3.5 text-[#E7C873]" />
                          ) : (
                            <Share2 className="h-3.5 w-3.5 text-[#E7C873]" />
                          )}
                          {copiedSlug === 'xv-glam' ? 'Enlace copiado' : 'Compartir ejemplo'}
                        </button>
                      </div>
                    </div>
                  </article>
                </MetallicShine>
              </RevealOnScroll>
            )}

            {DEMO_EVENTS_LIST.filter((ev) => {
              if (ev.slug === 'baby-shower-emma' || ev.slug === 'graduacion-valentina' || ev.slug === 'aurevia-business-summit-2027') {
                return false;
              }
              if (occasionFilter === 'all') return true;
              if (occasionFilter === 'wedding') return ev.slug === 'boda-valeria-alejandro';
              if (occasionFilter === 'quinceanera') return ev.slug === 'xv-isabella';
              if (occasionFilter === 'birthday') return ev.slug === 'cumpleanos-golden-night';
              return false;
            }).map((ev, index) => (
          <RevealOnScroll
            key={ev.slug}
            variant={index % 2 === 0 ? 'slide-left' : 'slide-right'}
            durationMs={800}
          >
            <MetallicShine className="group rounded-[2.25rem]">
              <article
                className="grid overflow-hidden rounded-[2.25rem] border border-[#EDE5D8] shadow-luxury transition duration-500 hover:border-[#B99A61]/70 lg:grid-cols-12"
                style={{ backgroundColor: ev.cardBg, color: ev.cardText }}
              >
                <div className={`relative overflow-hidden lg:col-span-5 ${index === 1 ? 'lg:order-2' : ''}`}>
                  <SoftParallax speed={0.05} className="h-full">
                    <img
                      src={ev.coverPhotoUrl}
                      alt={ev.headline}
                      loading={index === 0 ? 'eager' : 'lazy'}
                      className="h-full min-h-[290px] w-full object-cover object-top transition-transform duration-[2000ms] ease-out group-hover:scale-105"
                    />
                  </SoftParallax>
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
                  />
                  <span
                    className="absolute bottom-4 left-4 rounded-full bg-black/55 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white backdrop-blur-md"
                  >
                    {ev.categoryLabel}
                  </span>
                </div>

                <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-7">
                  <div>
                    <p
                      className="text-[11px] font-bold uppercase tracking-[0.22em]"
                      style={{ color: ev.cardAccent }}
                    >
                      {DEMO_MOOD_SUBTITLES[ev.slug] ?? ev.categoryLabel}
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-5xl">
                      {ev.headline}
                    </h2>
                    <p className="mt-2 text-xs opacity-75">
                      {ev.dateLabel} · {ev.cityLabel}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed opacity-85">
                      {ev.config.subtitle}. Dentro de esta demostración podrás vivir la apertura cinematográfica, confirmar asistentes, ver tu mesa y pase QR, subir fotografías de prueba, jugar con otras mesas, pedir música y probar la pantalla gigante.
                    </p>

                    <div className="mt-5 flex flex-wrap gap-2 text-[11px]">
                      {[
                        'Apertura Cinematográfica',
                        'Invitación y Confirmación',
                        'Mi Mesa y Pase QR',
                        'Fotos y Dedicatorias',
                        'Juegos y Ruleta',
                        'Cabina Musical',
                        'Pantalla Gigante',
                      ].map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-current/20 px-3 py-1 opacity-80"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Link
                      to={DEMO_SHORT_PATHS[ev.slug]?.invite ?? `/demo/${ev.slug}`}
                      className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-wider shadow-md transition duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                      style={{
                        backgroundColor: ev.cardAccent,
                        color: ev.templateId === 'golden_night' ? '#0C0E12' : '#FAF8F3',
                      }}
                    >
                      {DEMO_CTA_LABELS[ev.slug] ?? 'Explorar Evento Completo'}
                      <ArrowRight className="h-4 w-4" />
                    </Link>

                    <Link
                      to={DEMO_SHORT_PATHS[ev.slug]?.screen ?? `/demo/${ev.slug}/screen`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-full border border-current/25 px-5 py-3 text-xs font-semibold opacity-90 transition hover:opacity-100"
                    >
                      <MonitorPlay className="h-4 w-4" />
                      Ver Pantalla Gigante
                      <ExternalLink className="h-3 w-3" />
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        void handleShare(
                          ev.slug,
                          `${ev.headline} · AUREVIA`,
                          DEMO_SHORT_PATHS[ev.slug]?.invite ?? `/demo/${ev.slug}`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-4 py-3 text-xs font-semibold opacity-85 transition hover:opacity-100"
                    >
                      {copiedSlug === ev.slug ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                      {copiedSlug === ev.slug ? 'Copiado' : 'Compartir'}
                    </button>

                    <Link
                      to={`/?template=${ev.templateId}&pkg=${ev.recommendedPackageCode}#cotizador`}
                      className="ml-auto text-xs font-semibold underline opacity-80 hover:opacity-100"
                    >
                      Cotizar un evento como este →
                    </Link>
                  </div>
                </div>
              </article>
            </MetallicShine>
          </RevealOnScroll>
        ))}

            {/* Nuevas categorías centralizadas (Baby Shower, Graduaciones, Eventos Corporativos) */}
            {NEW_CATEGORY_EXPERIENCES.filter(
              (item) => occasionFilter === 'all' || occasionFilter === item.categoryId,
            ).map((item, idx) => (
              <RevealOnScroll
                key={item.id}
                variant={idx % 2 === 0 ? 'slide-right' : 'slide-left'}
                durationMs={800}
              >
                <MetallicShine className="group rounded-[2.25rem]">
                  <article
                    className="grid overflow-hidden rounded-[2.25rem] border border-[#EDE5D8] shadow-luxury transition duration-500 hover:-translate-y-0.5 hover:border-[#B99A61]/70 lg:grid-cols-12"
                    style={{ backgroundColor: item.cardBg, color: item.cardText }}
                  >
                    <div className={`relative overflow-hidden lg:col-span-5 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                      <SoftParallax speed={0.05} className="h-full">
                        <img
                          src={item.coverUrl}
                          alt={`${item.categoryBadge} — ${item.commercialTitle}`}
                          loading="lazy"
                          className="h-full min-h-[290px] w-full object-cover object-center transition-transform duration-[2000ms] ease-out group-hover:scale-105"
                        />
                      </SoftParallax>
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                      <span className="absolute bottom-4 left-4 rounded-full bg-black/60 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white backdrop-blur-md">
                        {item.categoryBadge}
                      </span>
                    </div>

                    <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-7">
                      <div>
                        <p
                          className="text-[11px] font-bold uppercase tracking-[0.22em]"
                          style={{ color: item.cardAccent }}
                        >
                          {item.moodSubtitle}
                        </p>
                        <h3 className="mt-2 font-serif text-3xl font-semibold sm:text-5xl">
                          {item.commercialTitle}
                        </h3>
                        <p className="mt-2 text-xs opacity-75">{item.eventMetaLabel}</p>
                        <p className="mt-4 text-sm leading-relaxed opacity-85">{item.description}</p>

                        <div className="mt-5 flex flex-wrap gap-2 text-[11px]">
                          {item.modulesPreview.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-current/20 px-3 py-1 opacity-80"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-8 flex flex-wrap items-center gap-3">
                        <Link
                          to={item.invitePath}
                          className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-wider shadow-md transition duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                          style={{
                            backgroundColor: item.cardAccent,
                            color: isLightHex(item.cardAccent) ? '#101412' : '#FAF8F3',
                          }}
                        >
                          {item.ctaLabel}
                          <ArrowRight className="h-4 w-4" />
                        </Link>

                        {item.screenPath && (
                          <Link
                            to={item.screenPath}
                            target="_blank"
                            className="inline-flex items-center gap-1.5 rounded-full border border-current/25 px-5 py-3 text-xs font-semibold opacity-90 transition hover:opacity-100"
                          >
                            <MonitorPlay className="h-4 w-4" />
                            Ver Pantalla Gigante
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            void handleShare(
                              item.demoSlug,
                              `${item.commercialTitle} · ${item.categoryBadge} · AUREVIA`,
                              item.invitePath,
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-4 py-3 text-xs font-semibold opacity-85 transition hover:opacity-100"
                        >
                          {copiedSlug === item.demoSlug ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Share2 className="h-3.5 w-3.5" />
                          )}
                          {copiedSlug === item.demoSlug ? 'Copiado' : 'Compartir'}
                        </button>

                        <a
                          href={buildAureviaWhatsAppUrl(item.whatsappMessage)}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-auto text-xs font-semibold underline opacity-80 hover:opacity-100"
                        >
                          Quiero una invitación como esta →
                        </a>
                      </div>
                    </div>
                  </article>
                </MetallicShine>
              </RevealOnScroll>
            ))}
          </div>
        </section>

        {/* Bloque de contacto comercial */}
        <section className="rounded-[2rem] border border-[#EDE5D8] bg-[#193B32] p-8 text-center text-[#FAF8F3] shadow-luxury sm:p-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B99A61]">
            Asesoría Personalizada en Colombia
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl">
            ¿Listo para sorprender a tus invitados?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-[#EDE5D8]/85">
            Escríbenos por WhatsApp o calcula tu inversión en línea para apartar la fecha de tu celebración.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href={whatsappCommercialUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#B99A61] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#193B32] transition hover:bg-[#FAF8F3]"
            >
              <MessageCircle className="h-4 w-4" />
              Contactar por WhatsApp
            </a>
            <Link
              to="/#cotizador"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-white/20"
            >
              Calcular Cotización
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
