import { Camera, Images } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';
import { TemplateOrnament } from './TemplateOrnament';

interface EventCoverProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  canUsePhotoLive?: boolean;
  onOpenCamera?: () => void;
  onOpenGallery?: () => void;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

export function EventCover({
  config,
  signedUrls,
  canUsePhotoLive = false,
  onOpenCamera,
  onOpenGallery,
}: EventCoverProps) {
  const buttonTextContrast = isLightHex(config.theme.primaryColor) ? '#101412' : '#FAF8F3';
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
          alt={config.monogram || config.honorees}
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
        {config.title}
      </p>

      <h1
        className="mt-1.5 text-4xl font-bold leading-tight sm:text-5xl"
        style={{
          color: 'var(--ev-primary)',
          fontFamily: 'var(--ev-font-heading)',
        }}
      >
        {config.honorees}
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

      {canUsePhotoLive && config.photoLive?.enabled !== false && (
        <div
          className="mx-auto mt-6 max-w-[360px] rounded-3xl border px-5 py-5 text-center shadow-sm"
          style={{
            backgroundColor: 'var(--ev-surface)',
            borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
          }}
        >
          <p
            className="text-[10px] font-bold uppercase tracking-[0.26em]"
            style={{ color: 'var(--ev-accent)' }}
          >
            CAPTURA EL MOMENTO
          </p>
          <p className="mt-1.5 text-xs leading-relaxed opacity-85">
            Toma una fotografía con nuestros marcos especiales y comparte tus mejores recuerdos.
          </p>
          <div className="mt-4 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenCamera}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] shadow-md transition hover:opacity-90"
              style={{ backgroundColor: 'var(--ev-primary)', color: buttonTextContrast }}
            >
              <Camera className="h-4 w-4" />
              Tomar una foto
            </button>
            <button
              type="button"
              onClick={onOpenGallery}
              className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4 transition hover:opacity-75"
              style={{ color: 'var(--ev-primary)' }}
            >
              <Images className="h-3.5 w-3.5" />
              Ver recuerdos en vivo
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
