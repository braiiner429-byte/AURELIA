import { MapPin, Navigation } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

export function EventLocation({ config }: { config: InvitationConfig }) {
  const { venueName, address, googleMapsUrl, wazeUrl } = config.location;

  return (
    <section
      className={`mx-4 my-4 rounded-2xl border p-6 text-center shadow-sm anim-${config.animationStyle}`}
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
      }}
    >
      <MapPin className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }} />
      <p
        className="text-[10px] font-bold uppercase tracking-[0.25em]"
        style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }}
      >
        Lugar &amp; Recepción
      </p>
      <h2
        className="mt-1 text-2xl font-bold"
        style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
      >
        {venueName || 'Ubicación del Evento'}
      </h2>
      {address && <p className="mt-1 text-xs opacity-80">{address}</p>}

      {(googleMapsUrl || wazeUrl) ? (
        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          {googleMapsUrl && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[11px] font-bold uppercase tracking-wider transition hover:opacity-90"
              style={{
                backgroundColor: 'var(--ev-primary)',
                borderColor: 'var(--ev-accent)',
                color: config.templateId === 'golden_night' ? '#0C0E12' : '#FAF7F2',
              }}
            >
              <MapPin className="h-3.5 w-3.5" />
              Google Maps
            </a>
          )}
          {wazeUrl && (
            <a
              href={wazeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[11px] font-bold uppercase tracking-wider transition hover:opacity-90"
              style={{
                borderColor: 'var(--ev-accent)',
                color: 'var(--ev-text)',
              }}
            >
              <Navigation className="h-3.5 w-3.5" />
              Abrir Waze
            </a>
          )}
        </div>
      ) : (
        <p className="mt-3 text-[11px] opacity-65">Enlaces de mapa pendientes de configurar.</p>
      )}
    </section>
  );
}
