/**
 * InvitationPlayV2Section — Sección editorial de Aurevia Play integrada en la invitación digital (Sección 18).
 * - Hereda automáticamente la identidad visual de la invitación.
 * - Muestra tres estados reales según el momento: Antes del evento, Durante el evento y Después del evento.
 * - Conserva la sesión acreditada del invitado cuando accede desde una invitación autorizada.
 */
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Crown, Sparkles } from 'lucide-react';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig } from '@/types/template.types';
import { resolvePlayV2Theme } from '../themeAdapter';
import {
  createDefaultPlayV2Config,
  PLAY_V2_GAME_META,
  PLAY_V2_OFFICIAL_ORDER,
} from '../types';
import { usePlayV2LocalSession } from '../usePlayV2LocalSession';
import {
  SignatureAmbientField,
  SignatureEditorialDivider,
  SignatureMonogramCrest,
  SignaturePodiumMedallion,
} from './SignaturePrimitives';

export function InvitationPlayV2Section({
  slug,
  config,
  guestContext,
  isDraftPreview = false,
}: {
  slug?: string;
  config: InvitationConfig;
  guestContext?: GuestInvitationContext | null;
  isDraftPreview?: boolean;
}) {
  // Regla estricta Sección 5 y 10: cuando Aurevia Play está deshabilitado, no montar temporizadores ni DOM
  if (!config.playV2?.enabled || config.playV2.standaloneMode) {
    return null;
  }

  return (
    <InvitationPlayV2SectionActive
      slug={slug}
      config={config}
      guestContext={guestContext}
      isDraftPreview={isDraftPreview}
    />
  );
}

