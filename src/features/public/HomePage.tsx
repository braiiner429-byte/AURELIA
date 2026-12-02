import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Menu,
  MessageCircle,
  X,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { CinematicLight } from '@/components/cinematic/LightingEffects';
import { RevealOnScroll } from '@/components/cinematic/RevealOnScroll';
import { formatCop } from '@/features/commercial/api/commercialApi';
import {
  RESTRUCTURED_PLANS,
  type PlanCode,
} from '@/features/commercial/commercialCatalog';
import { HomeExperiencesShowroom } from '@/features/public/components/HomeExperiencesShowroom';
import { HomeHeroEditorial } from '@/features/public/components/HomeHeroEditorial';
import { AUREVIA_CONTACT, buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import { usePageSeo } from '@/lib/seo';

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  usePageSeo({
    title: 'AUREVIA — Tu evento comienza con una invitación y se convierte en una experiencia',
    description:
      'Plataforma editorial para celebraciones: invitaciones digitales, Aurevia Guest, Aurevia Social, Aurevia Play y Aurevia Live.',
    canonicalPath: '/',
  });

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 44);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const resolvePlanPrice = (code: PlanCode): number => RESTRUCTURED_PLANS[code].priceCop;

  const whatsappUrl = buildAureviaWhatsAppUrl(
    'Hola AUREVIA, quiero cotizar mi celebración y conocer sus invitaciones digitales, Aurevia Guest, Social, Play y Live.',
  );

  const navLinks = [
    { id: 'inicio', label: 'Inicio' },
    { id: 'experiencias', label: 'Experiencias' },
    { id: 'planes', label: 'Planes' },
  ] as const;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF7F2] text-[#292624]">
      {/* ═══════════════════════════════════════════════════════════════════════
       * NAVEGACIÓN SUPERIOR SIMPLIFICADA
       * ═══════════════════════════════════════════════════════════════════════ */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
          isScrolled || mobileMenuOpen ? 'py-2.5 sm:py-3' : 'py-3.5 sm:py-5'
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div
            className={`flex items-center justify-between gap-4 rounded-full border px-5 py-2.5 transition-all duration-500 ${
              isScrolled || mobileMenuOpen
                ? 'border-[#E5D8C8] bg-[#FAF7F2]/95 shadow-[0_14px_40px_-14px_rgba(41,38,36,0.14)] backdrop-blur-xl'
                : 'border-[#E5D8C8]/90 bg-[#FAF7F2]/85 backdrop-blur-md'
            }`}
          >
            <button
              type="button"
              onClick={() => scrollToId('inicio')}
              aria-label="AUREVIA Inicio"
              className="home-logo-entrance shrink-0 text-left"
            >
              <AureviaLogo variant="dark" size="sm" />
            </button>

            <nav
              aria-label="Navegación principal"
              className="hidden items-center gap-8 text-xs font-semibold uppercase tracking-[0.18em] text-[#292624]/75 md:flex"
            >
              {navLinks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToId(item.id)}
                  className="home-nav-link transition hover:text-[#292624]"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => scrollToId('contacto')}
                className="home-metallic-btn hidden rounded-full border border-[#B99A65] bg-[#EDE2D2] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#4B3D33] shadow-sm transition duration-300 hover:bg-[#E5D4BD] sm:inline-flex"
              >
                Cotizar mi celebración
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5D8C8] text-[#292624] transition md:hidden"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Menú móvil desplegable */}
          <div
            className={`overflow-hidden transition-all duration-300 md:hidden ${
              mobileMenuOpen ? 'mt-2 max-h-80 opacity-100' : 'max-h-0 opacity-0'
            }`}
          >
            <nav className="flex flex-col gap-3 rounded-3xl border border-[#E5D8C8] bg-[#FAF7F2]/98 p-5 shadow-xl backdrop-blur-xl">
              {navLinks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    scrollToId(item.id);
                  }}
                  className="py-1 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[#292624]"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToId('contacto');
                }}
                className="home-metallic-btn mt-1 rounded-full border border-[#B99A65] bg-[#EDE2D2] px-5 py-3 text-center text-xs font-bold uppercase tracking-[0.16em] text-[#4B3D33]"
              >
                Cotizar mi celebración
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main>
        {/* 1. PORTADA CINEMATOGRÁFICA */}
        <HomeHeroEditorial onQuoteClick={() => scrollToId('planes')} />

        {/* 2. SHOWROOM INTERACTIVO DE EXPERIENCIAS */}
        <HomeExperiencesShowroom />

        {/* 3 & 4. PLANES, PRECIOS Y CONTACTO DE COTIZACIÓN (LUXURY LIGHT) */}
        <section
          id="planes"
          className="scroll-mt-24 relative overflow-hidden border-t border-[#EDE2D2] bg-gradient-to-b from-[#FAF7F2] via-[#FFFDFA] to-[#EDE2D2]/45 px-5 py-20 text-[#68574A] sm:px-6 sm:py-24"
        >
          <CinematicLight intensity="soft" />

          <div className="relative z-10 mx-auto max-w-6xl">
            <RevealOnScroll variant="fade-up">
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#8C6E3F]">
                  Planes Oficiales · Un Solo Pago por Evento
                </p>
                <h2 className="mt-3 font-serif text-4xl font-semibold leading-tight text-[#4B3D33] sm:text-5xl">
                  Hagamos inolvidable tu celebración.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#68574A]/85 sm:text-base">
                  Elige el alcance ideal para tu evento sin suscripciones ni cargos ocultos.
                </p>
              </div>
            </RevealOnScroll>

            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              {(['essential', 'memories', 'experience'] as PlanCode[]).map(
                (code, idx) => {
                  const plan = RESTRUCTURED_PLANS[code];
                  const priceCop = resolvePlanPrice(code);
                  const isFeatured = code === 'experience';

                  return (
                    <RevealOnScroll key={code} variant="fade-up" delayMs={idx * 80}>
                      <article
                        className={`group flex h-full flex-col justify-between rounded-[1.75rem] border p-7 transition-all duration-300 hover:-translate-y-1 ${
                          isFeatured
                            ? 'border-[#B99A65] bg-gradient-to-b from-[#FFFDFA] to-[#EDE2D2]/55 text-[#4B3D33] shadow-[0_24px_60px_-28px_rgba(185,154,101,0.55)] ring-1 ring-[#B99A65]/35'
                            : 'border-[#D9C8B3]/80 bg-[#FFFDFA] text-[#68574A] shadow-[0_18px_40px_-26px_rgba(104,87,74,0.18)] hover:border-[#B99A65]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#8C6E3F]">
                              Plan {plan.displayName}
                            </span>
                            {isFeatured && (
                              <span className="rounded-full border border-[#B99A65]/50 bg-[#EDE2D2] px-3 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#68574A]">
                                Experiencia completa
                              </span>
                            )}
                          </div>

                          <h3 className="mt-3 font-serif text-2xl font-semibold text-[#4B3D33]">
                            {plan.commercialTitle}
                          </h3>

                          <p className="mt-2 text-xs leading-relaxed text-[#68574A]/85">
                            {plan.tagline}
                          </p>
                        </div>

                        <div className="mt-6 space-y-4 border-t border-[#EDE2D2] pt-5">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C6E3F]">
                              Pago único por celebración
                            </p>
                            <p className="play-tabular mt-1 font-serif text-3xl font-bold text-[#4B3D33]">
                              {formatCop(priceCop)} <span className="font-sans text-xs font-medium text-[#68574A]/70">COP</span>
                            </p>
                          </div>

                          <Link
                            to={`/experiencias?plan=${code}`}
                            className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 text-[11px] font-bold uppercase tracking-[0.16em] transition ${
                              isFeatured
                                ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#4B3D33] shadow-sm hover:bg-[#E5D4BD]'
                                : 'border border-[#D9C8B3] bg-[#FAF7F2] text-[#68574A] hover:border-[#B99A65] hover:bg-[#EDE2D2]/60'
                            }`}
                          >
                            <span>Vivir experiencia {plan.displayName}</span>
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                          </Link>
                        </div>
                      </article>
                    </RevealOnScroll>
                  );
                },
              )}
            </div>

            {/* Bloque 4: Contacto y cotización */}
            <div id="contacto" className="scroll-mt-24 mt-14 border-t border-[#EDE2D2] pt-10 text-center">
              <RevealOnScroll variant="fade-up" delayMs={140}>
                <p className="text-xs uppercase tracking-[0.24em] text-[#8C6E3F]">
                  Atención personalizada
                </p>
                <h3 className="mt-2 font-serif text-2xl font-semibold text-[#4B3D33] sm:text-3xl">
                  ¿Listo para diseñar la experiencia de tu evento?
                </h3>
                <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="home-metallic-btn inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full border border-[#B99A65] bg-gradient-to-r from-[#EDE2D2] via-[#E5D3B8] to-[#EDE2D2] px-8 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-[#4B3D33] shadow-[0_14px_30px_-14px_rgba(185,154,101,0.6)] transition duration-300 hover:-translate-y-0.5"
                  >
                    <MessageCircle className="h-4 w-4 text-[#8C6E3F]" aria-hidden="true" />
                    <span>Cotizar por WhatsApp</span>
                  </a>

                  <Link
                    to="/experiencias#planes"
                    className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#68574A] transition duration-300 hover:border-[#B99A65] hover:bg-[#FAF7F2]"
                  >
                    <span>Comparar planes completos</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
                  </Link>
                </div>
              </RevealOnScroll>
            </div>
          </div>
        </section>
      </main>

      {/* Pie corporativo luminoso */}
      <footer className="border-t border-[#EDE2D2] bg-[#FAF7F2] px-5 py-8 text-xs text-[#68574A]/85">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <AureviaLogo variant="dark" size="sm" />
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link to="/experiencias" className="transition hover:text-[#4B3D33]">
              Experiencias
            </Link>
            <Link to="/admin/login" className="transition hover:text-[#4B3D33]">
              Mi Evento
            </Link>
            <Link to="/privacidad" className="transition hover:text-[#4B3D33]">
              Privacidad
            </Link>
            <Link to="/terminos" className="transition hover:text-[#4B3D33]">
              Términos
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-[#4B3D33]"
            >
              WhatsApp {AUREVIA_CONTACT.whatsappDisplay}
            </a>
            <a href={AUREVIA_CONTACT.mailtoUrl} className="transition hover:text-[#4B3D33]">
              {AUREVIA_CONTACT.email}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
