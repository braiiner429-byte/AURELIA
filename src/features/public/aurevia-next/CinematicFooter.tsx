import { memo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight, ChevronDown, Lock, Mail, MessageCircle } from 'lucide-react';
import { AUREVIA_CONTACT } from '@/lib/brandConfig';
import { AureviaEmblemAnimated } from './AureviaEmblemAnimated';
import { InfiniteGradientCarousel } from './closing-carousel/InfiniteGradientCarousel';

gsap.registerPlugin(ScrollTrigger);

interface CinematicFooterProps {
  whatsappUrl: string;
  signatureDemoHref?: string;
  reducedMotion?: boolean;
}

const COMMERCIAL_FAQS = [
  {
    q: '¿Mis invitados necesitan descargar alguna aplicación o registrarse?',
    a: 'No. Toda la experiencia Aurevia (invitación, confirmación sencilla RSVP, cámara con marcos de Aurevia Social y dinámicas de Aurevia Play) abre directamente desde el navegador de cualquier Android, iPhone o iPad mediante un único enlace o código QR.',
  },
  {
    q: '¿El pago es único o existe alguna mensualidad?',
    a: 'Es un pago único por celebración en pesos colombianos ($60.000 Invita, $120.000 Recuerda y plan Celebra con cotización directa, incluyendo Aurevia Play, Live y video recordatorio Aurevia Film). No existen suscripciones ni cobros recurrentes.',
  },
  {
    q: '¿Cuánto tarda la entrega de mi invitación personalizada?',
    a: 'Entregamos tu invitación y portal listos entre 24 y 48 horas hábiles tras recibir tus fotografías y datos del evento, con acompañamiento personalizado.',
  },
  {
    q: '¿Las fotografías compartidas por los invitados son públicas?',
    a: 'No. Aurevia Social y tu álbum operan como espacios privados exclusivos para tu celebración, con control de moderación antes de proyectar contenidos en Aurevia Live.',
  },
  {
    q: '¿Cómo ingreso al portal privado de mi celebración?',
    a: 'Al contratar tu plan recibes el acceso privado a «Mi celebración», desde donde consultas confirmaciones, invitados, estadísticas y recuerdos aprobados.',
  },
] as const;

/**
 * ESCENA 13 — CIERRE CINEMATOGRÁFICO (`CinematicFooter`)
 * Conecta visualmente con la apertura: las fotografías del recorrido se reorganizan en un friso
 * final sobre `#080808`, revelando «CELEBRA DE OTRA MANERA.», contratación, FAQ, legales,
 * portal privado y una animación breve del símbolo original de Aurevia.
 */
