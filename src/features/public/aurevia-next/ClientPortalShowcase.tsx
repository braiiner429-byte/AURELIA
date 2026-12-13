import { memo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowUpRight,
  Bell,
  Camera,
  CheckCircle2,
  Lock,
  MonitorPlay,
  Smartphone,
  Trophy,
  Users,
} from 'lucide-react';
import { MOTION_PERSPECTIVE } from './motionDesignSystem';

gsap.registerPlugin(ScrollTrigger);

interface ClientPortalShowcaseProps {
  reducedMotion: boolean;
  honoreeName: string;
}

const PORTAL_VIEWS = [
  {
    id: 'resumen',
    label: 'Confirmaciones & Invitados',
    metricA: { val: '84', lbl: 'Asistentes confirmados' },
    metricB: { val: '12', lbl: 'Pendientes por responder' },
    detail:
      'Consulta el estado actualizado de confirmaciones, acompañantes, mensajes y cupos de tu celebración.',
  },
  {
    id: 'servicios',
    label: 'Servicios Contratados',
    metricA: { val: '4', lbl: 'Experiencias habilitadas' },
    metricB: { val: '56', lbl: 'Recuerdos compartidos' },
    detail:
      'Accede en un toque a tu Invitación publicada, galería de Aurevia Social, configuración autorizada de Play y pantalla Live.',
  },
] as const;

/**
 * ESCENA 09 — MI CELEBRACIÓN (`ClientPortalShowcase`)
 * Presentación cinematográfica en perspectiva 3D del portal privado existente del anfitrión.
 * Distingue con total transparencia las funciones verificadas actuales frente a la futura
 * Aurevia App instalable y notificaciones push (en desarrollo).
 */