function InvitationPlayV2SectionActive({
  slug,
  config,
  guestContext,
  isDraftPreview = false,
}: {
  slug?: string;
  config: InvitationConfig;
  guestContext?: GuestInvitationContext | null;
  isDraftPreview?: boolean;
}) {
  const playConfig = useMemo(
    () =>
      config.playV2 ??
      createDefaultPlayV2Config(
        config.honorees || 'Anfitriones',
        config.title || 'Celebración',
        { enabled: true },
      ),
    [config.honorees, config.playV2, config.title],
  );

  const theme = useMemo(
    () => resolvePlayV2Theme(config, playConfig),
    [config, playConfig],
  );

  const safeSlug = (slug || '').trim() || 'evento';
  const session = usePlayV2LocalSession({
    slug: safeSlug,
    eventTitle: config.title || 'Nuestra Celebración',
    honorees: config.honorees || 'Anfitriones',
    eventDateLabel: config.eventDate
      ? new Date(config.eventDate).toLocaleDateString('es-CO', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : 'Celebración Especial',
    config: playConfig,
    pausedPolling: isDraftPreview,
  });

  const guestName = guestContext?.members?.[0]?.full_name?.trim() || '';
  const tableNum = guestContext?.members?.[0]?.table_number;
  const queryParts: string[] = [];
  if (guestName) queryParts.push(`guest=${encodeURIComponent(guestName)}`);
  if (tableNum) queryParts.push(`table=${encodeURIComponent(`Mesa ${tableNum}`)}`);
  const targetPlayHref = `/play/${safeSlug}${queryParts.length > 0 ? `?${queryParts.join('&')}` : ''}`;

  const { state, leaderboard, podiumEvaluation } = session;
  const isFinished = state.podiumRevealed || state.status === 'closed';
  const isLive = !isFinished && (state.status === 'running' || state.status === 'paused');

  const activeGameTitle =
    state.activeSpotlightGame && PLAY_V2_GAME_META[state.activeSpotlightGame]
      ? PLAY_V2_GAME_META[state.activeSpotlightGame].title
      : PLAY_V2_GAME_META.trivia.title;

  return (
    <section id="aurevia-play-invitation-section" className="mx-4 my-8">
      <div
        className="relative overflow-hidden rounded-[30px] px-6 py-9 text-center sm:px-8 sm:py-11"
        style={{
          background: `linear-gradient(155deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
          color: theme.stageText,
          border: `1.5px solid ${theme.accentColor}`,
          boxShadow: theme.cardShadow,
        }}
      >
        <SignatureAmbientField accentColor={theme.accentColor} />

        <div className="relative z-10 mx-auto max-w-md">
          <SignatureMonogramCrest
            monogram={theme.monogram}
            theme={theme}
            size="sm"
            onStage={true}
          />

          <div className="mt-4 flex justify-center">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.26em]"
              style={{
                backgroundColor: `${theme.accentColor}22`,
                color: theme.accentColor,
                border: `1px solid ${theme.accentColor}55`,
              }}
            >
              {isFinished ? (
                <>
                  <Crown className="h-3 w-3" />
                  Aurevia Play · Resultados Oficiales
                </>
              ) : isLive ? (
                <>
                  <Sparkles className="h-3 w-3" />
                  Aurevia Play · En Vivo Ahora ({leaderboard.length})
                </>
              ) : (
                <>
                  <Clock className="h-3 w-3" />
                  Aurevia Play
                </>
              )}
            </span>
          </div>

          <h2
            className="mt-4 text-3xl font-semibold leading-[1.14] sm:text-4xl"
            style={{ fontFamily: theme.fontEditorial }}
          >
            Cuatro desafíos. Una celebración. Un campeón.
          </h2>

          <SignatureEditorialDivider accentColor={theme.accentColor} className="my-5" />

          {/* ESTADO 1: ANTES DEL EVENTO (Sección 10) */}
          {!isLive && !isFinished && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed opacity-90">
                Prepárate para una experiencia especial durante nuestra celebración.
              </p>

              <div className="grid grid-cols-2 gap-2 text-left">
                {PLAY_V2_OFFICIAL_ORDER.map((gk) => (
                  <div
                    key={gk}
                    className="rounded-2xl px-3.5 py-2.5"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.05)',
                      border: `1px solid ${theme.stageBorder}`,
                    }}
                  >
                    <p
                      className="text-[9px] font-bold uppercase tracking-[0.2em]"
                      style={{ color: theme.accentColor }}
                    >
                      Acto {PLAY_V2_GAME_META[gk].roman}
                    </p>
                    <p
                      className="mt-0.5 text-sm font-semibold"
                      style={{ fontFamily: theme.fontEditorial }}
                    >
                      {PLAY_V2_GAME_META[gk].title}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ESTADO 2: DURANTE EL EVENTO */}
          {isLive && (
            <div
              className="rounded-2xl p-4 text-left"
              style={{
                backgroundColor: 'rgba(255,255,255,0.07)',
                border: `1px solid ${theme.accentColor}66`,
              }}
            >
              <p
                className="text-[10px] font-bold uppercase tracking-[0.22em]"
                style={{ color: theme.accentColor }}
              >
                Desafío Activo en el Salón
              </p>
              <p
                className="mt-1 text-2xl font-semibold"
                style={{ fontFamily: theme.fontEditorial }}
              >
                {activeGameTitle}
              </p>
              <p className="mt-1 text-xs opacity-80">
                {guestName
                  ? `Tu acceso autorizado como ${guestName} está listo para entrar directamente.`
                  : 'Ingresa ahora para sumar puntos en tiempo real y completar los 4 capítulos.'}
              </p>
            </div>
          )}

          {/* ESTADO 3: DESPUÉS DEL EVENTO */}
          {isFinished && (
            <div className="space-y-3">
              <p className="text-xs opacity-85">
                Gracias por compartir esta celebración inolvidable. Cuadro de honor oficial y
                recuerdos disponibles:
              </p>
              {podiumEvaluation.podium.length > 0 && (
                <div className="space-y-2 text-left">
                  {podiumEvaluation.podium.map((entry) => (
                    <div
                      key={entry.rank}
                      className="flex items-center justify-between rounded-2xl px-3.5 py-2.5"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.06)',
                        border: `1px solid ${theme.stageBorder}`,
                      }}
                    >
                      <div className="flex items-center gap-2.5">
                        <SignaturePodiumMedallion rank={entry.rank} size="sm" />
                        <div>
                          <p className="text-sm font-semibold">{entry.participant.displayName}</p>
                          <p className="text-[10px] opacity-70">{entry.prizeTitle}</p>
                        </div>
                      </div>
                      <span
                        className="play-tabular text-sm font-bold"
                        style={{ color: theme.accentColor }}
                      >
                        {entry.participant.totalPoints.toLocaleString('es-CO')} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CTA Principal Obligatorio: Entrar a los juegos */}
          <div className="mt-6">
            {isDraftPreview ? (
              <span
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.22em]"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentButtonTextColor,
                }}
              >
                <span>Entrar a los juegos</span>
                <ArrowRight className="h-4 w-4" />
              </span>
            ) : (
              <Link
                to={targetPlayHref}
                className="group inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-xs font-bold uppercase tracking-[0.22em] transition hover:opacity-95"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentButtonTextColor,
                  boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
                }}
              >
                <span>Entrar a los juegos</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
