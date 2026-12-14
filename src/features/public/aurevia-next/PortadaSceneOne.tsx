import type { RefObject } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { AureviaEmblemAnimated } from './AureviaEmblemAnimated';
import { MosaicParticles } from './MosaicParticles';

interface PortadaSceneOneProps {
  heroRef: RefObject<HTMLElement>;
  mosaicRef: RefObject<HTMLElement>;
  epilogueRef: RefObject<HTMLElement>;
  whatsappUrl: string;
}

const MANIFESTO_WORDS = [
  'Donde',
  'una',
  'invitación',
  'deja',
  'de',
  'ser',
  'estática',
  'y',
  'se',
  'convierte',
  'en',
  'memoria',
  'viva.',
];

const MOSAIC_COL_LEFT = [
  { src: '/images/editorial/demo-wedding-cover.jpg', alt: 'Boda editorial Aurevia', to: '/demo/boda-valeria-alejandro?plan=experience', label: 'BODAS' },
  { src: '/images/editorial/baby-shower-cover.jpg', alt: 'Baby Shower Aurevia', to: '/demo/baby-shower-emma?plan=memories', label: 'BABY' },
  { src: '/images/editorial/wedding-moment-2.jpg', alt: 'Brindis de celebración', to: '/experiencias?cat=wedding', label: 'VER' },
  { src: '/images/editorial/corporate-cover.jpg', alt: 'Encuentro corporativo Aurevia', to: '/demo/aurevia-business-summit-2027?plan=experience', label: 'CORP' },
];

const MOSAIC_COL_CENTER = [
  { src: '/images/editorial/demo-xv-cover.jpg', alt: 'XV Años Isabella', to: '/demo/xv-isabella?plan=experience', label: 'XV AÑOS' },
  { src: '/images/editorial/hero-celebration.jpg', alt: 'Escena principal de gala', to: '/experiencias', label: 'GALA' },
  { src: '/images/editorial/demo-birthday-cover.jpg', alt: 'Cumpleaños Golden Night', to: '/demo/cumpleanos-golden-night?plan=experience', label: 'FIESTA' },
  { src: '/images/demo/xv-glam-gala.jpg', alt: 'Noche de celebración', to: '/demo/xv-isabella?plan=memories', label: 'ABRIR' },
];

const MOSAIC_COL_RIGHT = [
  { src: '/images/editorial/graduation-cover.jpg', alt: 'Graduación Valentina', to: '/demo/graduacion-valentina?plan=memories', label: 'GRADOS' },
  { src: '/images/editorial/wedding-moment-1.jpg', alt: 'Recuerdos compartidos en vivo', to: '/experiencias', label: 'SOCIAL' },
  { src: '/images/editorial/birthday-moment-1.jpg', alt: 'Momentos espontáneos', to: '/demo/cumpleanos-golden-night?plan=memories', label: 'LIVE' },
  { src: '/images/editorial/corporate-moment-1.jpg', alt: 'Experiencia ejecutiva', to: '/experiencias?cat=corporate', label: 'SUMMIT' },
];

/**
 * ESCENA 1 — AUREVIA (Primer Entregable)
 * 1A. Apertura espacial en sándwich Z: fotografías sin marcos a distintas velocidades
 *     envolviendo por delante y por detrás la tipografía cinética monumental.
 * 1B. Mosaico a sangre de 3 columnas contrapuestas con despliegue 3D del wordmark AUREVIA.
 * 1C. Epílogo editorial con orbes atmosféricos y acceso directo a las rutas comerciales.
 */