export const ClientPortalShowcase = memo(function ClientPortalShowcase({
  reducedMotion,
  honoreeName,
}: ClientPortalShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [viewIdx, setViewIdx] = useState(0);

  const activeView = PORTAL_VIEWS[viewIdx];

  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current || !stageRef.current) return;
      gsap.fromTo(
        stageRef.current,
        { y: 44, rotateX: 10, opacity: 0.5 },
        {
          y: 0,
          rotateX: 0,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 76%',
            end: 'center center',
            scrub: 0.9,
          },
        },
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  return (
    <section
      ref={sectionRef}
      id="mi-celebracion"
      className="scroll-mt-16 relative overflow-hidden bg-[#211C18] px-5 py-24 text-[#FAF7F2] sm:px-9 sm:py-32"
    >
      <div className="mx-auto max-w-[1400px]">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Columna de narrativa y transparencia funcional */}
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#D7BD91]">
              <Lock className="h-3.5 w-3.5 text-[#B99A65]" />
              <span>Espacio Privado del Anfitrión · Mi Celebración</span>
            </p>

            <h2 className="mt-3 font-serif text-4xl font-light leading-[0.98] tracking-[-0.02em] text-[#FAF7F2] sm:text-6xl">
              El control sereno de tu celebración,{' '}
              <span className="italic text-[#D7BD91]">en tus manos.</span>
            </h2>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#EDE2D2]/82 sm:text-base">
              Cada plan incluye acceso a <strong className="text-[#FAF7F2]">Mi celebración</strong>:
              tu portal privado para seguir confirmaciones, consultar la lista de invitados, revisar
              estadísticas y abrir los servicios contratados sin depender de hojas de cálculo.
            </p>

            <div className="mt-7 flex flex-wrap gap-2">
              {PORTAL_VIEWS.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewIdx(idx)}
                  className={`border px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] transition ${
                    idx === viewIdx
                      ? 'border-[#B99A65] bg-[#B99A65] text-[#080808]'
                      : 'border-[#EDE2D2]/20 bg-[#141210] text-[#EDE2D2]/80 hover:border-[#D7BD91]/60'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <p className="mt-4 max-w-lg text-xs leading-relaxed text-[#EDE2D2]/72 sm:text-sm">
              {activeView.detail}
            </p>

            {/* Aviso honesto de evolución futura (Aurevia App & Push) */}
            <div className="mt-8 border-l-2 border-[#B99A65]/65 bg-[#141210]/80 p-4">
              <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D7BD91]">
                <Smartphone className="h-3.5 w-3.5" />
                <Bell className="h-3.5 w-3.5" />
                <span>Próximas funcionalidades en desarrollo</span>
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#EDE2D2]/75">
                La futura <strong className="text-[#FAF7F2]">Aurevia App instalable</strong> y las{' '}
                <strong className="text-[#FAF7F2]">notificaciones push</strong> para anfitriones se
                encuentran en hoja de ruta y no forman parte todavía del alcance comercial actual.
              </p>
            </div>

            <div className="mt-7">
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1.5 border-b border-[#D7BD91] pb-0.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#D7BD91] transition hover:text-[#FAF7F2]"
              >
                <span>Ingresar a Mi Celebración / Studio</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Dispositivo en perspectiva 3D mostrando la estética clara real de Mi Celebración */}
          <div
            style={{ perspective: `${MOTION_PERSPECTIVE.portalStagePx}px` }}
            className="lg:col-span-6"
          >
            <div
              ref={stageRef}
              style={{
                transform: reducedMotion ? undefined : 'rotateY(-8deg) rotateX(4deg)',
              }}
              className="mx-auto max-w-[460px] rounded-[2.2rem] border border-[#B99A65]/50 bg-[#141210] p-3.5 shadow-[0_40px_95px_-28px_rgba(0,0,0,0.9)] transition-transform duration-500"
            >
              <div className="overflow-hidden rounded-[1.7rem] bg-[#FAF7F2] p-5 text-[#342D27] sm:p-6">
                <div className="flex items-center justify-between border-b border-[#EDE2D2] pb-3.5">
                  <div>
                    <span className="text-[9.5px] font-semibold uppercase tracking-[0.22em] text-[#876637]">
                      Mi Celebración · Portal Privado
                    </span>
                    <h3 className="font-serif text-2xl font-medium text-[#342D27]">
                      {honoreeName}
                    </h3>
                  </div>
                  <span className="border border-[#B99A65]/45 bg-[#EDE2D2] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#342D27]">
                    Activo
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="border border-[#EDE2D2] bg-[#FFFDFA] p-3.5">
                    <span className="font-serif text-3xl font-semibold text-[#342D27]">
                      {activeView.metricA.val}
                    </span>
                    <p className="mt-1 text-[11px] text-[#342D27]/72">{activeView.metricA.lbl}</p>
                  </div>
                  <div className="border border-[#EDE2D2] bg-[#FFFDFA] p-3.5">
                    <span className="font-serif text-3xl font-semibold text-[#342D27]">
                      {activeView.metricB.val}
                    </span>
                    <p className="mt-1 text-[11px] text-[#342D27]/72">{activeView.metricB.lbl}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {[
                    { icon: CheckCircle2, name: 'Invitación & Confirmaciones RSVP', status: 'Publicado' },
                    { icon: Camera, name: 'Aurevia Social & Galería Privada', status: 'Moderación activa' },
                    { icon: Trophy, name: 'Aurevia Play · Dinámicas', status: 'Configurado' },
                    { icon: MonitorPlay, name: 'Aurevia Live · Proyección 16:9', status: 'Listo para salón' },
                  ].map((mod) => {
                    const Icon = mod.icon;
                    return (
                      <div
                        key={mod.name}
                        className="flex items-center justify-between border border-[#EDE2D2] bg-[#FFFDFA] px-3.5 py-2.5 text-xs"
                      >
                        <span className="inline-flex items-center gap-2 font-medium text-[#342D27]">
                          <Icon className="h-3.5 w-3.5 text-[#876637]" />
                          <span>{mod.name}</span>
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#876637]">
                          {mod.status}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#EDE2D2] pt-3 text-[11px] text-[#342D27]/70">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#876637]" /> Vista demostrativa de producto
                  </span>
                  <span className="font-semibold text-[#876637]">Acceso seguro</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
