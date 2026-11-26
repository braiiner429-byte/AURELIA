import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, MonitorPlay, Sparkles } from 'lucide-react';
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
import { DEMO_EVENTS_LIST } from '@/features/demo/demoEventsData';
import { usePageSeo } from '@/lib/seo';

const DEMO_CTA_LABELS: Record<string, string> = {
  'boda-valeria-alejandro': 'Vive la experiencia de una boda',
  'xv-isabella': 'Descubre unos XV años diferentes',
  'cumpleanos-golden-night': 'Explora una celebración de cumpleaños',
};

const DEMO_MOOD_SUBTITLES: Record<string, string> = {
  'boda-valeria-alejandro': 'Romantic Cinema · Sobre con sello, pétalos e iluminación cálida',
  'xv-isabella': 'Royal Fantasy · Gala esmeralda, partículas doradas y revelación',
  'cumpleanos-golden-night': 'Golden Night · Atmósfera nocturna en grafito y oro metálico',
};

export function DemoHubPage() {
  usePageSeo({
    title: 'Ejemplos de Celebraciones · AUREVIA',
    description:
      'Explora tres celebraciones digitales completas: Boda, Mis XV Años y Cumpleaños con confirmación de asistencia, álbum de fotos, juegos, música y pantalla gigante.',
    canonicalPath: '/demo',
  });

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
              to="/#cotizador"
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
        </div>
      </section>

      {/* Catálogo de 3 Eventos Completos */}
      <main className="mx-auto max-w-6xl space-y-12 px-5 py-16">
        {DEMO_EVENTS_LIST.map((ev, index) => (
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
                      to={`/demo/${ev.slug}`}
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
                      to={`/demo/${ev.slug}/screen`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-full border border-current/25 px-5 py-3 text-xs font-semibold opacity-90 transition hover:opacity-100"
                    >
                      <MonitorPlay className="h-4 w-4" />
                      Ver Pantalla Gigante
                      <ExternalLink className="h-3 w-3" />
                    </Link>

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
      </main>
    </div>
  );
}
