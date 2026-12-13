import { memo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight, Camera, Heart, MessageSquareHeart, Sparkles } from 'lucide-react';
import { EditorialPicture } from './EditorialPicture';

gsap.registerPlugin(ScrollTrigger);

interface SocialExperienceProps {
  reducedMotion: boolean;
  socialDemoHref: string;
}

const CAMERA_FRAMES = [
  {
    id: 'signature',
    label: 'Signature Champagne',
    borderStyle: 'border-[#D7BD91]/85',
    stamp: 'Valeria & Alejandro · Edición Privada',
  },
  {
    id: 'editorial',
    label: 'Editorial Noir',
    borderStyle: 'border-[#FAF7F2]/80',
    stamp: 'Nuestra Historia en Vivo · Aurevia Social',
  },
  {
    id: 'botanical',
    label: 'Ivory Atelier',
    borderStyle: 'border-[#EDE2D2]/90',
    stamp: 'Recuerdo Compartido · Mesa de Honor',
  },
] as const;

const COLLABORATIVE_MEMORIES = [
  {
    id: 'm1',
    guest: 'Daniela R.',
    role: 'Historia destacada',
    src: '/images/editorial/wedding-moment-1.jpg',
    pos: '52% 26%',
    likes: 28,
    dedication: '«El pasillo lleno de pétalos fue inolvidable.»',
  },
  {
    id: 'm2',
    guest: 'Mateo & Sofía',
    role: 'Cámara con marco',
    src: '/images/editorial/birthday-moment-1.jpg',
    pos: '50% 38%',
    likes: 34,
    dedication: '«¡Por muchos años más celebrando juntos!»',
  },
  {
    id: 'm3',
    guest: 'Familia Restrepo',
    role: 'Galería privada',
    src: '/images/editorial/wedding-moment-2.jpg',
    pos: '50% 34%',
    likes: 41,
    dedication: '«Qué felicidad acompañarlos esta noche.»',
  },
  {
    id: 'm4',
    guest: 'Valentina G.',
    role: 'Brindis en pista',
    src: '/images/steps/step-4-disfruta.jpg',
    pos: '50% 35%',
    likes: 19,
    dedication: '«La energía de toda la fiesta en un solo álbum.»',
  },
] as const;

/**
 * ESCENA 05 — AUREVIA SOCIAL (`SocialExperience`)
 * Concepto: «CADA INVITADO. UNA NUEVA HISTORIA.»
 * El dispositivo móvil se transforma en la cámara integrada con marcos personalizados;
 * la captura emerge del teléfono para construir una galería colaborativa con historias,
 * reacciones y dedicatorias reales del módulo.
 */
