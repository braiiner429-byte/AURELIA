import { useId } from 'react';
import { formatSafeEventDate } from '@/lib/eventDate.mjs';
import type { InvitationConfig } from '@/types/template.types';

export function BabyEmmaCover({ config, signedUrls }: {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
}) {
  const gradient = useId();
  const source = config.heroPhotoPath;
  const photo = source ? signedUrls[source] ?? source : undefined;
  const date = formatSafeEventDate(config.eventDate, { dateStyle: 'full' }, 'es-CO', config.timezone, 'Fecha por confirmar');

  return (
    <section className="signature-cover" aria-label="Portada del evento">
      <div className="signature-cover-copy">
        <div className="signature-cover-identity">
          <span className="signature-monogram" aria-hidden="true">{config.monogram}</span>
          <p className="signature-cover-kicker">{config.title}</p>
          <h1><span>{config.honorees}</span></h1>
          <p className="signature-cover-note">{config.subtitle}</p>
        </div>
        <div className="signature-cover-details">
          <div className="signature-cover-rule" aria-hidden="true"><span /></div>
          <time dateTime={config.eventDate ?? undefined}>{date}</time>
          {config.location.venueName && <p className="signature-cover-venue">{config.location.venueName}</p>}
          <a className="signature-cover-link" href="#emma-mensaje">
            Ver invitación <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
      {photo && (
        <figure className="signature-portrait">
          <div className="signature-photo-parallax" data-motion-frame>
            <div className="signature-photo-reveal">
              <div className="signature-photo-window">
                <img src={photo} alt={config.honorees} width="480" height="580" fetchPriority="high" />
              </div>
              <svg className="signature-photo-edge" viewBox="0 0 480 580" aria-hidden="true">
                <defs>
                  <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
                    <stop stopColor="#FFF7E6" />
                    <stop offset=".32" stopColor="#BA8F57" />
                    <stop offset=".68" stopColor="#E8CA8C" />
                    <stop offset="1" stopColor="#926238" />
                  </linearGradient>
                </defs>
                <rect x="3" y="3" width="474" height="574" rx="235" ry="174" fill="none" stroke={`url(#${gradient})`} strokeWidth="2" />
                <rect className="signature-edge-sweep" x="3" y="3" width="474" height="574" rx="235" ry="174"
                  pathLength="100" fill="none" stroke="#FFF7E6" strokeWidth="4" strokeLinecap="round" strokeDasharray="9 91" />
              </svg>
            </div>
          </div>
        </figure>
      )}
    </section>
  );
}
