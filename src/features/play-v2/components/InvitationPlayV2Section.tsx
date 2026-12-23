import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { appendReturnTo, buildCleanDemoHref, sanitizeReturnTo } from '@/lib/demoReturnNavigation';
import {
  ArrowRight,
  Brain,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Mail,
  QrCode,
  Scale,
  Sparkles,
} from 'lucide-react';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig } from '@/types/template.types';
import type { InvitationPlayStatus } from '@/features/play-individual/playIndividualApi';
import { resolvePlayV2Theme } from '../themeAdapter';
import {
  createDefaultPlayV2Config,
  PLAY_V2_GAME_META,
  PLAY_V2_OFFICIAL_ORDER,
} from '../types';
import { SignatureAmbientField, SignatureMonogramCrest } from './SignaturePrimitives';

gsap.registerPlugin(ScrollTrigger);

interface PlayChapterTeaser {
  key: string;
  number: string;
  title: string;
  clue: string;
  icon: typeof Brain;
  enabled: boolean;
}

function formatOpeningSchedule(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date);
}

export function InvitationPlayV2Section({
  slug,
  config,
  guestContext,
  guestToken,
  status,
  heroImageUrl,
  previewEnabled = false,
  isDemoMode = false,
}: {
  slug?: string;
  config: InvitationConfig;
  guestContext?: GuestInvitationContext | null;
  guestToken?: string | null;
  status?: InvitationPlayStatus | null;
  heroImageUrl?: string;
  onStartPlay?: () => Promise<string>;
  previewEnabled?: boolean;
  isDemoMode?: boolean;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const publicStatus =
    status ??
    (previewEnabled
      ? { enabled: true as const, state: 'scheduled' as const, startsAt: '', closesAt: null }
      : null);

  const playConfig = useMemo(
    () =>
      config.playV2 ??
      createDefaultPlayV2Config(config.honorees || 'Anfitriones', config.title || 'Celebración', {
        enabled: true,
      }),
    [config.honorees, config.playV2, config.title],
  );

  // Capítulos obtenidos de la configuración real del evento (sin revelar preguntas, opciones ni respuestas)
  const chapters = useMemo<PlayChapterTeaser[]>(() => {
    const clueByKey: Record<string, string> = {
      trivia: 'Una historia compartida puesta a prueba entre quienes mejor nos conocen.',
      dilemma: 'Dos caminos posibles y una elección que solo se revelará en la noche.',
      four_moments: 'Cuatro instantes clave por capturar junto a tu mesa antes de medianoche.',
      secret_message: 'Una dedicatoria oculta que irá cobrando forma palabra por palabra.',
    };
    const iconByKey: Record<string, typeof Brain> = {
      trivia: Brain,
      dilemma: Scale,
      four_moments: Camera,
      secret_message: Mail,
    };
    const activeByKey: Record<string, boolean> = {
      trivia: (playConfig.trivia?.questions?.length ?? 0) > 0,
      dilemma: (playConfig.dilemma?.items?.length ?? 0) > 0,
      four_moments: (playConfig.fourMoments?.missions?.length ?? 0) > 0,
      secret_message: Boolean(playConfig.secretMessage),
    };

    return PLAY_V2_OFFICIAL_ORDER.map((key, index) => ({
      key,
      number: String(index + 1).padStart(2, '0'),
      title: PLAY_V2_GAME_META[key].title,
      clue: clueByKey[key],
      icon: iconByKey[key],
      enabled: activeByKey[key],
    })).filter((c) => c.enabled);
  }, [playConfig]);

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced || !stageRef.current) return;

      gsap.fromTo(
        stageRef.current,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.78,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            once: true,
          },
        },
      );
    },
    { scope: sectionRef },
  );

  // En invitaciones publicadas manda el estado del evento; si Play está deshabilitado no se muestra.
  if (!publicStatus?.enabled) return null;

  const theme = resolvePlayV2Theme(config, playConfig);
  const isUpcoming = publicStatus.state === 'scheduled';
  const isFinished = publicStatus.state === 'finished';
  const openingLabel = formatOpeningSchedule(publicStatus.startsAt);
  const [searchParams] = useSearchParams();
  const safeIdx = ((activeIdx % chapters.length) + chapters.length) % chapters.length;
  const rawDemoHref = isDemoMode && slug
    ? buildCleanDemoHref(slug, undefined, 'play')
    : slug
      ? `/play/${encodeURIComponent(slug)}${guestToken && guestContext ? `?t=${encodeURIComponent(guestToken)}` : ''}`
      : '/boda/play';
  const currentReturnTo = sanitizeReturnTo(searchParams.get('returnTo')) ?? '/#play';
  const demoHref = appendReturnTo(rawDemoHref, currentReturnTo);

  const stepChapter = (delta: number) => {
    setActiveIdx((prev) => (prev + delta + chapters.length) % chapters.length);
  };

  return (
    <section
      ref={sectionRef}
      id="aurevia-play-invitation-section"
      aria-labelledby="invitation-play-title"
      className="mx-4 my-12 scroll-mt-24"
    >
      <div
        className="relative isolate overflow-hidden rounded-[32px] px-5 py-10 text-center sm:px-10 sm:py-14"
        style={{
          backgroundColor: theme.stageBg,
          color: theme.stageText,
          border: `1px solid ${theme.stageBorder}`,
          boxShadow: theme.cardShadow,
          fontFamily: theme.fontBody,
        }}
      >
        {heroImageUrl && (
          <img
            src={heroImageUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-30"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: heroImageUrl
              ? `linear-gradient(180deg, ${theme.stageBg}df 0%, ${theme.stageSecondaryBg}d4 55%, ${theme.stageBg}f5 100%)`
              : `radial-gradient(ellipse at top, ${theme.stageSpotlight}, transparent 65%), linear-gradient(150deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
          }}
        />
        <SignatureAmbientField accentColor={theme.accentColor} />

        <div className="relative z-10 mx-auto max-w-3xl">
          <div
            className="mx-auto mb-5 flex w-fit items-center gap-2 rounded-full px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.26em]"
            style={{
              border: `1px solid ${theme.stageBorder}`,
              backgroundColor: 'rgba(0,0,0,0.2)',
              color: theme.accentColor,
            }}
          >
            <Sparkles size={13} aria-hidden="true" /> Aurevia Play
          </div>

          <SignatureMonogramCrest monogram={theme.monogram} theme={theme} size="sm" onStage />

          <p
            className="mt-4 text-[11px] uppercase tracking-[0.22em]"
            style={{ color: theme.stageMutedText }}
          >
            {theme.occasionTag}
          </p>
          <h2
            id="invitation-play-title"
            className="mx-auto mt-2 max-w-2xl text-3xl leading-[1.1] sm:text-[2.65rem]"
            style={{ fontFamily: theme.fontEditorial, color: theme.stageText }}
          >
            No solo queremos que estés. Queremos que participes.
          </h2>
          <p
            className="mx-auto mt-3 max-w-xl text-sm leading-relaxed sm:text-base"
            style={{ color: theme.stageMutedText }}
          >
            Cuatro capítulos interactivos reservados para vivir juntos durante la celebración.
          </p>

          {/* Carrusel 3D en perspectiva de los capítulos (sin revelar preguntas, respuestas ni premios) */}
          <div
            ref={stageRef}
            className="mt-8"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const dx = endX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(dx) > 36) stepChapter(dx < 0 ? 1 : -1);
            }}
          >
            <div className="relative mx-auto flex h-[220px] max-w-[660px] items-center justify-center sm:h-[240px]">
              {chapters.map((chapter, idx) => {
                const Icon = chapter.icon;
                let offset = idx - safeIdx;
                if (offset > chapters.length / 2) offset -= chapters.length;
                if (offset < -chapters.length / 2) offset += chapters.length;
                const absOffset = Math.abs(offset);
                const isCenter = offset === 0;
                const translateX = offset * 170;
                const rotateY = offset * -22;
                const scale = isCenter ? 1 : absOffset === 1 ? 0.84 : 0.72;
                const opacity = isCenter ? 1 : absOffset === 1 ? 0.58 : 0;

                return (
                  <button
                    key={chapter.key}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-pressed={isCenter}
                    className="absolute w-[250px] rounded-[24px] p-5 text-left backdrop-blur-md transition-all duration-500 ease-out motion-reduce:transition-none sm:w-[290px] sm:p-6"
                    style={{
                      background: theme.stageSurface,
                      border: `1px solid ${isCenter ? theme.accentColor : theme.stageBorder}`,
                      boxShadow: isCenter ? theme.cardShadow : 'none',
                      transform: `perspective(1000px) translateX(${translateX}px) rotateY(${rotateY}deg) scale(${scale})`,
                      opacity,
                      zIndex: isCenter ? 20 : 10 - absOffset,
                      pointerEvents: absOffset <= 1 ? 'auto' : 'none',
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className="text-[10.5px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: theme.accentColor }}
                      >
                        Capítulo {chapter.number}
                      </span>
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-full"
                        style={{
                          background: `${theme.accentColor}1f`,
                          border: `1px solid ${theme.accentColor}44`,
                          color: theme.accentColor,
                        }}
                      >
                        <Icon size={17} aria-hidden="true" />
                      </span>
                    </div>

                    <h3
                      className="mt-3 text-xl font-semibold leading-snug sm:text-2xl"
                      style={{ fontFamily: theme.fontEditorial, color: theme.stageText }}
                    >
                      {chapter.title}
                    </h3>

                    <p
                      className="mt-2 text-xs leading-relaxed sm:text-sm"
                      style={{ color: theme.stageMutedText }}
                    >
                      {chapter.clue}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Controles compactos de navegación del carrusel */}
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => stepChapter(-1)}
                aria-label="Capítulo anterior"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border transition hover:scale-105"
                style={{
                  borderColor: theme.stageBorder,
                  background: theme.stageSurface,
                  color: theme.stageText,
                }}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-2" role="tablist" aria-label="Capítulos de Aurevia Play">
                {chapters.map((chapter, idx) => {
                  const active = idx === safeIdx;
                  return (
                    <button
                      key={chapter.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Capítulo ${chapter.number}: ${chapter.title}`}
                      onClick={() => setActiveIdx(idx)}
                      className="h-2.5 rounded-full transition-all duration-300"
                      style={{
                        width: active ? '24px' : '10px',
                        background: active ? theme.accentColor : theme.stageBorder,
                      }}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => stepChapter(1)}
                aria-label="Siguiente capítulo"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border transition hover:scale-105"
                style={{
                  borderColor: theme.stageBorder,
                  background: theme.stageSurface,
                  color: theme.stageText,
                }}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Mensaje de expectativa (en eventos reales no muestra botón operativo de juego) */}
          <div
            role="status"
            className="mx-auto mt-7 max-w-lg rounded-2xl px-6 py-5 backdrop-blur-sm"
            style={{ border: `1px solid ${theme.stageBorder}`, background: theme.stageSurface }}
          >
            {isFinished ? (
              <>
                <div
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em]"
                  style={{ color: theme.accentColor }}
                >
                  <CheckCircle2 size={14} aria-hidden="true" /> Celebración finalizada
                </div>
                <p
                  className="mt-2 text-lg font-semibold"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  Gracias por ser parte de esta celebración
                </p>
                <p className="mt-1 text-xs sm:text-sm" style={{ color: theme.stageMutedText }}>
                  La experiencia Aurevia Play ha concluido.
                </p>
              </>
            ) : (
              <>
                <div
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em]"
                  style={{ color: theme.accentColor }}
                >
                  {isUpcoming ? <Clock3 size={14} aria-hidden="true" /> : <QrCode size={14} aria-hidden="true" />}
                  <span>
                    {isUpcoming && openingLabel
                      ? `Disponible el ${openingLabel}`
                      : 'Disponible el día del evento'}
                  </span>
                </div>
                <p
                  className="mt-2 text-base leading-snug sm:text-lg"
                  style={{ fontFamily: theme.fontEditorial, color: theme.stageText }}
                >
                  La experiencia completa se descubrirá durante la celebración.
                </p>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: theme.stageMutedText }}>
                  Escanea el código QR en el salón para entrar, participar y aparecer en el ranking en vivo.
                </p>
              </>
            )}
          </div>

          {/* Opción comercial independiente exclusiva para invitaciones DEMO */}
          {isDemoMode && (
            <div className="mt-5">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: theme.stageMutedText }}>
                Modo demostración comercial
              </p>
              <Link
                to={demoHref}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 text-xs font-semibold uppercase tracking-[0.16em] transition hover:-translate-y-0.5 hover:brightness-110"
                style={{
                  background: theme.accentColor,
                  color: theme.accentButtonTextColor,
                  border: `1px solid ${theme.accentColor}`,
                }}
              >
                <span>Probar Aurevia Play completo</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
