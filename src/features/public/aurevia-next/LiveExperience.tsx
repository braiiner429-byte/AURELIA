import { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight, Heart, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { AureviaAmbient3D, AureviaScrollFade, AureviaTextReveal } from '@/animations';
import { EditorialPicture } from './EditorialPicture';
import { MOTION_EASING, useSceneViewportActive } from './motionDesignSystem';
import { getMediaById } from './media/celebrationMediaLibrary';

gsap.registerPlugin(ScrollTrigger);

interface LiveExperienceProps {
  reducedMotion: boolean;
  screenRoute: string;
}

interface LiveBallroomSlide {
  id: string;
  kind: 'photos' | 'dedications' | 'play-results';
  eyebrow: string;
  src: string;
  pos: string;
  alt: string;
  headline: string;
  subline: string;
}

const LIVE_BALLROOM_SLIDES: readonly LiveBallroomSlide[] = [
  {
    id: 'photos',
    kind: 'photos',
    eyebrow: 'Fotografía compartida · Moderada',
    src: getMediaById('shared-hero-celebration')?.src ?? '/images/editorial/hero-celebration.jpg',
    pos: getMediaById('shared-hero-celebration')?.objectPosition ?? '50% 35%',
    alt: 'Invitados celebrando proyectados en pantalla gigante del salón',
    headline: 'Brindando por el comienzo de toda una vida juntos.',
    subline: 'Camila & Andrés · Mesa 2',
  },
  {
    id: 'dedications',
    kind: 'dedications',
    eyebrow: 'Dedicatoria en vivo',
    src: getMediaById('wed-moment-2')?.src ?? '/images/editorial/wedding-moment-2.jpg',
    pos: getMediaById('wed-moment-2')?.objectPosition ?? '50% 34%',
    alt: 'Dedicatoria especial proyectada durante la recepción',
    headline: '«Que la alegría de esta noche los acompañe siempre.»',
    subline: 'Familia Restrepo · Con todo nuestro cariño',
  },
  {
    id: 'play-results',
    kind: 'play-results',
    eyebrow: 'Podio · Aurevia Play',
    src: getMediaById('xv-glam-gala')?.src ?? '/images/demo/xv-glam-gala.jpg',
    pos: getMediaById('xv-glam-gala')?.objectPosition ?? '50% 42%',
    alt: 'Resultados y podio de Aurevia Play proyectados en el salón',
    headline: '1° Camila R. · 2° Mateo G. · 3° Sofía V.',
    subline: 'Gran final celebrada en vivo con todo el salón',
  },
] as const;

/**
 * ESCENA — AUREVIA LIVE
 * Presenta Aurevia Live como un plus opcional que eleva la celebración:
 * un salón elegante con pantalla LED panorámica que alterna entre fotos compartidas,
 * dedicatorias en vivo y resultados de Aurevia Play mientras una captura viaja desde el celular.
 */
export const LiveExperience = memo(function LiveExperience({
  reducedMotion,
  screenRoute,
}: LiveExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const flyingCardRef = useRef<HTMLDivElement>(null);

  const [slideIdx, setSlideIdx] = useState(0);
  const inViewport = useSceneViewportActive(sectionRef, '120px 0px');
  const activeSlide = LIVE_BALLROOM_SLIDES[slideIdx];

  // Alternancia automática de las 3 experiencias en la pantalla LED (pausada fuera de pantalla)
  useEffect(() => {
    if (!inViewport || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setSlideIdx((prev) => (prev + 1) % LIVE_BALLROOM_SLIDES.length);
      }
    }, 4600);
    return () => window.clearInterval(timer);
  }, [inViewport, reducedMotion]);

  // Coreografía 3D de entrada: la fotografía sale del celular hacia la gran pantalla del salón
  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current || !screenRef.current || !phoneRef.current) return;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stageRef.current ?? sectionRef.current,
          start: 'top bottom',
          end: 'bottom top',
          toggleActions: 'restart reset restart reset',
          once: false,
          invalidateOnRefresh: true,
        },
      });

      tl.fromTo(
        screenRef.current,
        { opacity: 0, y: 28, rotateX: 6, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          rotateX: 0,
          scale: 1,
          duration: 0.9,
          ease: MOTION_EASING.editorialReveal,
          clearProps: 'transform',
        },
      ).fromTo(
        phoneRef.current,
        { opacity: 0, y: 36, x: -16 },
        {
          opacity: 1,
          y: 0,
          x: 0,
          duration: 0.75,
          ease: MOTION_EASING.editorialReveal,
        },
        '-=0.55',
      );

      if (flyingCardRef.current) {
        tl.fromTo(
          flyingCardRef.current,
          { opacity: 0, scale: 0.55, x: -90, y: 75 },
          {
            opacity: 0.95,
            scale: 1.05,
            x: 18,
            y: -14,
            duration: 0.85,
            ease: 'power2.out',
          },
          '-=0.35',
        ).to(
          flyingCardRef.current,
          { opacity: 0, scale: 1.18, x: 56, y: -32, duration: 0.55, ease: 'power2.in' },
          '+=0.15',
        );
      }
    },
    { scope: sectionRef, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  // Pulso visual suave cada vez que cambia la experiencia proyectada en la pantalla
  useEffect(() => {
    if (reducedMotion || !inViewport || !flyingCardRef.current) return;
    const card = flyingCardRef.current;
    gsap.killTweensOf(card);
    gsap.fromTo(
      card,
      { opacity: 0, scale: 0.55, x: -75, y: 65 },
      {
        opacity: 0.92,
        scale: 1,
        x: 12,
        y: -10,
        duration: 0.75,
        ease: 'power3.out',
        onComplete: () => {
          gsap.to(card, {
            opacity: 0,
            scale: 1.16,
            x: 48,
            y: -28,
            duration: 0.5,
            ease: 'power2.in',
          });
        },
      },
    );
  }, [slideIdx, inViewport, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="live"
      aria-labelledby="aurevia-live-heading"
      className="scroll-mt-16 relative overflow-x-clip bg-gradient-to-b from-[#080808] via-[#13100D] to-[#080808] px-4 py-16 text-[#FAF7F2] sm:px-8 sm:py-24 lg:px-10"
    >
      {/* Iluminación ambiental cálida de salón */}
      <AureviaAmbient3D section="live" reducedMotion={reducedMotion} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 72% 48% at 50% 42%, rgba(185,154,101,0.16) 0%, rgba(135,102,55,0.05) 45%, rgba(8,8,8,0) 74%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1260px]">
        {/* Contenido editorial protagonista */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#D7BD91] sm:text-[11px]">
            <Sparkles className="h-3.5 w-3.5 text-[#B99A65]" aria-hidden="true" />
            <span>UNA EXPERIENCIA ADICIONAL · AUREVIA LIVE</span>
          </p>

          <AureviaTextReveal
            as="h2"
            id="aurevia-live-heading"
            reducedMotion={reducedMotion}
            className="mt-3 font-serif text-[clamp(2.15rem,5.4vw,4.35rem)] font-light leading-[1.02] tracking-[-0.025em] text-[#FAF7F2]"
          >
            De tu celular{' '}
            <span className="italic text-[#DFC69C]">a la gran pantalla.</span>
          </AureviaTextReveal>

          <AureviaTextReveal
            as="p"
            variant="subtitle"
            delay={0.1}
            reducedMotion={reducedMotion}
            className="mt-3 font-serif text-lg italic text-[#EDE2D2]/90 sm:text-2xl"
          >
            Momentos que todos pueden vivir juntos.
          </AureviaTextReveal>

          <AureviaScrollFade
            reducedMotion={reducedMotion}
            className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#EDE2D2]/78 sm:text-base"
          >
            Sorprende a tus invitados proyectando sus fotografías, dedicatorias y resultados de los
            juegos en la pantalla del salón, mientras sucede la celebración.
          </AureviaScrollFade>
        </div>

        {/* Escena cinematográfica del salón: Pantalla LED 16:9 + Celular emisor en primer plano */}
        <div
          ref={stageRef}
          className="relative mx-auto mt-10 max-w-[1080px] pb-8 sm:mt-14 sm:pb-12"
          style={{ perspective: '1400px' }}
        >
          {/* Resplandor de proyección sobre el escenario del salón */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2 left-1/2 h-24 w-[82%] -translate-x-1/2 rounded-full bg-[#B99A65]/18 blur-3xl"
          />

          {/* Gran pantalla LED integrada en el salón */}
          <div
            ref={screenRef}
            className="relative mx-auto aspect-video w-full overflow-hidden rounded-[22px] border border-[#B99A65]/50 bg-[#141210] shadow-[0_36px_95px_-20px_rgba(0,0,0,0.85),0_0_60px_rgba(185,154,101,0.14)] sm:rounded-[28px]"
          >
            {LIVE_BALLROOM_SLIDES.map((slide, idx) => (
              <EditorialPicture
                key={slide.id}
                src={slide.src}
                alt={slide.alt}
                loading={idx === 0 ? 'eager' : 'lazy'}
                pictureClassName={`absolute inset-0 h-full w-full transition-all duration-1000 ${
                  idx === slideIdx ? 'scale-100 opacity-100' : 'scale-[1.03] opacity-0'
                }`}
                style={{ objectPosition: slide.pos }}
                className="h-full w-full object-cover"
              />
            ))}

            {/* Viñeta atmosférica del salón */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080808]/90 via-[#080808]/25 to-[#080808]/35"
            />

            {/* Contenido proyectado en tiempo real dentro de la pantalla LED */}
            <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-8 lg:p-10">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D7BD91]/45 bg-[#080808]/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#DFC69C] backdrop-blur-md">
                  {activeSlide.kind === 'play-results' ? (
                    <Trophy className="h-3 w-3" aria-hidden="true" />
                  ) : activeSlide.kind === 'dedications' ? (
                    <Heart className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{activeSlide.eyebrow}</span>
                </span>
              </div>

              <div className="max-w-3xl pl-0 sm:pl-48 md:pl-52 lg:pl-60">
                <p className="font-serif text-lg font-light leading-snug text-[#FAF7F2] drop-shadow sm:text-2xl lg:text-4xl">
                  {activeSlide.headline}
                </p>
                <p className="mt-1 text-xs font-medium text-[#DFC69C]/90 sm:text-sm">
                  {activeSlide.subline}
                </p>
              </div>
            </div>
          </div>

          {/* Celular en primer plano + estela visual de envío hacia la gran pantalla */}
          <div
            ref={phoneRef}
            aria-hidden="true"
            className="pointer-events-none relative z-20 mx-auto mt-4 w-[156px] sm:absolute sm:bottom-2 sm:left-6 sm:mx-0 sm:mt-0 sm:w-[178px] lg:left-10 lg:w-[202px]"
            style={{
              transform: reducedMotion ? undefined : 'rotateY(14deg) rotateX(4deg)',
            }}
          >
            <div className="overflow-hidden rounded-[26px] border-2 border-[#D7BD91]/70 bg-[#141210] p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
              <div className="relative aspect-[9/14] overflow-hidden rounded-[20px] bg-[#211C18]">
                <EditorialPicture
                  src={activeSlide.src}
                  alt=""
                  loading="lazy"
                  style={{ objectPosition: activeSlide.pos }}
                  className="h-full w-full object-cover transition-opacity duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
                <div className="absolute inset-x-2 top-2 flex justify-center">
                  <span className="h-1 w-9 rounded-full bg-white/55" />
                </div>
                <div className="absolute inset-x-1.5 bottom-2.5 flex justify-center">
                  <span className="inline-block whitespace-nowrap rounded-full bg-[#B99A65] px-2.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#080808]">
                    Enviado al salón
                  </span>
                </div>
              </div>
            </div>

            {/* Tarjeta luminosa que simboliza el salto del celular a la pantalla gigante */}
            {!reducedMotion && (
              <div
                ref={flyingCardRef}
                className="pointer-events-none absolute -right-12 -top-6 hidden h-20 w-28 overflow-hidden rounded-xl border border-[#DFC69C]/80 shadow-[0_0_32px_rgba(215,189,145,0.45)] sm:block"
              >
                <EditorialPicture
                  src={activeSlide.src}
                  alt=""
                  loading="lazy"
                  style={{ objectPosition: activeSlide.pos }}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Indicador discreto de las 3 escenas alternantes */}
          <div className="mt-5 flex items-center justify-center gap-2 sm:mt-6" aria-label="Experiencias en pantalla">
            {LIVE_BALLROOM_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setSlideIdx(idx)}
                aria-label={`Ver ${slide.eyebrow}`}
                className={`h-2 rounded-full transition-all ${
                  idx === slideIdx ? 'w-7 bg-[#D7BD91]' : 'w-2 bg-[#EDE2D2]/30 hover:bg-[#EDE2D2]/55'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Botón principal único */}
        <div className="mt-2 flex justify-center">
          <Link
            to={screenRoute}
            className="group inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-full border border-[#B99A65] bg-[#B99A65] px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] text-[#080808] shadow-[0_14px_36px_rgba(185,154,101,0.28)] transition duration-300 hover:border-[#DFC69C] hover:bg-[#DFC69C] active:scale-[0.98]"
          >
            <span>Vive Aurevia Live</span>
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </section>
  );
});
