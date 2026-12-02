import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Brain, Camera, CheckCircle2, Clock3, LockKeyhole, Mail, Scale, Sparkles } from 'lucide-react';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig } from '@/types/template.types';
import { individualPlayPath, type InvitationPlayStatus } from '@/features/play-individual/playIndividualApi';
import { resolvePlayV2Theme } from '../themeAdapter';
import { createDefaultPlayV2Config } from '../types';
import { SignatureAmbientField, SignatureMonogramCrest } from './SignaturePrimitives';

const experiences = [
  { title: '¿Cuánto me conoces?', icon: Brain, description: 'Una trivia cálida sobre las personas que hoy celebramos.' },
  { title: 'El gran dilema', icon: Scale, description: 'Dos opciones, una elección y muchas formas de ver la vida.' },
  { title: 'Cuatro momentos', icon: Camera, description: 'Cuatro fotografías para convertir la celebración en un collage.' },
  { title: 'El mensaje secreto', icon: Mail, description: 'Un mensaje de agradecimiento que descubrirás palabra por palabra.' },
];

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
  onStartPlay,
  previewEnabled = false,
}: {
  slug?: string;
  config: InvitationConfig;
  guestContext?: GuestInvitationContext | null;
  guestToken?: string | null;
  status?: InvitationPlayStatus | null;
  heroImageUrl?: string;
  onStartPlay?: () => Promise<string>;
  previewEnabled?: boolean;
}) {
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const publicStatus = status ?? (previewEnabled
    ? { enabled: true as const, state: 'scheduled' as const, startsAt: '', closesAt: null }
    : null);
  // En invitaciones publicadas manda el estado servidor; el flag local solo gobierna el borrador.
  if (!publicStatus?.enabled) return null;

  const playConfig = config.playV2 ?? createDefaultPlayV2Config(config.honorees || 'Anfitriones', config.title || 'Celebración', { enabled: true });
  const theme = resolvePlayV2Theme(config, playConfig);
  const isUpcoming = publicStatus.state === 'scheduled';
  const isFinished = publicStatus.state === 'finished';
  const openingLabel = formatOpeningSchedule(publicStatus.startsAt);
  const playHref = slug ? `${individualPlayPath(slug)}${guestToken && guestContext ? `?t=${encodeURIComponent(guestToken)}` : ''}` : null;

  async function beginPlay() {
    if (!onStartPlay || starting) return;
    setStarting(true);
    setStartError('');
    try { navigate(await onStartPlay()); }
    catch { setStartError('No pudimos abrir Aurevia Play. Vuelve a intentarlo.'); }
    finally { setStarting(false); }
  }

  return (
    <section id="aurevia-play-invitation-section" aria-labelledby="invitation-play-title" className="mx-4 my-12 scroll-mt-24">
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
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: heroImageUrl
              ? `linear-gradient(180deg, ${theme.stageBg}d8 0%, ${theme.stageSecondaryBg}cc 52%, ${theme.stageBg}f2 100%)`
              : `radial-gradient(ellipse at top, ${theme.stageSpotlight}, transparent 65%), linear-gradient(150deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
          }}
        />
        <SignatureAmbientField accentColor={theme.accentColor} />

        <div className="relative z-10 mx-auto max-w-3xl">
          <div
            className="mx-auto mb-5 flex w-fit items-center gap-2 rounded-full px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.26em]"
            style={{ border: `1px solid ${theme.stageBorder}`, backgroundColor: 'rgba(0,0,0,0.2)', color: theme.accentColor }}
          >
            <Sparkles size={13} aria-hidden="true" /> Aurevia Play
          </div>

          <SignatureMonogramCrest monogram={theme.monogram} theme={theme} size="sm" onStage />
          <p className="mt-4 text-[11px] uppercase tracking-[0.22em]" style={{ color: theme.stageMutedText }}>
            {theme.occasionTag}
          </p>
          <h2
            id="invitation-play-title"
            className="mx-auto mt-2 max-w-2xl text-3xl leading-[1.12] sm:text-[2.65rem]"
            style={{ fontFamily: theme.fontEditorial, color: theme.stageText }}
          >
            Una celebración que también se vive jugando
          </h2>
          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: theme.stageMutedText }}>
            Cuatro experiencias creadas para compartir, recordar y descubrir algo nuevo de esta historia.
          </p>

          <div className="mt-8 grid gap-3.5 text-left sm:grid-cols-2">
            {experiences.map(({ title, icon: Icon, description }, index) => (
              <details
                key={title}
                className="group rounded-2xl p-4 backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 motion-reduce:transform-none"
                style={{
                  background: theme.stageSurface,
                  border: `1px solid ${theme.stageBorder}`,
                  color: theme.stageText,
                }}
              >
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3.5">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                    style={{
                      background: `${theme.accentColor}1f`,
                      border: `1px solid ${theme.accentColor}44`,
                      color: theme.accentColor,
                    }}
                  >
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className="block text-[10px] uppercase tracking-[0.2em]"
                      style={{ color: theme.stageMutedText }}
                    >
                      Capítulo {String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                      className="mt-0.5 block text-base font-semibold leading-snug"
                      style={{ fontFamily: theme.fontEditorial }}
                    >
                      {title}
                    </span>
                  </span>
                  {isUpcoming ? (
                    <LockKeyhole className="h-4 w-4 shrink-0 opacity-65" aria-hidden="true" />
                  ) : isFinished ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} aria-hidden="true" />
                  )}
                </summary>
                <p
                  className="ml-[58px] mt-2.5 border-t pt-2.5 text-sm leading-relaxed"
                  style={{ color: theme.stageMutedText, borderColor: theme.stageBorder }}
                >
                  {description}
                </p>
              </details>
            ))}
          </div>

          {isFinished ? (
            <div
              role="status"
              className="mx-auto mt-8 max-w-lg rounded-2xl px-6 py-5 backdrop-blur-sm"
              style={{ border: `1px solid ${theme.stageBorder}`, background: theme.stageSurface }}
            >
              <p className="text-lg font-semibold" style={{ fontFamily: theme.fontEditorial }}>
                Gracias por ser parte de esta celebración
              </p>
              <p className="mt-1 text-sm" style={{ color: theme.stageMutedText }}>
                La experiencia Aurevia Play ha finalizado.
              </p>
            </div>
          ) : isUpcoming ? (
            <div
              role="status"
              className="mx-auto mt-8 max-w-md rounded-2xl px-6 py-5 backdrop-blur-sm"
              style={{ border: `1px solid ${theme.stageBorder}`, background: theme.stageSurface }}
            >
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: theme.accentColor }}>
                <Clock3 size={14} aria-hidden="true" /> Próxima apertura
              </div>
              <p className="mt-2 text-lg leading-snug" style={{ fontFamily: theme.fontEditorial, color: theme.stageText }}>
                {openingLabel
                  ? `Disponible el ${openingLabel}`
                  : 'Disponible durante la celebración'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: theme.stageMutedText }}>
                Prepara tus mejores recuerdos. Podrás ingresar directamente desde esta invitación cuando comience el evento.
              </p>
            </div>
          ) : playHref ? (
            onStartPlay ? (
              <button
                type="button"
                onClick={() => void beginPlay()}
                disabled={starting}
                className="mx-auto mt-8 inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-7 py-3 text-sm font-semibold tracking-wide transition duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60"
                style={{ background: theme.accentColor, color: theme.accentButtonTextColor, border: `1px solid ${theme.accentColor}` }}
              >
                {starting ? 'Preparando tu acceso…' : 'Comenzar mi experiencia'}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            ) : (
              <Link
                to={playHref}
                className="mx-auto mt-8 inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-7 py-3 text-sm font-semibold tracking-wide transition duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{ background: theme.accentColor, color: theme.accentButtonTextColor, border: `1px solid ${theme.accentColor}` }}
              >
                Comenzar mi experiencia <ArrowRight size={17} aria-hidden="true" />
              </Link>
            )
          ) : (
            <p className="mt-8 text-sm" style={{ color: theme.stageMutedText }}>
              Disponible durante la celebración.
            </p>
          )}
          {startError && <p role="alert" className="mt-3 text-sm">{startError}</p>}
          <p className="mt-5 text-xs tracking-wide" style={{ color: theme.stageMutedText }}>
            Cada persona participa a su propio ritmo.
          </p>
        </div>
      </div>
    </section>
  );
}
