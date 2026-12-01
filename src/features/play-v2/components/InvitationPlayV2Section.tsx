import { Link } from 'react-router-dom';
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

export function InvitationPlayV2Section({
  slug,
  config,
  guestContext,
  guestToken,
  status,
  heroImageUrl,
  isDraftPreview = false,
}: {
  slug?: string;
  config: InvitationConfig;
  guestContext?: GuestInvitationContext | null;
  guestToken?: string | null;
  status?: InvitationPlayStatus | null;
  heroImageUrl?: string;
  isDraftPreview?: boolean;
}) {
  const draftEnabled = Boolean(isDraftPreview && config.playV2?.enabled && !config.playV2.standaloneMode);
  const publicStatus = status ?? (draftEnabled
    ? { enabled: true as const, state: 'scheduled' as const, startsAt: '', closesAt: null }
    : null);
  // En invitaciones publicadas manda el estado servidor; el flag local solo gobierna el borrador.
  if (!publicStatus?.enabled) return null;

  const playConfig = config.playV2 ?? createDefaultPlayV2Config(config.honorees || 'Anfitriones', config.title || 'Celebración', { enabled: true });
  const theme = resolvePlayV2Theme(config, playConfig);
  const isUpcoming = publicStatus.state === 'scheduled';
  const isFinished = publicStatus.state === 'finished';
  const playHref = slug ? `${individualPlayPath(slug)}${guestToken && guestContext ? `?t=${encodeURIComponent(guestToken)}` : ''}` : null;

  return (
    <section id="aurevia-play-invitation-section" aria-labelledby="invitation-play-title" className="mx-4 my-10 scroll-mt-24">
      <div className="relative isolate overflow-hidden rounded-[30px] px-5 py-9 text-center sm:px-8 sm:py-12"
        style={{
          background: heroImageUrl
            ? `linear-gradient(145deg, ${theme.stageBg}ee, ${theme.stageSecondaryBg}e8), url("${heroImageUrl}") center/cover`
            : `linear-gradient(145deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
          color: theme.stageText,
          border: `1px solid ${theme.stageBorder}`,
          boxShadow: theme.cardShadow,
          fontFamily: theme.fontBody,
        }}>
        <SignatureAmbientField accentColor={theme.accentColor} />
        <div className="relative z-10 mx-auto max-w-3xl">
          <div className="mx-auto mb-4 flex w-fit items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em]"
            style={{ border: `1px solid ${theme.stageBorder}`, color: theme.accentColor }}>
            <Sparkles size={13} aria-hidden="true" /> Aurevia Play
          </div>
          <SignatureMonogramCrest monogram={theme.monogram} theme={theme} size="sm" onStage />
          <p className="mt-4 text-[11px] uppercase tracking-[0.2em]" style={{ color: theme.stageMutedText }}>{theme.occasionTag}</p>
          <h2 id="invitation-play-title" className="mx-auto mt-2 max-w-2xl text-3xl leading-tight sm:text-4xl"
            style={{ fontFamily: theme.fontEditorial, color: theme.stageText }}>
            Una celebración que también se vive jugando
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: theme.stageMutedText }}>
            Cuatro experiencias creadas para compartir, recordar y descubrir algo nuevo de esta historia.
          </p>

          <div className="mt-7 grid gap-3 text-left sm:grid-cols-2">
            {experiences.map(({ title, icon: Icon, description }, index) => (
              <details key={title} className="group rounded-2xl p-4 transition duration-300 hover:-translate-y-0.5 motion-reduce:transform-none"
                style={{ background: theme.stageSurface, border: `1px solid ${theme.stageBorder}`, color: theme.stageText }}>
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{ background: `${theme.accentColor}22`, color: theme.accentColor }}><Icon size={20} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] uppercase tracking-[0.18em]" style={{ color: theme.stageMutedText }}>Experiencia {String(index + 1).padStart(2, '0')}</span>
                    <span className="mt-0.5 block font-semibold">{title}</span>
                  </span>
                  {isUpcoming ? <LockKeyhole className="h-4 w-4 shrink-0 opacity-65" aria-hidden="true" />
                    : isFinished ? <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      : <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />}
                </summary>
                <p className="ml-[52px] mt-2 text-sm leading-relaxed" style={{ color: theme.stageMutedText }}>{description}</p>
              </details>
            ))}
          </div>

          {isFinished ? (
            <div role="status" className="mx-auto mt-7 max-w-lg rounded-2xl px-5 py-4" style={{ border: `1px solid ${theme.stageBorder}`, background: theme.stageSurface }}>
              <p className="font-semibold">Gracias por ser parte de esta celebración.</p>
              <p className="mt-1 text-sm" style={{ color: theme.stageMutedText }}>La experiencia Aurevia Play ha finalizado.</p>
            </div>
          ) : isUpcoming ? (
            <div className="mx-auto mt-7 flex w-fit flex-col items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
                style={{ border: `1px solid ${theme.stageBorder}`, color: theme.stageMutedText }}>
                <Clock3 size={15} aria-hidden="true" /> Disponible durante la celebración
              </span>
              <span aria-disabled="true" className="inline-flex min-h-12 items-center gap-2 rounded-full px-6 font-semibold opacity-75"
                style={{ background: theme.accentColor, color: theme.accentButtonTextColor, border: `1px solid ${theme.accentColor}` }}>
                Próximamente <LockKeyhole size={15} aria-hidden="true" />
              </span>
            </div>
          ) : playHref ? (
            <Link to={playHref} className="mx-auto mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
              style={{ background: theme.accentColor, color: theme.accentButtonTextColor, border: `1px solid ${theme.accentColor}` }}>
              Comenzar mi experiencia <ArrowRight size={17} aria-hidden="true" />
            </Link>
          ) : (
            <p className="mt-7 text-sm" style={{ color: theme.stageMutedText }}>Disponible durante la celebración.</p>
          )}
          <p className="mt-5 text-xs" style={{ color: theme.stageMutedText }}>Cada persona participa a su propio ritmo.</p>
        </div>
      </div>
    </section>
  );
}
