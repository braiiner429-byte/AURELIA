import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronDown,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { AmbientAudioControl } from '@/components/cinematic/AmbientAudioControl';
import {
  AmbientGlow,
  CinematicLight,
  GoldenDust,
  MetallicShine,
  SoftParallax,
} from '@/components/cinematic/LightingEffects';
import { EffectsToggleButton, RevealOnScroll } from '@/components/cinematic/RevealOnScroll';
import { CustomExperienceBuilder } from '@/features/commercial/components/CustomExperienceBuilder';
import { PlansShowcaseSection } from '@/features/commercial/components/PlansShowcaseSection';
import { listCommercialPackages } from '@/features/commercial/api/commercialApi';
import { AUREVIA_CONTACT, buildAureviaWhatsAppUrl } from '@/lib/brandConfig';
import { usePageSeo } from '@/lib/seo';

const FAQS = [
  {
    q: '¿Los invitados deben descargar alguna aplicación o crear cuentas?',
    a: 'No. Todas las experiencias de AUREVIA funcionan directamente desde el navegador del celular (iPhone o Android) al abrir el enlace por WhatsApp o escanear un código QR.',
  },
  {
    q: '¿Cómo se comparte una invitación?',
    a: 'Te entregamos enlaces personalizados para cada familia o invitado, además de un enlace general. Solo los copias y los envías por WhatsApp, correo electrónico o redes sociales.',
  },
  {
    q: '¿Cómo se confirma la asistencia?',
    a: 'Cada invitado abre su enlace, selecciona quiénes de su grupo asistirán dentro de los cupos asignados, puede escribir alergias o preferencias de comida y envía su respuesta en segundos. Tú ves todas las confirmaciones en un solo lugar.',
  },
  {
    q: '¿Cómo funcionan los códigos QR?',
    a: 'Cada invitado confirmado recibe su pase con código QR para agilizar el ingreso en recepción. Además, puedes imprimir códigos QR para colocar en las mesas y que los invitados suban fotos o entren a los juegos con solo apuntar la cámara.',
  },
  {
    q: '¿Cómo se comparten fotografías?',
    a: 'Al escanear el código QR de su mesa o entrar a la sección de recuerdos, los invitados eligen fotos de su galería o toman una al instante. Si activas la revisión previa, ninguna foto se publica sin tu aprobación.',
  },
  {
    q: '¿Cómo funcionan los juegos?',
    a: 'Desde sus propios celulares, los invitados responden preguntas sobre los homenajeados, completan retos de bingo fotográfico, giran la ruleta de premios, compiten en tabla de puntos por mesas y votan por canciones.',
  },
  {
    q: '¿Qué sucede si no hay internet en el lugar?',
    a: 'Las funciones en vivo (subir fotografías, juegos interactivos y pantalla gigante) necesitan conexión a internet en el salón y en los celulares. Si la señal móvil es baja en la finca o hacienda, recomendamos conectar los equipos y celulares al Wi-Fi del lugar.',
  },
  {
    q: '¿Cuánto tiempo se conservan las fotografías?',
    a: 'Tus fotos y dedicatorias permanecen disponibles durante toda la vigencia de tu plan (entre 90 y 365 días según el paquete elegido) para que las disfrutes en familia y descargues todo el álbum antes del cierre.',
  },
  {
    q: '¿Qué incluye cada paquete?',
    a: 'Todos los planes incluyen la invitación digital y la gestión de invitados. A medida que subes de plan se agregan el álbum colaborativo de fotos y firmas (Memories), los juegos y cabina musical (Experience) y la pantalla gigante en vivo (Signature).',
  },
  {
    q: '¿Qué equipos audiovisuales se necesitan para la pantalla gigante?',
    a: 'Solo necesitas un computador o tableta conectado por cable HDMI o de forma inalámbrica al televisor, proyector o pantalla LED del salón, junto con conexión estable a internet.',
  },
  {
    q: '¿Cómo puedo contratar?',
    a: 'Elige el paquete o los servicios a medida que prefieras en esta página y envíanos un mensaje por WhatsApp. Confirmamos la disponibilidad de tu fecha y apartamos tu evento con un anticipo por transferencia bancaria, Nequi o Daviplata.',
  },
  {
    q: '¿Cómo solicito soporte si necesito ayuda?',
    a: 'Te acompañamos por WhatsApp durante toda la preparación de tu evento. Si además deseas respaldo en vivo el día de la fiesta para probar la pantalla y el sonido, puedes sumar el acompañamiento técnico remoto en tu cotización.',
  },
];