export const CinematicFooter = memo(function CinematicFooter({
  whatsappUrl,
  signatureDemoHref,
  reducedMotion = false,
}: CinematicFooterProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const closingCrestRef = useRef<HTMLDivElement>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useGSAP(
    () => {
      if (reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !sectionRef.current) return;

      if (closingCrestRef.current) {
        gsap.fromTo(
          closingCrestRef.current,
          { scale: 0.82, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: closingCrestRef.current,
              start: 'top 90%',
            },
          },
        );
      }
    },
    { scope: sectionRef, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  return (
    <section
      ref={sectionRef}
      id="contratar"
      className="scroll-mt-16 relative overflow-hidden border-t border-[#EDE2D2]/12 bg-[#080808] px-5 pt-24 pb-14 text-[#FAF7F2] sm:px-9 sm:pt-32"
    >
      <div id="cierre" className="mx-auto max-w-[1380px]">
        {/* Infinite Gradient 3D Carousel con las 6 celebraciones */}
        <InfiniteGradientCarousel reducedMotion={reducedMotion} />

        {/* Declaración monumental de cierre: CELEBRA DE OTRA MANERA. */}
        <div className="mt-16 border-b border-[#EDE2D2]/12 pb-16 text-center sm:mt-20">
          <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#D7BD91]">
            Aurevia · Atención Personalizada en Colombia
          </p>

          <h2 className="mx-auto mt-4 max-w-4xl font-serif text-[clamp(2.6rem,7.8vw,6.4rem)] font-light uppercase leading-[0.94] tracking-[-0.02em] text-[#FAF7F2]">
            Celebra de{' '}
            <span className="italic normal-case text-[#D7BD91]">otra manera.</span>
          </h2>

          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex min-h-[54px] items-center justify-center gap-3 border border-[#B99A65] bg-[#B99A65] px-9 text-xs font-semibold uppercase tracking-[0.2em] text-[#080808] transition duration-300 hover:border-[#D7BD91] hover:bg-[#D7BD91]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Contratar por WhatsApp ({AUREVIA_CONTACT.whatsappDisplay})</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>

            <a
              href={AUREVIA_CONTACT.mailtoUrl}
              className="inline-flex min-h-[54px] items-center justify-center gap-2.5 border border-[#EDE2D2]/24 bg-[#141210] px-7 text-xs font-medium uppercase tracking-[0.18em] text-[#FAF7F2] transition hover:border-[#D7BD91] hover:text-[#D7BD91]"
            >
              <Mail className="h-4 w-4 text-[#B99A65]" />
              <span>{AUREVIA_CONTACT.email}</span>
            </a>
          </div>
        </div>

        {/* Preguntas frecuentes editoriales */}
        <div className="mt-16 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#D7BD91]">
              Preguntas Frecuentes
            </p>
            <h3 className="mt-3 font-serif text-3xl font-light leading-tight text-[#FAF7F2] sm:text-4xl">
              Claridad total antes de tu celebración.
            </h3>
            <p className="mt-3 text-base leading-relaxed text-[#EDE2D2]/80">
              Acompañamos cada etapa desde la personalización de tu invitación hasta la entrega de
              tus recuerdos.
            </p>
          </div>

          <div className="divide-y divide-[#EDE2D2]/12 border-y border-[#EDE2D2]/12 lg:col-span-7">
            {COMMERCIAL_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-4 py-1 text-left"
                  >
                    <span className="font-serif text-lg font-normal text-[#FAF7F2] sm:text-xl">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#B99A65] transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ${
                      isOpen ? 'mt-2.5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <p className="overflow-hidden text-sm leading-relaxed text-[#EDE2D2]/82 sm:text-base">
                      {item.a}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Firma cinematográfica final con animación breve del logotipo original */}
        <div
          ref={closingCrestRef}
          className="mt-16 flex flex-col items-center border-t border-[#EDE2D2]/12 pt-12 text-center"
        >
          <AureviaEmblemAnimated tone="light" size="monument" animateEntry={!reducedMotion} />
          <p className="mt-3 font-display text-sm tracking-[0.38em] text-[#EDE2D2]/85 uppercase">
            AUREVIA
          </p>
          <p className="mt-1 font-serif text-sm italic text-[#D7BD91]">
            El arte de celebrar.
          </p>
        </div>

        {/* Enlaces comerciales, legales y acceso al portal privado */}
        <footer className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#EDE2D2]/10 pt-6 text-xs text-[#EDE2D2]/72 sm:flex-row">
          <span className="text-xs">
            © 2026 AUREVIA · Invitaciones Digitales y Experiencias Interactivas
          </span>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium uppercase tracking-[0.14em]">
            {!signatureDemoHref && (
              <Link to="/#planes" className="inline-flex min-h-[36px] items-center transition hover:text-[#D7BD91]">
                Planes y precios
              </Link>
            )}
            <Link to={signatureDemoHref ?? "/demo"} className="inline-flex min-h-[36px] items-center transition hover:text-[#D7BD91]">
              {signatureDemoHref ? 'Invitación demo' : 'Demostraciones'}
            </Link>
            <Link to="/privacidad" className="inline-flex min-h-[36px] items-center transition hover:text-[#D7BD91]">
              Privacidad
            </Link>
            <Link to="/terminos" className="inline-flex min-h-[36px] items-center transition hover:text-[#D7BD91]">
              Términos
            </Link>
            <Link
              to="/admin/login"
              className="inline-flex min-h-[36px] items-center gap-1.5 text-[#D7BD91] transition hover:text-[#FAF7F2]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Mi Celebración / Studio</span>
            </Link>
          </div>
        </footer>
      </div>
    </section>
  );
});
