import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Lock, Mail, MessageCircle } from 'lucide-react';
import { AUREVIA_CONTACT } from '@/lib/brandConfig';
import { AureviaEmblemAnimated } from './AureviaEmblemAnimated';

interface Scene07ConversionClosureProps {
  whatsappUrl: string;
}

const COMMERCIAL_FAQS = [
  {
    q: '¿Mis invitados necesitan descargar alguna aplicación o registrarse?',
    a: 'No. Toda la experiencia Aurevia (invitación, confirmación RSVP, cámara con marcos de Aurevia Social y juegos de Aurevia Play) abre al instante desde el navegador de cualquier Android, iPhone o iPad mediante un único enlace o código QR.',
  },
  {
    q: '¿El pago es único o existe alguna mensualidad?',
    a: 'Es un pago único por celebración en pesos colombianos ($60.000 Invita, $120.000 Recuerda y plan Celebra con cotización según tu celebración, incluyendo Aurevia Play, Live y video recordatorio Aurevia Film). No existen suscripciones ni cobros recurrentes. El pago se coordina directamente por transferencia bancaria, Nequi o Daviplata.',
  },
  {
    q: '¿Cuánto tarda la entrega de mi invitación personalizada?',
    a: 'Entregamos tu invitación y portal listos entre 24 y 48 horas hábiles tras recibir tus fotografías y datos del evento, incluyendo de 2 a 3 rondas de ajustes según el plan elegido.',
  },
  {
    q: '¿Las fotografías compartidas por los invitados son públicas?',
    a: 'No. Aurevia Social y tu álbum son espacios privados exclusivos para tu celebración, con control de moderación antes de proyectar contenidos en la pantalla gigante de Aurevia Live.',
  },
  {
    q: '¿Cómo ingreso al portal privado de mi celebración?',
    a: 'Al contratar tu plan recibes el enlace privado de anfitrión («Mi celebración») donde consultas confirmaciones, descargas fotografías en alta resolución y personalizas dinámicas.',
  },
] as const;

/**
 * ESCENA 07 — CONVERSIÓN, PREGUNTAS FRECUENTES Y CIERRE CINEMATOGRÁFICO
 * Integra contratación directa por WhatsApp, correo, preguntas clave, legales,
 * acceso al portal privado del cliente y acceso discreto a Aurevia Studio.
 */
export function Scene07ConversionClosure({ whatsappUrl }: Scene07ConversionClosureProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section
      id="cierre"
      className="relative overflow-hidden border-t border-[#E8DCC8]/12 bg-[#0B0907] px-5 pt-24 pb-12 text-[#FAF6EE] sm:px-9 sm:pt-32"
    >
      <div className="mx-auto max-w-[1280px]">
        {/* Preguntas frecuentes estratégicas */}
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#C6A56B]">
              Preguntas Frecuentes
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold uppercase leading-tight text-[#FAF6EE] sm:text-4xl">
              Todo claro antes de tu gran día.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#E8DCC8]/75">
              Acompañamiento personalizado desde la primera prueba de diseño hasta el cierre de tu galería de recuerdos.
            </p>
          </div>

          <div className="divide-y divide-[#E8DCC8]/12 border-y border-[#E8DCC8]/12 lg:col-span-7">
            {COMMERCIAL_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="font-serif text-lg font-medium text-[#FAF6EE] sm:text-xl">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#C6A56B] transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ${
                      isOpen ? 'mt-3 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <p className="overflow-hidden text-xs leading-relaxed text-[#E8DCC8]/80 sm:text-sm">
                      {item.a}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Banner monumental de conversión final (inspirado en el cierre de referencia) */}
        <div className="mt-20 overflow-hidden rounded-[2.4rem] border border-[#C6A56B]/35 bg-gradient-to-br from-[#17120E] via-[#120E0B] to-[#0B0907] p-8 text-center shadow-[0_34px_90px_-34px_rgba(0,0,0,0.9)] sm:p-14">
          <p className="text-[10px] font-bold uppercase tracking-[0.32em] text-[#C6A56B]">
            Atención Directa en Colombia
          </p>
          <h2 className="mt-4 font-display text-[clamp(2.2rem,7vw,5.4rem)] font-semibold uppercase leading-[0.94] text-[#FAF6EE]">
            Hagamos inolvidable
            <br />
            <span className="font-serif font-light lowercase italic text-[#C6A56B]">
              tu celebración
            </span>
          </h2>

          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex min-h-[54px] items-center justify-center gap-3 rounded-full bg-[#C6A56B] px-9 text-xs font-bold uppercase tracking-[0.2em] text-[#0B0907] transition duration-300 hover:bg-[#DFC08A]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Escribir por WhatsApp ({AUREVIA_CONTACT.whatsappDisplay})</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45" />
            </a>

            <a
              href={AUREVIA_CONTACT.mailtoUrl}
              className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-full border border-[#E8DCC8]/25 bg-[#14100D] px-7 text-xs font-semibold uppercase tracking-[0.18em] text-[#FAF6EE] transition hover:border-[#C6A56B] hover:text-[#C6A56B]"
            >
              <Mail className="h-4 w-4 text-[#C6A56B]" />
              <span>{AUREVIA_CONTACT.email}</span>
            </a>
          </div>
        </div>

        {/* Pie legal, portal privado y acceso administrativo discreto */}
        <footer className="mt-16 flex flex-col items-start justify-between gap-6 border-t border-[#E8DCC8]/12 pt-8 text-xs text-[#E8DCC8]/70 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <AureviaEmblemAnimated tone="light" size="nav" />
            <span className="hidden text-[#E8DCC8]/30 sm:inline">|</span>
            <span className="text-[11px]">© 2026 AUREVIA · Experiencias Digitales para Celebraciones</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-medium uppercase tracking-[0.16em]">
            <Link to="/experiencias" className="transition hover:text-[#C6A56B]">
              Portal Experiencias
            </Link>
            <Link to="/demo" className="transition hover:text-[#C6A56B]">
              Demostraciones
            </Link>
            <Link to="/privacidad" className="transition hover:text-[#C6A56B]">
              Privacidad
            </Link>
            <Link to="/terminos" className="transition hover:text-[#C6A56B]">
              Términos
            </Link>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1 text-[#C6A56B] transition hover:text-[#FAF6EE]"
            >
              <Lock className="h-3 w-3" />
              <span>Mi Celebración / Studio</span>
            </Link>
          </div>
        </footer>
      </div>
    </section>
  );
}