export function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  usePageSeo({
    title: 'AUREVIA — Tu celebración comienza con una invitación y termina con recuerdos inolvidables',
    description:
      'Invitaciones digitales personalizadas en Colombia, confirmación de asistencia por WhatsApp, álbum de fotos de tus invitados, juegos, música y pantalla gigante para bodas, XV años y cumpleaños.',
    canonicalPath: '/',
  });

  const packagesQuery = useQuery({
    queryKey: ['commercial', 'packages', 'public'],
    queryFn: () => listCommercialPackages(false),
  });

  const packages = packagesQuery.data ?? [];

  const whatsappText =
    'Hola AUREVIA, quiero información sobre sus invitaciones digitales y experiencias interactivas para mi celebración.';
  const whatsappUrl = buildAureviaWhatsAppUrl(whatsappText);

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      {/* Navegación Editorial */}
      <header className="sticky top-0 z-40 border-b border-[#EDE5D8] bg-[#FAF8F3]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3.5">
          <Link to="/" aria-label="AUREVIA Inicio" className="anim-subtle_fade">
            <AureviaLogo variant="dark" size="md" />
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#585E58] lg:flex">
            <a href="#paquetes" className="transition hover:text-[#193B32]">
              Planes y Precios
            </a>
            <a href="#servicios-personalizados" className="transition hover:text-[#193B32]">
              Servicios a Medida
            </a>
            <a href="#preguntas" className="transition hover:text-[#193B32]">
              Preguntas
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden xl:flex items-center gap-2">
              <AmbientAudioControl mood="commercial" />
              <EffectsToggleButton />
            </div>
            <Link
              to="/experiencias"
              className="hidden rounded-full border border-[#193B32]/25 px-4 py-2 text-xs font-semibold text-[#193B32] transition hover:bg-[#EDE5D8]/60 sm:inline-block"
            >
              Ver Ejemplos
            </Link>
            <Link
              to="/admin/login"
              className="rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#235044]"
            >
              Ingresar a mi Evento
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#193B32]/20 text-[#193B32] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#EDE5D8] bg-[#FAF8F3] px-5 py-4 lg:hidden">
            <nav className="flex flex-col gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#193B32]">
              <a href="#paquetes" onClick={() => setMobileMenuOpen(false)}>Planes y Precios</a>
              <a href="#servicios-personalizados" onClick={() => setMobileMenuOpen(false)}>Servicios a Medida</a>
              <a href="#preguntas" onClick={() => setMobileMenuOpen(false)}>Preguntas</a>
              <Link
                to="/experiencias"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-block rounded-full border border-[#193B32]/25 px-4 py-2 text-center"
              >
                Ver Ejemplos
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* Portada Publicitaria Cinematográfica */}
      <section className="relative overflow-hidden bg-[#193B32] text-[#FAF8F3]">
        {/* Capa 1: Fotografía editorial con movimiento lento Ken Burns */}
        <div className="absolute inset-0 overflow-hidden">
          <img
            src="/images/editorial/hero-celebration.jpg"
            alt="Celebración elegante iluminada con velas y detalles dorados"
            className="anim-ken_burns h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F251F]/95 via-[#193B32]/85 to-[#193B32]/65" />
        </div>

        {/* Capa 2: Iluminación ambiental y partículas doradas */}
        <AmbientGlow color="rgba(185, 154, 97, 0.28)" position="top" />
        <CinematicLight intensity="soft" />
        <GoldenDust density={22} color="212, 175, 55" />

        <div className="relative z-10 mx-auto max-w-6xl px-5 pb-20 pt-14 sm:pb-28 sm:pt-24">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <p className="anim-subtle_fade inline-flex items-center gap-2 rounded-full border border-[#B99A61]/40 bg-black/20 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B99A61] backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Bodas · XV Años · Cumpleaños · Eventos Especiales
              </p>

              <h1 className="anim-editorial_reveal font-serif text-4xl font-semibold leading-[1.06] text-white sm:text-5xl lg:text-6xl">
                Tu celebración comienza con una invitación y termina con{' '}
                <span className="italic text-[#B99A61]">recuerdos inolvidables.</span>
              </h1>

              <p className="anim-subtle_fade max-w-xl text-base leading-relaxed text-[#EDE5D8]/95">
                Invitaciones digitales personalizadas, fotografías compartidas por tus invitados, juegos, música y experiencias que hacen de tu evento algo diferente.
              </p>

              <div className="anim-subtle_fade flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#paquetes"
                  className="inline-flex items-center gap-2 rounded-full bg-[#B99A61] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#193B32] shadow-lg transition duration-300 hover:-translate-y-0.5 hover:bg-[#FAF8F3]"
                >
                  Ver planes y precios
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  to="/experiencias"
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:bg-white/20"
                >
                  Ver ejemplos de eventos
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 xl:hidden">
                <AmbientAudioControl mood="commercial" dark />
                <EffectsToggleButton dark />
              </div>
            </div>

            {/* Capa 3: Composición Editorial con Parallax suave */}
            <div className="lg:col-span-5">
              <SoftParallax speed={0.05}>
                <MetallicShine className="group rounded-[2rem]">
                  <div className="rounded-[2rem] border border-[#B99A61]/40 bg-[#0F251F]/80 p-7 text-[#FAF8F3] shadow-2xl backdrop-blur-md sm:p-8">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#B99A61]">
                      SIN DESCARGAS. SIN COMPLICACIONES.
                    </p>
                    <h2 className="mt-3 font-serif text-2xl font-semibold leading-snug text-white sm:text-3xl">
                      Una celebración donde todos pueden participar.
                    </h2>
                    <p className="mt-3 text-xs leading-relaxed text-[#EDE5D8]/90">
                      Tus invitados podrán confirmar su asistencia, encontrar su mesa, compartir fotografías, participar en juegos y votar por sus canciones favoritas. Todo desde su celular.
                    </p>
                    <div className="mt-6 space-y-3 border-t border-white/15 pt-5 text-xs text-[#EDE5D8]">
                      <div className="flex items-center justify-between">
                        <span>Antes de la celebración</span>
                        <span className="font-serif text-sm italic text-[#B99A61]">
                          Invita y organiza
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Durante la celebración</span>
                        <span className="font-serif text-sm italic text-[#B99A61]">
                          Comparte y disfruta
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Después de la celebración</span>
                        <span className="font-serif text-sm italic text-[#B99A61]">
                          Revive tus recuerdos
                        </span>
                      </div>
                    </div>
                  </div>
                </MetallicShine>
              </SoftParallax>
            </div>
          </div>
        </div>
      </section>

      {/* Paquetes Comerciales (Precios desde Base de Datos) */}
      <section id="paquetes" className="mx-auto max-w-6xl px-5 py-20 space-y-14">
        <PlansShowcaseSection packages={packages} />

        {/* Crea tu propia experiencia (Servicios Independientes) */}
        <div id="servicios-personalizados" className="pt-4">
          <CustomExperienceBuilder />
        </div>
      </section>

      {/* Preguntas Frecuentes */}
      <section id="preguntas" className="mx-auto max-w-4xl px-5 py-20">
        <RevealOnScroll variant="fade-up">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#826735]">
              Resolvemos tus Dudas
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32] sm:text-4xl">
              Preguntas Frecuentes
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-[#585E58]">
              Todo lo que necesitas saber antes de contratar tu invitación y experiencia digital.
            </p>
          </div>
        </RevealOnScroll>

        <div className="mt-10 space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-[#EDE5D8] bg-white p-5 text-xs transition hover:border-[#B99A61]/60"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[#193B32]">
                <span className="text-sm leading-snug">{item.q}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-[#826735] transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 leading-relaxed text-[#585E58]">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Footer Editorial */}
      <footer className="border-t border-[#EDE5D8] bg-[#193B32] px-5 py-10 text-[#FAF8F3]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <AureviaLogo variant="light" size="sm" />
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-[#EDE5D8]">
            <Link to="/demo" className="hover:text-white">
              Ver Ejemplos
            </Link>
            <Link to="/privacidad" className="hover:text-white">
              Privacidad y Datos
            </Link>
            <Link to="/terminos" className="hover:text-white">
              Términos del Servicio
            </Link>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="hover:text-white">
              WhatsApp {AUREVIA_CONTACT.whatsappDisplay}
            </a>
            <a href={AUREVIA_CONTACT.mailtoUrl} className="hover:text-white">
              {AUREVIA_CONTACT.email}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
