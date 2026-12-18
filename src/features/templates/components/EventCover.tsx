import type { InvitationConfig } from '@/types/template.types';
import { AureviaDiamond } from '@/components/brand';
import { GoldenLightSweep } from '@/features/templates/motion/SignatureMotionPrimitives';
import { resolveSignatureMotionProfile } from '@/features/templates/motion/signatureMotionSystem';
import { SignatureFrameLight } from '@/features/templates/motion/SignatureSceneLayer';
import { TemplateOrnament } from './TemplateOrnament';
import { formatSafeEventDate } from '@/lib/eventDate.mjs';

interface EventCoverProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
}

export function EventCover({
  config,
  signedUrls,
}: EventCoverProps) {
  const cleanLabel = (value: string) => value
    .split(/\s*[·•|]\s*/)
    .filter((part, index, parts) => index === 0 || part.trim().toLocaleLowerCase('es-CO') !== parts[index - 1].trim().toLocaleLowerCase('es-CO'))
    .join(' · ')
    .trim();
  const displayTitle = cleanLabel(config.title);
  const displayHonorees = cleanLabel(config.honorees).replace(
    new RegExp(`^${displayTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[·•|:]\\s*`, 'i'),
    '',
  ).trim();
  const heroUrl = config.heroPhotoPath
    ? signedUrls[config.heroPhotoPath] ||
      (config.heroPhotoPath.startsWith('/') || config.heroPhotoPath.startsWith('http')
        ? config.heroPhotoPath
        : undefined)
    : undefined;
  const logoUrl = config.logoPath ? signedUrls[config.logoPath] : undefined;

  const formattedDate = formatSafeEventDate(
    config.eventDate,
    { dateStyle: 'full' },
    'es-CO',
    config.timezone,
    'Fecha por confirmar',
  );

  const scene = config.motion?.signatureScene;
  const composition = scene?.composition;
  const focalPoint = config.heroPhotoFocalPoint;
  const motionProfile = resolveSignatureMotionProfile(config);
  const sweepEnabled =
    motionProfile.goldSweepEnabled && config.motion?.goldSweepEnabled !== false;

  return (
    <section
      data-reveal={scene?.effects.reveals && scene.scenes.cover !== 'estatica'}
      className={`px-5 pt-7 pb-5 text-center ${scene ? 'signature-scene-cover' : ''} anim-${config.animationStyle}`}
      aria-label="Portada del evento"
    >
      {logoUrl ? (
        <div className="mb-4 flex justify-center" data-cover-monogram>
          <GoldenLightSweep
            enabled={sweepEnabled}
            className="inline-block rounded-2xl px-2 py-1"
          >
            <img
              src={logoUrl}
              alt={config.monogram || displayHonorees}
              className="mx-auto h-14 w-auto object-contain"
            />
          </GoldenLightSweep>
        </div>
      ) : config.monogram ? (
        <div className="mb-2 flex items-center justify-center gap-2.5" data-cover-monogram>
          <AureviaDiamond behavior="static" size={8} color="var(--ev-accent)" className="opacity-70" />
          <GoldenLightSweep
            enabled={sweepEnabled}
            className="inline-block rounded-full px-3 py-0.5"
          >
            <p
              className="text-base font-bold tracking-[0.35em] uppercase"
              style={{
                color: 'var(--ev-accent-ink, var(--ev-accent))',
                fontFamily: 'var(--ev-font-heading)',
              }}
            >
              {config.monogram}
            </p>
          </GoldenLightSweep>
          <AureviaDiamond behavior="static" size={8} color="var(--ev-accent)" className="opacity-70" />
        </div>
      ) : null}

      <p
        data-cover-title
        className="text-[10px] font-bold uppercase tracking-[0.3em]"
        style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }}
      >
        {displayTitle}
      </p>

      <h1
        data-cover-title
        className="mt-1.5 text-4xl font-bold leading-tight sm:text-5xl"
        style={{
          color: 'var(--ev-primary)',
          fontFamily: 'var(--ev-font-heading)',
        }}
      >
        {displayHonorees || config.honorees}
      </h1>

      <TemplateOrnament templateId={config.templateId} />

      {config.subtitle && (
        <p data-cover-meta className="mt-1 text-xs italic opacity-85">{config.subtitle}</p>
      )}
      <p data-cover-meta className="mt-1 text-[11px] font-medium capitalize opacity-80">{formattedDate}</p>

      <GoldenLightSweep
        enabled={!scene && sweepEnabled}
        className="signature-scene-photo-wrap mx-auto mt-5 w-full max-w-[360px] rounded-3xl"
      >
        <div
          data-cover-photo
          data-ambient-frame=""
          data-motion-frame={scene ? '' : undefined}
          data-photo-composition={composition}
          className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border-2 shadow-xl"
          style={{
            borderColor: 'var(--ev-accent)',
            backgroundColor: 'var(--ev-surface)',
          }}
        >
        {heroUrl ? (
          <img
            src={heroUrl}
            alt={config.honorees}
            className="h-full w-full object-cover"
            style={focalPoint ? { objectPosition: `${focalPoint.x}% ${focalPoint.y}%` } : undefined}
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center p-6"
            style={{
              background:
                config.templateId === 'golden_night'
                  ? 'radial-gradient(circle at center, rgba(212,175,55,0.18), rgba(12,14,18,0.95))'
                  : 'radial-gradient(circle at center, rgba(197,160,89,0.16), transparent)',
            }}
          >
            <span
              className="text-4xl font-bold tracking-[0.25em]"
              style={{
                color: 'var(--ev-accent)',
                fontFamily: 'var(--ev-font-heading)',
              }}
            >
              {config.monogram || config.honorees.slice(0, 3).toUpperCase()}
            </span>
            <p className="mt-3 text-[11px] uppercase tracking-[0.2em] opacity-65">
              Carga tu fotografía de portada en el editor
            </p>
          </div>
        )}

        {composition && scene.effects.reflections && scene.scenes.cover !== 'estatica' && <SignatureFrameLight composition={composition} />}
        {config.location.venueName && (
          <div
            className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-4 py-1 text-[10px] font-bold uppercase tracking-widest backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(15, 22, 19, 0.84)',
              borderColor: 'var(--ev-accent)',
              color: '#FAF7F2',
            }}
          >
            {config.location.venueName}
          </div>
        )}
        </div>
      </GoldenLightSweep>
    </section>
  );
}
