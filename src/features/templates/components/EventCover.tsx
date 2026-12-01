import type { InvitationConfig } from '@/types/template.types';
import { TemplateOrnament } from './TemplateOrnament';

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

  const formattedDate = config.eventDate
    ? new Intl.DateTimeFormat('es-ES', {
        dateStyle: 'full',
        timeZone: config.timezone || 'America/Bogota',
      }).format(new Date(config.eventDate))
    : 'Fecha por confirmar';

  return (
    <section
      className={`px-5 pt-8 pb-6 text-center anim-${config.animationStyle}`}
      aria-label="Portada del evento"
    >
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={config.monogram || displayHonorees}
          className="mx-auto mb-4 h-14 w-auto object-contain"
        />
      ) : config.monogram ? (
        <p
          className="mb-2 text-base font-bold tracking-[0.35em] uppercase"
          style={{
            color: 'var(--ev-accent)',
            fontFamily: 'var(--ev-font-heading)',
          }}
        >
          {config.monogram}
        </p>
      ) : null}

      <p
        className="text-[10px] font-bold uppercase tracking-[0.3em]"
        style={{ color: 'var(--ev-accent)' }}
      >
          {displayTitle}
      </p>

      <h1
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
        <p className="mt-1 text-xs italic opacity-80">{config.subtitle}</p>
      )}
      <p className="mt-1 text-[11px] font-medium capitalize opacity-75">{formattedDate}</p>

      <div
        className="relative mx-auto mt-5 aspect-[4/5] w-full max-w-[360px] overflow-hidden rounded-3xl border-2 shadow-xl"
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
    </section>
  );
}
