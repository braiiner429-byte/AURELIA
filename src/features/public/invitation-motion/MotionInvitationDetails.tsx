import type { CSSProperties } from 'react';
import { Aperture, Gamepad2, MonitorPlay } from 'lucide-react';
import { RESTRUCTURED_PLANS } from '@/features/commercial/commercialCatalog';
import { DemoRsvpHost } from '@/features/demo/components/DemoRsvpHost';
import { SIGNATURE_DEMO } from '@/features/demo/signatureDemo';
import { SIGNATURE_DEMO_LINKS } from '@/features/demo/signatureDemoLinks';
import { EventLocation } from '@/features/templates/components/EventLocation';
import { EventSchedule } from '@/features/templates/components/EventSchedule';
import { EventSimpleRSVP } from '@/features/templates/components/EventSimpleRSVP';
import { motionRsvpScope } from './motionPreset';
import '@/index.css';

const base = SIGNATURE_DEMO.event.config;
const locationQuery = encodeURIComponent(`${base.location.venueName}, ${base.location.address}`);
const config = {
  ...base,
  location: {
    ...base.location,
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${locationQuery}`,
    wazeUrl: `https://waze.com/ul?q=${locationQuery}&navigate=yes`,
  },
};
const tone = {
  '--ev-primary': '#342D27',
  '--ev-surface': '#FFFDFA',
  '--ev-accent': '#876637',
  '--ev-text': '#342D27',
  '--ev-font-heading': '"Motion Cormorant", Georgia, serif',
} as CSSProperties;
const access = RESTRUCTURED_PLANS.experience.permissions;
const links = SIGNATURE_DEMO_LINKS;
const experiences = [
  { enabled: access.liveGallery, href: links.social, label: 'Aurevia Social', detail: 'Historias y recuerdos de la boda', Icon: Aperture },
  { enabled: access.games, href: links.play, label: 'Aurevia Play', detail: 'Juega con otros invitados', Icon: Gamepad2 },
  { enabled: access.bigScreen, href: links.live, label: 'Aurevia Live', detail: 'Abre la pantalla de la boda', Icon: MonitorPlay },
];

export default function MotionInvitationDetails() {
  return (
    <div id="detalles-motion" className="motion-details" style={tone}>
      <div className="motion-details-inner">
        <div className="motion-details-header">
          <p className="motion-label">La celebración</p>
          <h2>Será un gusto celebrarlo contigo</h2>
        </div>
        <div className="motion-event-grid">
          <EventLocation config={config} />
          <EventSchedule config={config} />
        </div>

        {access.rsvp && (
          <div className="motion-rsvp">
            <EventSimpleRSVP config={config} demo demoScope={motionRsvpScope} />
            <DemoRsvpHost scope={motionRsvpScope} />
          </div>
        )}

        <section className="motion-experiences" aria-labelledby="motion-experiences-title">
          <h2 id="motion-experiences-title">Experiencias de la boda</h2>
          <div className="motion-experiences-list">
            {experiences.filter(({ enabled }) => enabled).map(({ href, label, detail, Icon }) => (
              <a key={label} href={href}>
                <Icon size={20} aria-hidden="true" />
                <span><strong>{label}</strong><small>{detail}</small></span>
                <span aria-hidden="true">›</span>
              </a>
            ))}
          </div>
        </section>
      </div>
      <footer className="motion-footer">
        Invitación experimental · Datos de demostración
      </footer>
    </div>
  );
}