export const SocialExperience = memo(function SocialExperience({
  reducedMotion,
  socialDemoHref,
}: SocialExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const emergingCardRef = useRef<HTMLDivElement>(null);

  const [activeFrameIdx, setActiveFrameIdx] = useState(0);
  const [captureCount, setCaptureCount] = useState(0);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({ m1: true });

  const currentFrame = CAMERA_FRAMES[activeFrameIdx];

  const handleCapture = () => {
    setCaptureCount((n) => n + 1);
    if (reducedMotion) return;

    if (flashRef.current) {
      gsap.fromTo(
        flashRef.current,
        { opacity: 0.9 },
        { opacity: 0, duration: 0.45, ease: 'power2.out' },
      );
    }

    if (emergingCardRef.current) {
      gsap.fromTo(
        emergingCardRef.current,
        { x: -70, y: 24, scale: 0.82, rotateZ: -5, opacity: 0.35 },
        { x: 0, y: 0, scale: 1, rotateZ: 0, opacity: 1, duration: 0.72, ease: 'power3.out' },
      );
    }
  };

  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current) return;
      const cards = sectionRef.current.querySelectorAll('[data-social-photo]');
      gsap.fromTo(
        cards,
        { y: 48, opacity: 0, scale: 0.94 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 72%',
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
      id="social"
      className="scroll-mt-16 relative overflow-hidden bg-gradient-to-b from-[#141210] via-[#080808] to-[#141210] px-5 py-24 text-[#FAF7F2] sm:px-9 sm:py-32"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* Encabezado editorial de Aurevia Social */}
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#D7BD91]">
              02 · Durante la Celebración · Aurevia Social
            </p>
            <h2 className="mt-3 font-serif text-4xl font-light uppercase leading-[0.95] tracking-[-0.02em] text-[#FAF7F2] sm:text-6xl">
              Cada invitado.{' '}
              <span className="font-normal italic normal-case text-[#D7BD91]">
                Una nueva historia.
              </span>
            </h2>
          </div>

          <div className="max-w-md space-y-3">
            <p className="text-sm leading-relaxed text-[#EDE2D2]/80">
              Desde el navegador del celular, tus invitados abren la cámara de Aurevia, eligen un
              marco diseñado para tu evento y comparten fotografías, historias y dedicatorias en una
              galería privada exclusiva.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <Link
                to="/social/valeria-alejandro"
                className="inline-flex items-center gap-1.5 border-b border-[#B99A65] pb-0.5 font-semibold uppercase tracking-[0.18em] text-[#D7BD91] transition hover:text-[#FAF7F2]"
              >
                <span>Explorar demo Aurevia Social</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>

              <Link
                to={socialDemoHref}
                className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] text-[#EDE2D2]/65 hover:text-[#FAF7F2]"
              >
                <span>Ver en mi categoría activa</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>

        {/* Escenario conectado: Cámara móvil a la izquierda -> Galería colaborativa emergente a la derecha */}
        <div className="mt-14 grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Visor de cámara integrada de Aurevia */}
          <div className="lg:col-span-5">
            <div className="mx-auto max-w-[336px] rounded-[2.5rem] border border-[#B99A65]/45 bg-[#141210] p-3.5 shadow-[0_38px_90px_-28px_rgba(0,0,0,0.92)]">
              {/* Historias superiores */}
              <div className="mb-3 flex items-center justify-between px-2 pt-1">
                <div className="flex items-center gap-2">
                  {['Valeria', 'Camila', 'Mateo'].map((st, idx) => (
                    <span
                      key={st}
                      className="inline-flex items-center gap-1 text-[9.5px] text-[#EDE2D2]/82"
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          idx === 0 ? 'bg-[#B99A65]' : 'bg-[#EDE2D2]/40'
                        }`}
                      />
                      {st}
                    </span>
                  ))}
                </div>
                <span className="text-[9px] uppercase tracking-[0.2em] text-[#B99A65]">
                  Privado
                </span>
              </div>

              {/* Lente con marco personalizado en tiempo real */}
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.8rem] bg-[#080808]">
                <EditorialPicture
                  src="/images/editorial/hero-celebration.jpg"
                  alt="Visor de cámara Aurevia Social"
                  style={{ objectPosition: '50% 35%' }}
                  className="h-full w-full object-cover"
                />

                {/* Marco personalizado superpuesto */}
                <div
                  className={`pointer-events-none absolute inset-3 flex flex-col justify-between border ${currentFrame.borderStyle} p-3.5 transition-all duration-300`}
                >
                  <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.2em] text-[#FAF7F2]">
                    <span className="bg-[#080808]/65 px-2 py-0.5 backdrop-blur-sm">
                      <Sparkles className="mr-1 inline h-2.5 w-2.5 text-[#D7BD91]" />
                      {currentFrame.label}
                    </span>
                    {captureCount > 0 && (
                      <span className="bg-[#B99A65] px-2 py-0.5 font-bold text-[#080808]">
                        +{captureCount} compartida
                      </span>
                    )}
                  </div>

                  <p className="text-center font-serif text-sm italic text-[#FAF7F2] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                    {currentFrame.stamp}
                  </p>
                </div>

                {/* Destello de obturador */}
                <div
                  ref={flashRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[#FFFDFA] opacity-0"
                />
              </div>

              {/* Selector de marcos y obturador interactivo */}
              <div className="mt-3.5 space-y-3 px-1">
                <div className="grid grid-cols-3 gap-1.5">
                  {CAMERA_FRAMES.map((frame, idx) => (
                    <button
                      key={frame.id}
                      type="button"
                      onClick={() => setActiveFrameIdx(idx)}
                      className={`truncate border py-1.5 px-2 text-[9.5px] font-medium uppercase tracking-[0.12em] transition ${
                        idx === activeFrameIdx
                          ? 'border-[#B99A65] bg-[#B99A65] text-[#080808]'
                          : 'border-[#EDE2D2]/18 text-[#EDE2D2]/75 hover:border-[#D7BD91]/55'
                      }`}
                    >
                      {frame.label.split(' ')[0]}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleCapture}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#D7BD91]/60 bg-[#211C18] text-xs font-semibold uppercase tracking-[0.18em] text-[#FAF7F2] transition hover:bg-[#B99A65] hover:text-[#080808]"
                >
                  <Camera className="h-3.5 w-3.5 text-[#D7BD91]" />
                  <span>Disparar y compartir recuerdo</span>
                </button>
              </div>
            </div>
          </div>

          {/* Mosaico colaborativo emergente (sin tarjetas genéricas, esquinas editoriales rectas) */}
          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {COLLABORATIVE_MEMORIES.map((mem, idx) => {
                const liked = Boolean(likedIds[mem.id]);
                const isFirst = idx === 0;
                return (
                  <figure
                    key={mem.id}
                    ref={isFirst ? emergingCardRef : undefined}
                    data-social-photo=""
                    className={`group relative overflow-hidden bg-[#141210] ${
                      idx % 2 === 1 ? 'sm:translate-y-6' : ''
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <EditorialPicture
                        src={mem.src}
                        alt={`Fotografía compartida por ${mem.guest}`}
                        style={{ objectPosition: mem.pos }}
                        className="h-full w-full rounded-none object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#080808]/90 via-[#080808]/15 to-transparent" />

                      <div className="absolute left-3 top-3 bg-[#080808]/70 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.2em] text-[#D7BD91] backdrop-blur-sm">
                        {mem.role}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setLikedIds((prev) => ({ ...prev, [mem.id]: !prev[mem.id] }))
                        }
                        aria-label={`Reaccionar a fotografía de ${mem.guest}`}
                        className="absolute right-3 top-3 inline-flex items-center gap-1 bg-[#080808]/70 px-2.5 py-1 text-[10px] text-[#FAF7F2] backdrop-blur-sm transition hover:text-[#D7BD91]"
                      >
                        <Heart
                          className={`h-3 w-3 ${
                            liked ? 'fill-[#B99A65] text-[#B99A65]' : 'text-[#FAF7F2]'
                          }`}
                        />
                        <span>{mem.likes + (liked ? 1 : 0)}</span>
                      </button>
                    </div>

                    <figcaption className="border-x border-b border-[#EDE2D2]/12 bg-[#141210] p-4">
                      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B99A65]">
                        <MessageSquareHeart className="h-3 w-3" />
                        <span>{mem.guest}</span>
                      </p>
                      <p className="mt-1 font-serif text-base italic text-[#FAF7F2]/92">
                        {mem.dedication}
                      </p>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
