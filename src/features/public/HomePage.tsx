import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowRight,
  Menu,
  MessageCircle,
  X,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import {
  CinematicLight,
  SoftParallax,
} from '@/components/cinematic/LightingEffects';
import { RevealOnScroll } from '@/components/cinematic/RevealOnScroll';
import {
  formatCop,
  listCommercialPackages,
} from '@/features/commercial/api/commercialApi';
import {
  RESTRUCTURED_PLANS,
  type PlanCode,
} from '@/features/commercial/commercialCatalog';
import {
  STUDIO_SHOWROOM_STYLES,
  type ShowroomStyleEntry,
} from '@/features/demo/experiencesCatalog';
import {
  InvitationMiniatureCard,
  ShowroomStylePreviewModal,
} from '@/features/public/components/ShowroomStylePreviewModal';
import { AUREVIA_CONTACT, buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import { usePageSeo } from '@/lib/seo';

interface HomeExperienceCard {
  id: 'social' | 'play' | 'live';
  name: string;
  tagline: string;
  description: string;
  imageUrl: string;
  demoPath: string;
}

const HOME_EXPERIENCES: readonly HomeExperienceCard[] = [
  {
    id: 'social',
    name: 'Aurevia Social',
    tagline: 'Comparte recuerdos.',
    description:
      'Historias de tus invitados, gran galería privada, cámara con marcos a medida y dedicatorias que perduran.',
    imageUrl: '/images/editorial/demo-wedding-cover.jpg',
    demoPath: '/social/valeria-alejandro',
  },
  {
    id: 'play',
    name: 'Aurevia Play',
    tagline: 'Vive la emoción.',
    description:
      'Cuatro desafíos interactivos en tiempo real desde el celular para conectar a todas las mesas.',
    imageUrl: '/images/demo/xv-glam-gala.jpg',
    demoPath: '/play/valeria-alejandro',
  },
  {
    id: 'live',
    name: 'Aurevia Live',
    tagline: 'Sorprende a todos.',
    description:
      'Tus mejores fotografías, mensajes y momentos estelares proyectados en vivo en pantalla gigante.',
    imageUrl: '/images/demo/xv-glam-closing.jpg',
    demoPath: '/boda/pantalla',
  },
];

const FEATURED_HOME_STYLE_IDS = [
  'romantic_ivory',
  'royal_emerald',
  'golden_night',
] as const;

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export function HomePage() {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [previewingStyle, setPreviewingStyle] = useState<ShowroomStyleEntry | null>(null);

  usePageSeo({
    title: 'AUREVIA — Hay momentos que merecen ser inolvidables',
    description:
      'Invitaciones digitales y experiencias que conectan a todos tus invitados: Aurevia Social, Aurevia Play y Aurevia Live.',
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

  const packagesQuery = useQuery({
    queryKey: ['commercial', 'packages', 'public'],
    queryFn: () => listCommercialPackages(false),
  });
  const remotePackages = packagesQuery.data ?? [];

  const resolvePlanPrice = (code: PlanCode): number => {
    const remote = remotePackages.find((p) => p.code === code);
    return remote?.price_cop ?? RESTRUCTURED_PLANS[code].priceCop;
  };

  const curatedStyles = useMemo(
    () =>
      FEATURED_HOME_STYLE_IDS.map((id) =>
        STUDIO_SHOWROOM_STYLES.find((s) => s.id === id),
      ).filter((s): s is ShowroomStyleEntry => Boolean(s)),
    [],
  );

  const whatsappUrl = buildAureviaWhatsAppUrl(
    'Hola AUREVIA, quiero cotizar mi celebración y conocer sus invitaciones digitales y experiencias interactivas.',
  );

  const navLinks = [
    { id: 'inicio', label: 'Inicio' },
    { id: 'experiencias', label: 'Experiencias' },
    { id: 'disenos', label: 'Diseños' },
    { id: 'planes', label: 'Planes' },
  ] as const;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF8F3] text-[#202320]">
      {/* ═══════════════════════════════════════════════════════════════════════
       * NAVEGACIÓN FLOTANTE / STICKY ELEGANTE
       * ═══════════════════════════════════════════════════════════════════════ */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
          isScrolled || mobileMenuOpen
            ? 'py-2.5 sm:py-3'
            : 'py-4 sm:py-6'
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div
            className={`flex items-center justify-between gap-4 rounded-full px-5 py-3 transition-all duration-500 ${
              isScrolled || mobileMenuOpen
                ? 'border border-[#EDE5D8] bg-[#FAF8F3]/92 shadow-[0_14px_40px_-14px_rgba(20,38,31,0.14)] backdrop-blur-xl'
                : 'border border-white/10 bg-[#0F251F]/35 backdrop-blur-md'
            }`}
          >
            <button
              type="button"
              onClick={() => scrollToId('inicio')}
              aria-label="AUREVIA Inicio"
              className="home-logo-entrance shrink-0 text-left"
            >
              <AureviaLogo
                variant={isScrolled || mobileMenuOpen ? 'dark' : 'light'}
                size="sm"
              />
            </button>

            <nav
              aria-label="Navegación principal"
              className={`hidden items-center gap-8 text-xs font-semibold uppercase tracking-[0.18em] md:flex ${
                isScrolled ? 'text-[#585E58]' : 'text-[#EDE5D8]/90'
              }`}
            >
              {navLinks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToId(item.id)}
                  className={`home-nav-link transition ${
                    isScrolled ? 'hover:text-[#193B32]' : 'hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => scrollToId('planes')}
                className={`home-metallic-btn hidden rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition duration-300 sm:inline-flex ${
                  isScrolled
                    ? 'bg-[#193B32] text-[#FAF8F3] hover:bg-[#235044]'
                    : 'bg-[#B99A61] text-[#14261F] hover:bg-[#FAF8F3]'
                }`}
              >
                Cotizar mi celebración
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition md:hidden ${
                  isScrolled || mobileMenuOpen
                    ? 'border-[#193B32]/20 text-[#193B32]'
                    : 'border-white/25 text-[#FAF8F3]'
                }`}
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
            <nav className="flex flex-col gap-3 rounded-3xl border border-[#EDE5D8] bg-[#FAF8F3]/98 p-5 shadow-xl backdrop-blur-xl">
              {navLinks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    scrollToId(item.id);
                  }}
                  className="py-1 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[#193B32]"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToId('planes');
                }}
                className="home-metallic-btn mt-1 rounded-full bg-[#193B32] px-5 py-3 text-center text-xs font-bold uppercase tracking-[0.16em] text-[#FAF8F3]"
              >
                Cotizar mi celebración
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main>
        {/* ═════════════════════════════════════════════════════════════════════
         * 1. PORTADA CINEMATOGRÁFICA
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="inicio"
          className="relative flex min-h-[90svh] items-center overflow-hidden bg-[#122B24] pb-16 pt-28 text-[#FAF8F3] sm:pb-24 sm:pt-36"
        >
          {/* Fotografía protagonista con zoom ambiental muy lento y estable */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src="/images/editorial/hero-celebration.jpg"
              alt="Celebración elegante iluminada"
              className="home-hero-zoom h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0C1E19]/95 via-[#142F27]/85 to-[#142F27]/55" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#122B24] via-transparent to-[#0C1E19]/40" />
          </div>

          <CinematicLight intensity="soft" />

          <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 px-5 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="home-title-reveal text-[10px] font-semibold uppercase tracking-[0.32em] text-[#B99A61] sm:text-[11px]">
                Aurevia Signature Experience
              </p>

              <h1 className="home-title-reveal home-delay-1 mt-5 font-serif text-4xl font-semibold leading-[1.05] text-white sm:text-6xl lg:text-[4.25rem]">
                Hay momentos que merecen ser{' '}
                <span className="italic text-[#E5C98B]">inolvidables.</span>
              </h1>

              <p className="home-title-reveal home-delay-2 mt-6 max-w-xl text-base leading-relaxed text-[#EDE5D8]/90 sm:text-lg">
                Invitaciones digitales y experiencias que conectan a todos tus invitados.
              </p>

              <div className="home-title-reveal home-delay-3 mt-9">
                <button
                  type="button"
                  onClick={() => scrollToId('experiencias')}
                  className="home-metallic-btn inline-flex min-h-[52px] items-center gap-3 rounded-full bg-[#B99A61] px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-[#14261F] shadow-xl transition duration-300 hover:-translate-y-0.5 hover:bg-[#FAF8F3]"
                >
                  <span>Descubre Aurevia</span>
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Composición editorial asimétrica con Parallax ligero */}
            <div className="hidden lg:col-span-5 lg:block">
              <SoftParallax speed={0.05}>
                <div className="relative mx-auto max-w-[360px]">
                  <div className="aspect-[4/5] overflow-hidden rounded-[2rem] border border-[#B99A61]/45 bg-[#0F251F] shadow-2xl">
                    <img
                      src="/images/editorial/demo-wedding-cover.jpg"
                      alt="Experiencia editorial Aurevia"
                      className="h-full w-full object-cover object-[center_22%]"
                    />
                    <div className="pointer-events-none absolute inset-0 rounded-[2rem] bg-gradient-to-t from-[#0C1E19]/85 via-transparent to-transparent" />
                    <div className="pointer-events-none absolute inset-3.5 rounded-[1.55rem] border border-[#B99A61]/40" />
                    <div className="absolute inset-x-0 bottom-0 p-7 text-center">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.28em] text-[#E5C98B]">
                        Diseño · Emoción · Recuerdos
                      </p>
                      <p className="mt-1.5 font-serif text-2xl italic text-white">
                        Todo desde el celular, sin instalar aplicaciones.
                      </p>
                    </div>
                  </div>
                </div>
              </SoftParallax>
            </div>
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 2. EXPERIENCIAS AUREVIA
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="experiencias"
          className="scroll-mt-24 mx-auto max-w-6xl px-5 py-20 sm:px-6 sm:py-28"
        >
          <RevealOnScroll variant="fade-up">
            <div className="max-w-2xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#826735]">
                Ecosistema Interactivo
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold leading-tight text-[#193B32] sm:text-5xl">
                Mucho más que una invitación.
              </h2>
            </div>
          </RevealOnScroll>

          <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {HOME_EXPERIENCES.map((exp, idx) => (
              <RevealOnScroll
                key={exp.id}
                variant="fade-up"
                delayMs={idx * 110}
              >
                <article className="group flex h-full flex-col justify-between">
                  <div>
                    <SoftParallax speed={0.025 * (idx + 1)}>
                      <Link
                        to={exp.demoPath}
                        className="relative block aspect-[4/5] overflow-hidden rounded-[1.75rem] border border-[#EDE5D8] bg-[#F4EFE6]"
                      >
                        <img
                          src={exp.imageUrl}
                          alt={exp.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-95" />
                        <span className="absolute bottom-5 left-5 rounded-full border border-white/30 bg-black/35 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#FAF8F3] backdrop-blur-md">
                          {exp.name}
                        </span>
                      </Link>
                    </SoftParallax>

                    <div className="mt-6">
                      <h3 className="font-serif text-3xl font-semibold text-[#193B32]">
                        {exp.tagline}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#585E58]">
                        {exp.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-1">
                    <Link
                      to={exp.demoPath}
                      className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#193B32] underline decoration-[#B99A61] decoration-2 underline-offset-8 transition hover:text-[#826735]"
                    >
                      <span>Vivir demostración</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>
                  </div>
                </article>
              </RevealOnScroll>
            ))}
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 3. COLECCIONES
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="disenos"
          className="scroll-mt-24 border-y border-[#EDE5D8] bg-white px-5 py-20 sm:px-6 sm:py-28"
        >
          <div className="mx-auto max-w-6xl">
            <RevealOnScroll variant="fade-up">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#826735]">
                    Colecciones Aurevia
                  </p>
                  <h2 className="mt-2 font-serif text-4xl font-semibold leading-tight text-[#193B32] sm:text-5xl">
                    Tu historia. Tu estilo.
                  </h2>
                </div>

                <Link
                  to="/experiencias"
                  className="home-metallic-btn inline-flex min-h-[46px] self-start items-center gap-2.5 rounded-full bg-[#193B32] px-7 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#FAF8F3] transition duration-300 hover:-translate-y-0.5 hover:bg-[#235044] sm:self-auto"
                >
                  <span>Explorar colecciones</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#B99A61]" />
                </Link>
              </div>
            </RevealOnScroll>

            <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {curatedStyles.map((styleItem, idx) => (
                <RevealOnScroll
                  key={styleItem.id}
                  variant="fade-up"
                  delayMs={idx * 100}
                >
                  <InvitationMiniatureCard
                    styleItem={styleItem}
                    isSelected={false}
                    onExplore={(item) => setPreviewingStyle(item)}
                  />
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </section>

        {/* ═════════════════════════════════════════════════════════════════════
         * 4. CIERRE COMERCIAL (PLANES, COTIZACIÓN Y WHATSAPP)
         * ═════════════════════════════════════════════════════════════════════ */}
        <section
          id="planes"
          className="scroll-mt-24 relative overflow-hidden bg-[#193B32] px-5 py-20 text-[#FAF8F3] sm:px-6 sm:py-28"
        >
          <CinematicLight intensity="soft" />

          <div className="relative z-10 mx-auto max-w-6xl">
            <RevealOnScroll variant="fade-up">
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#B99A61]">
                  Planes Oficiales · Un Solo Pago por Evento
                </p>
                <h2 className="mt-3 font-serif text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-6xl">
                  Hagamos inolvidable tu celebración.
                </h2>
              </div>
            </RevealOnScroll>

            {/* Resumen ejecutivo de los 4 planes conservando precios y condiciones reales */}
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(['essential', 'memories', 'experience', 'signature'] as PlanCode[]).map(
                (code, idx) => {
                  const plan = RESTRUCTURED_PLANS[code];
                  const priceCop = resolvePlanPrice(code);
                  const isRecommended = Boolean(plan.recommended);

                  return (
                    <RevealOnScroll key={code} variant="fade-up" delayMs={idx * 80}>
                      <Link
                        to={`/experiencias?plan=${code}#planes`}
                        className={`group flex h-full flex-col justify-between rounded-[1.5rem] border p-6 transition-all duration-300 hover:-translate-y-1 ${
                          isRecommended
                            ? 'border-[#B99A61] bg-[#FAF8F3] text-[#193B32] shadow-2xl'
                            : 'border-white/15 bg-white/[0.05] text-[#FAF8F3] backdrop-blur-sm hover:border-[#B99A61]/60 hover:bg-white/[0.08]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-[0.2em] ${
                                isRecommended ? 'text-[#826735]' : 'text-[#B99A61]'
                              }`}
                            >
                              Plan {plan.displayName}
                            </span>
                            {isRecommended && (
                              <span className="rounded-full bg-[#193B32] px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FAF8F3]">
                                Favorito
                              </span>
                            )}
                          </div>

                          <p className="play-tabular mt-4 font-serif text-3xl font-bold">
                            {formatCop(priceCop)}
                          </p>
                          <p
                            className={`mt-2 text-xs leading-relaxed ${
                              isRecommended ? 'text-[#585E58]' : 'text-[#EDE5D8]/80'
                            }`}
                          >
                            {plan.tagline}
                          </p>
                        </div>

                        <span
                          className={`mt-6 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] ${
                            isRecommended ? 'text-[#193B32]' : 'text-[#E5C98B]'
                          }`}
                        >
                          <span>Ver alcance</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                        </span>
                      </Link>
                    </RevealOnScroll>
                  );
                },
              )}
            </div>

            {/* Acción comercial directa */}
            <RevealOnScroll variant="fade-up" delayMs={180}>
              <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="home-metallic-btn inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full bg-[#B99A61] px-8 py-3.5 text-xs font-bold uppercase tracking-[0.18em] text-[#14261F] shadow-xl transition duration-300 hover:-translate-y-0.5 hover:bg-[#FAF8F3]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Cotizar por WhatsApp</span>
                </a>

                <Link
                  to="/experiencias#planes"
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-white/25 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F3] transition duration-300 hover:border-[#B99A61] hover:bg-white/10"
                >
                  <span>Comparar planes completos</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#B99A61]" />
                </Link>
              </div>
            </RevealOnScroll>
          </div>
        </section>
      </main>

      {/* Pie corporativo discreto */}
      <footer className="border-t border-white/10 bg-[#132C25] px-5 py-8 text-xs text-[#EDE5D8]/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <AureviaLogo variant="light" size="sm" />
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link to="/experiencias" className="transition hover:text-white">
              Experiencias
            </Link>
            <Link to="/admin/login" className="transition hover:text-white">
              Mi Evento
            </Link>
            <Link to="/privacidad" className="transition hover:text-white">
              Privacidad
            </Link>
            <Link to="/terminos" className="transition hover:text-white">
              Términos
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-white"
            >
              WhatsApp {AUREVIA_CONTACT.whatsappDisplay}
            </a>
            <a href={AUREVIA_CONTACT.mailtoUrl} className="transition hover:text-white">
              {AUREVIA_CONTACT.email}
            </a>
          </div>
        </div>
      </footer>

      <ShowroomStylePreviewModal
        styleItem={previewingStyle}
        returnCategoryLabel="Inicio"
        onClose={() => setPreviewingStyle(null)}
        onSelectStyle={(item) => {
          setPreviewingStyle(null);
          navigate(`/experiencias?cat=${item.category}&style=${item.id}#planes`);
        }}
      />
    </div>
  );
}