export function PortadaSceneOne({
  heroRef,
  mosaicRef,
  epilogueRef,
  whatsappUrl,
}: PortadaSceneOneProps) {
  return (
    <>
      {/* ═══════════════════════════════════════════════════════════════════════
       * SUB-ESCENA 1A · LIENZO ESPACIAL MULTICAPA (Z-SANDWICH)
       * ═══════════════════════════════════════════════════════════════════════ */}
      <section
        ref={heroRef}
        id="escena-aurevia"
        className="relative min-h-[100svh] w-full overflow-hidden bg-[#F8F4EC] pt-20 pb-8 sm:pt-24 sm:pb-10"
      >
        {/* Orbes atmosféricos difusos vinculados al desplazamiento */}
        <div
          aria-hidden="true"
          className="an-orb-champagne pointer-events-none absolute -left-[12vw] top-[8vh] h-[48vw] min-h-[320px] w-[48vw] min-w-[320px] rounded-full opacity-65 blur-[90px]"
          style={{
            background: 'radial-gradient(circle, rgba(226,202,163,0.85) 0%, rgba(248,244,236,0) 70%)',
          }}
        />
        <div
          aria-hidden="true"
          className="an-orb-blush pointer-events-none absolute -right-[10vw] bottom-[6vh] h-[44vw] min-h-[300px] w-[44vw] min-w-[300px] rounded-full opacity-55 blur-[95px]"
          style={{
            background: 'radial-gradient(circle, rgba(225,193,184,0.72) 0%, rgba(248,244,236,0) 72%)',
          }}
        />

        {/* CAPA Z-1 (FONDO PROFUNDO): Fotografía arquitectónica velada */}
        <div
          aria-hidden="true"
          className="an-parallax-bg pointer-events-none absolute inset-x-[6%] top-[13%] h-[62vh] overflow-hidden opacity-[0.22] sm:inset-x-[15%] sm:h-[68vh]"
        >
          <img
            src="/images/editorial/hero-celebration.jpg"
            alt=""
            className="h-[124%] w-full object-cover"
          />
        </div>

        <div className="relative mx-auto flex min-h-[calc(100svh-7.5rem)] max-w-[1440px] flex-col justify-between px-5 sm:px-9">
          {/* Metadato editorial superior */}
          <div className="relative z-30 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.28em] text-[#7A6855]">
            <span className="an-mask-line">
              <span>Escena 01 — Atelier Digital</span>
            </span>
            <span className="hidden sm:block">
              <span className="an-mask-line">
                <span className="[animation-delay:120ms]">Colombia · Ediciones a Medida</span>
              </span>
            </span>
          </div>

          {/* COMPOSICIÓN CENTRAL EN SÁNDWICH Z */}
          <div className="relative my-auto py-6 sm:py-8">
            {/* CAPA Z-2 (DETRÁS DE LAS LETRAS): Placas fotográficas asimétricas sin marcos */}
            <Link
              to="/demo/xv-isabella?plan=experience"
              data-cursor-label="XV AÑOS"
              className="an-parallax-mid-right an-shutter-reveal absolute right-0 top-[2%] z-10 w-[38vw] max-w-[210px] overflow-hidden sm:right-[4%] sm:top-[0%] sm:w-[18vw] sm:max-w-[245px]"
            >
              <img
                src="/images/editorial/demo-xv-cover.jpg"
                alt="Colección XV Años Isabella"
                className="aspect-[3/4] w-full object-cover transition-transform duration-700 ease-out hover:scale-105"
              />
            </Link>

            <Link
              to="/demo/graduacion-valentina?plan=memories"
              data-cursor-label="GRADOS"
              className="an-parallax-mid-left an-shutter-reveal absolute bottom-[0%] left-0 z-10 hidden w-[16vw] max-w-[215px] overflow-hidden md:block lg:left-[3%]"
            >
              <img
                src="/images/editorial/graduation-cover.jpg"
                alt="Celebración de grado Aurevia"
                className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out hover:scale-105"
              />
            </Link>

            {/* CAPA Z-3 (PLANO MEDIO): Banda tipográfica monumental vinculada al scroll */}
            <div className="an-hero-marquee-wrap pointer-events-none relative z-20 -mx-5 select-none overflow-hidden py-3 sm:-mx-9">
              <div className="an-hero-marquee-track flex w-max items-baseline whitespace-nowrap">
                {[0, 1].map((copy) => (
                  <div key={copy} className="flex items-baseline pr-12 sm:pr-20">
                    <span className="font-display text-[16vw] font-medium uppercase leading-[0.88] tracking-[-0.02em] text-[#261F1A] sm:text-[12vw]">
                      AUREVIA
                    </span>
                    <span className="mx-6 font-serif text-[10.5vw] font-light italic leading-none text-[#9A7842] sm:mx-10 sm:text-[7.8vw]">
                      celebra el instante
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* CAPA Z-4 (PRIMER PLANO — DELANTE DE LA TIPOGRAFÍA MONUMENTAL) */}
            <div className="pointer-events-none relative z-30 mx-auto -mt-[8.5vw] flex justify-center sm:-mt-[7vw]">
              <Link
                to="/demo/boda-valeria-alejandro?plan=experience"
                data-cursor-label="ABRIR OBRA"
                className="an-parallax-foreground an-shutter-reveal pointer-events-auto relative w-[58vw] max-w-[290px] overflow-hidden shadow-[0_38px_90px_-36px_rgba(28,23,20,0.55)] sm:w-[23vw] sm:max-w-[335px]"
              >
                <img
                  src="/images/editorial/demo-wedding-cover.jpg"
                  alt="Valeria y Alejandro — Invitación viva Aurevia"
                  className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out hover:scale-[1.04]"
                />
              </Link>

              {/* Detalle secundario en primerísimo plano (solo escritorio amplio) */}
              <Link
                to="/experiencias"
                data-cursor-label="SOCIAL"
                className="an-parallax-foreground-fast pointer-events-auto absolute bottom-[6%] right-[11%] hidden w-[13vw] max-w-[175px] overflow-hidden shadow-[0_26px_60px_-28px_rgba(28,23,20,0.5)] lg:block"
              >
                <img
                  src="/images/editorial/wedding-moment-1.jpg"
                  alt="Recuerdos compartidos en Aurevia Social"
                  className="aspect-square w-full object-cover transition-transform duration-700 ease-out hover:scale-105"
                />
              </Link>
            </div>
          </div>

          {/* Proscenio inferior: manifiesto palabra por palabra + hilo de scroll */}
          <div className="relative z-30 mt-6 grid items-end gap-8 border-t border-[#DFD2BE]/80 pt-6 md:grid-cols-[1.2fr_0.8fr]">
            <p className="max-w-xl font-serif text-2xl font-normal leading-[1.22] text-[#261F1A] sm:text-3xl">
              {MANIFESTO_WORDS.map((word, idx) => {
                const isAccent = word === 'memoria' || word === 'viva.';
                return (
                  <span key={`${word}-${idx}`} className="mr-[0.28em] inline-block overflow-hidden align-bottom">
                    <span
                      style={{ animationDelay: `${260 + idx * 32}ms` }}
                      className={`an-word-rise inline-block ${
                        isAccent ? 'italic text-[#9A7842]' : ''
                      }`}
                    >
                      {word}
                    </span>
                  </span>
                );
              })}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4 md:justify-end">
              <Link
                to="/experiencias"
                className="group inline-flex items-center gap-2 rounded-full border border-[#261F1A] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#261F1A] transition duration-300 hover:bg-[#261F1A] hover:text-[#FAF6EE]"
              >
                <span>Explorar experiencias</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>

              <div className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#7A6855]">
                <span>Deslizar</span>
                <span className="relative h-9 w-[1px] overflow-hidden bg-[#DFD2BE]">
                  <span className="an-scroll-thread absolute inset-0 bg-[#9A7842]" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
       * SUB-ESCENA 1B · MOSAICO A SANGRE + WORDMARK 3D VINCULADO AL SCROLL
       * ═══════════════════════════════════════════════════════════════════════ */}
      <section
        ref={mosaicRef}
        aria-label="Universo visual Aurevia"
        className="relative h-[165vh] bg-[#1C1714] text-[#FAF6EE] sm:h-[185vh]"
      >
        <div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden">
          {/* Retícula fotográfica sin marcos ni bordes con deriva contrapuesta */}
          <div className="an-mosaic-scale absolute inset-0 grid grid-cols-2 gap-3 px-3 opacity-60 md:grid-cols-3 md:gap-5 md:px-6">
            <div className="an-col-drift-up flex flex-col gap-3 md:gap-5">
              {MOSAIC_COL_LEFT.map((item) => (
                <Link
                  key={item.src}
                  to={item.to}
                  data-cursor-label={item.label}
                  className="block overflow-hidden"
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </Link>
              ))}
            </div>

            <div className="an-col-drift-down flex flex-col gap-3 md:gap-5">
              {MOSAIC_COL_CENTER.map((item) => (
                <Link
                  key={item.src}
                  to={item.to}
                  data-cursor-label={item.label}
                  className="block overflow-hidden"
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </Link>
              ))}
            </div>

            <div className="an-col-drift-up hidden flex-col gap-5 md:flex">
              {MOSAIC_COL_RIGHT.map((item) => (
                <Link
                  key={item.src}
                  to={item.to}
                  data-cursor-label={item.label}
                  className="block overflow-hidden"
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </Link>
              ))}
            </div>
          </div>

          {/* Velo radial para garantizar contraste impecable del wordmark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(28,23,20,0.76) 0%, rgba(28,23,20,0.42) 58%, rgba(28,23,20,0.82) 100%)',
            }}
          />

          <MosaicParticles />
          {/* Hito de identidad monumental desplegado en 3D con el scroll */}
          <div className="pointer-events-none relative z-20 flex flex-col items-center px-4 text-center [perspective:1100px]">
            <AureviaEmblemAnimated tone="light" size="monument" />
            <h1 className="an-monument-wordmark mt-5 font-display text-[15vw] font-medium uppercase leading-[0.86] text-[#FAF6EE] sm:text-[13.2vw]">
              AUREVIA
            </h1>
            <p className="mt-4 max-w-xl font-serif text-lg font-light italic tracking-wide text-[#E6D2AE] sm:text-2xl">
              Invitaciones digitales · Red social privada · Juegos en vivo · Pantalla gigante
            </p>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
       * SUB-ESCENA 1C · EPÍLOGO EDITORIAL DE LA PORTADA
       * ═══════════════════════════════════════════════════════════════════════ */}
      <section
        ref={epilogueRef}
        className="relative overflow-hidden bg-[#F8F4EC] px-5 py-24 text-[#261F1A] sm:px-9 sm:py-32"
      >
        <div
          aria-hidden="true"
          className="an-epilogue-orb pointer-events-none absolute right-[8%] top-[18%] h-[36vw] min-h-[260px] w-[36vw] min-w-[260px] rounded-full opacity-60 blur-[85px]"
          style={{
            background: 'radial-gradient(circle, rgba(226,202,163,0.9) 0%, rgba(248,244,236,0) 70%)',
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1280px]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#9A7842]">
            Dirección Artística · Portada Aurevia NEXT
          </p>

          <h2 className="mt-6 font-display text-4xl font-medium uppercase leading-[1.02] tracking-[-0.01em] text-[#261F1A] sm:text-6xl lg:text-[5.2rem]">
            <span className="block">No diseñamos plantillas.</span>
            <span className="block sm:pl-[8%]">
              Coreografiamos{' '}
              <em className="font-serif font-light lowercase italic tracking-normal text-[#9A7842]">
                emociones
              </em>
            </span>
            <span className="block sm:pl-[16%]">para toda la celebración.</span>
          </h2>

          <div className="mt-14 grid gap-8 border-t border-[#DFD2BE] pt-10 md:grid-cols-[1fr_auto] md:items-end">
            <p className="max-w-lg text-sm leading-relaxed text-[#5E5044] sm:text-base">
              Desde <strong className="font-semibold text-[#261F1A]">$60.000 COP</strong> (Invita),{' '}
              <strong className="font-semibold text-[#261F1A]">$120.000 COP</strong> (Recuerda), más los
              planes <strong className="font-semibold text-[#261F1A]">Celebra</strong> e{' '}
              <strong className="font-semibold text-[#261F1A]">Impresiona</strong>. Pago único por
              celebración, sin aplicaciones ni fricción para tus invitados.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to="/experiencias"
                className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[#261F1A] px-7 text-xs font-semibold uppercase tracking-[0.2em] text-[#FAF6EE] transition hover:bg-[#9A7842]"
              >
                <span>Ir al showroom comercial</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[50px] items-center rounded-full border border-[#261F1A]/35 px-7 text-xs font-semibold uppercase tracking-[0.2em] text-[#261F1A] transition hover:border-[#261F1A]"
              >
                Hablar con Aurevia
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
