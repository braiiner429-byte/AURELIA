import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, MonitorPlay, Sparkles } from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { DEMO_EVENTS_LIST } from '@/features/demo/demoEventsData';
import { usePageSeo } from '@/lib/seo';

export function DemoHubPage() {
  usePageSeo({
    title: 'Showroom de Celebraciones · AUREVIA',
    description:
      'Explora tres celebraciones digitales completas: Boda Luxury Classic, XV Años Royal Emerald y Cumpleaños Golden Night con RSVP, álbum colaborativo, juegos y pantalla gigante.',
    canonicalPath: '/demo',
  });

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      <header className="sticky top-0 z-40 border-b border-[#EDE5D8] bg-[#FAF8F3]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" aria-label="Inicio">
            <AureviaLogo variant="dark" size="md" />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/#cotizador"
              className="rounded-full border border-[#193B32]/25 px-4 py-2 text-xs font-semibold text-[#193B32] hover:bg-[#EDE5D8]/60"
            >
              Cotizador
            </Link>
            <Link
              to="/admin/login"
              className="rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F3]"
            >
              Acceso Clientes
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Editorial del Showroom */}
      <section className="mx-auto max-w-5xl px-5 pb-12 pt-14 text-center">
        <p className="inline-flex items-center gap-2 rounded-full bg-[#EDE5D8] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#193B32]">
          <Sparkles className="h-3.5 w-3.5 text-[#826735]" />
          Showroom Digital · Sesiones Aisladas
        </p>
        <h1 className="mt-4 font-serif text-4xl font-semibold leading-tight text-[#193B32] sm:text-6xl">
          Explora cada celebración de principio a fin
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#585E58]">
          Cada demostración es un portal completo y aislado donde puedes confirmar asistencia, consultar tu mesa, compartir fotografías, jugar en vivo, votar en la cabina DJ y sincronizar la pantalla gigante sin afectar eventos reales.
        </p>
      </section>

      {/* Catálogo de 3 Eventos Completos */}
      <main className="mx-auto max-w-6xl space-y-10 px-5 pb-20">
        {DEMO_EVENTS_LIST.map((ev, index) => (
          <article
            key={ev.slug}
            className="grid overflow-hidden rounded-[2rem] border border-[#EDE5D8] shadow-luxury lg:grid-cols-12"
            style={{ backgroundColor: ev.cardBg, color: ev.cardText }}
          >
            <div className={`lg:col-span-5 ${index === 1 ? 'lg:order-2' : ''}`}>
              <img
                src={ev.heroSvgDataUri}
                alt={ev.headline}
                className="h-full min-h-[260px] w-full object-cover"
              />
            </div>

            <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-7">
              <div>
                <p
                  className="text-[11px] font-bold uppercase tracking-[0.24em]"
                  style={{ color: ev.cardAccent }}
                >
                  {ev.categoryLabel}
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-5xl">
                  {ev.headline}
                </h2>
                <p className="mt-2 text-xs opacity-75">
                  {ev.dateLabel} · {ev.cityLabel}
                </p>
                <p className="mt-4 text-sm leading-relaxed opacity-85">
                  {ev.config.subtitle}. Incluye invitación editorial completa, RSVP con acompañantes, buscador de mesa y pase QR, álbum Memories, juegos AUREVIA PLAY, Cabina DJ y pantalla gigante sincronizada.
                </p>

                <div className="mt-5 flex flex-wrap gap-2 text-[11px]">
                  {[
                    'Invitación & RSVP',
                    'Mi Mesa & QR',
                    'Memories & Firmas',
                    'Trivia, Bingo & Ruleta',
                    'Cabina DJ',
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
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-wider transition"
                  style={{
                    backgroundColor: ev.cardAccent,
                    color: ev.templateId === 'golden_night' ? '#0C0E12' : '#FAF8F3',
                  }}
                >
                  Explorar Evento Completo
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  to={`/demo/${ev.slug}/screen`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-full border border-current/25 px-5 py-3 text-xs font-semibold opacity-90 hover:opacity-100"
                >
                  <MonitorPlay className="h-4 w-4" />
                  Pantalla Gigante
                  <ExternalLink className="h-3 w-3" />
                </Link>

                <Link
                  to={`/?template=${ev.templateId}&pkg=${ev.recommendedPackageCode}#cotizador`}
                  className="ml-auto text-xs font-semibold underline opacity-80 hover:opacity-100"
                >
                  Quiero una como esta →
                </Link>
              </div>
            </div>
          </article>
        ))}
      </main>
    </div>
  );
}
