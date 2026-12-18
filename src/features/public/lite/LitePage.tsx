import { createRoot } from 'react-dom/client';
import { buildAureviaWhatsAppUrl, AUREVIA_CONTACT } from '@/lib/brandConfig';
import { RESTRUCTURED_PLANS } from '@/features/commercial/commercialCatalog';
import { formatCop } from '@/features/commercial/formatCop';
import { SIGNATURE_DEMO_LINKS as links } from '@/features/demo/signatureDemoLinks';
import { appendReturnTo } from '@/lib/demoReturnNavigation';
import { LiteGames } from './LiteGames';

function EditorialPhoto({ name, widths, width, height, sizes, alt }: {
  name: string;
  widths: readonly number[];
  width: number;
  height: number;
  sizes: string;
  alt: string;
}) {
  const path = `/images/lite/${name}`;
  return (
    <img
      src={`${path}-${widths[0]}.webp`}
      srcSet={widths.map((size) => `${path}-${size}.webp ${size}w`).join(', ')}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
    />
  );
}

const publicPlans = Object.values(RESTRUCTURED_PLANS).filter((plan) => plan.commerciallyVisible);

function LitePage() {
  return (
    <>
      <section id="invitaciones" className="lite-section lite-container lite-feature lite-invitation" aria-labelledby="lite-invitations-title">
        <div className="lite-copy">
          <p className="lite-label">Invitaciones digitales</p>
          <h2 id="lite-invitations-title">Tu historia empieza con la invitación</h2>
          <p>Personaliza la tarjeta con tus fotos, el lugar y el itinerario. Tus invitados confirman su asistencia desde el mismo enlace.</p>
          <div className="lite-actions">
            <a className="lite-button lite-button-primary" href={appendReturnTo(links.invitation, '/lite#invitaciones')}>Abrir invitación demo</a>
            <a className="lite-text-link" href={appendReturnTo(links.rsvp, '/lite#invitaciones')}>Probar confirmación</a>
          </div>
        </div>
        <figure className="lite-invitation-figure">
          <a href={appendReturnTo(links.invitation, '/lite#invitaciones')} aria-label="Abrir la invitación de Valeria y Alejandro">
            <EditorialPhoto
              name="invitacion" widths={[360, 720]} width={360} height={514}
              sizes="(min-width: 768px) 290px, min(280px, 100vw - 52px)"
              alt="Captura de la invitación de Valeria y Alejandro"
            />
          </a>
          <figcaption>Valeria y Alejandro · Aurevia Signature Demo</figcaption>
        </figure>
      </section>

      <section id="social" className="lite-section lite-social" aria-labelledby="lite-social-title">
        <div className="lite-container lite-feature">
          <div className="lite-social-photos">
            <figure className="lite-story">
              <EditorialPhoto name="ceremonia" widths={[320, 640]} width={320} height={240}
                sizes="(min-width: 768px) 144px, 118px"
                alt="Recuerdo de la ceremonia de Valeria y Alejandro" />
              <figcaption>Historia de la boda</figcaption>
            </figure>
            <figure className="lite-social-frame">
              <EditorialPhoto name="primer-baile" widths={[320, 640]} width={320} height={240}
                sizes="(min-width: 1140px) 298px, (min-width: 768px) 27vw, 56vw"
                alt="Primer baile en la celebración" />
              <figcaption><span aria-hidden="true">V &amp; A</span> Marco personalizado</figcaption>
            </figure>
          </div>
          <div className="lite-copy">
            <p className="lite-label">Aurevia Social</p>
            <h2 id="lite-social-title">Tu celebración. Tu propia red social</h2>
            <p>Los invitados pueden compartir fotos e historias, usar marcos con la identidad de tu evento y ver los recuerdos en una galería privada.</p>
            <div className="lite-actions">
              <a className="lite-button lite-button-primary" href={appendReturnTo(links.social, '/lite#social')}>Vive Aurevia Social</a>
              <a className="lite-text-link" href={appendReturnTo(links.gallery, '/lite#social')}>Ver galería demo</a>
            </div>
          </div>
        </div>
      </section>

      <section id="play" className="lite-section lite-container" aria-labelledby="lite-play-title">
        <div className="lite-copy">
          <p className="lite-label">Aurevia Play</p>
          <h2 id="lite-play-title">Una celebración donde todos participan</h2>
        </div>
        <LiteGames />
        <a className="lite-text-link lite-play-link" href={appendReturnTo(links.play, '/lite#play')}>Ver Play en la boda demo</a>
      </section>

      <section id="live" className="lite-section lite-live" aria-labelledby="lite-live-title">
        <div className="lite-container lite-feature">
          <div className="lite-copy">
            <p className="lite-label">Aurevia Live</p>
            <h2 id="lite-live-title">Del celular a la pantalla gigante</h2>
            <p>Las fotografías autorizadas pueden proyectarse en formato 16:9 durante la celebración.</p>
            <div className="lite-actions">
              <a className="lite-button lite-button-primary" href={appendReturnTo(links.live, '/lite#live')}>Ver proyección 16:9</a>
            </div>
          </div>
          <figure className="lite-screen">
            <EditorialPhoto name="primer-baile" widths={[320, 640, 960]} width={640} height={480}
              sizes="(min-width: 1140px) 516px, (min-width: 768px) 45vw, calc(100vw - 52px)"
              alt="Foto de ejemplo en una composición de pantalla gigante" />
          </figure>
        </div>
      </section>

      <section className="lite-section lite-container lite-host" aria-labelledby="lite-host-title">
        <div className="lite-copy">
          <h2 id="lite-host-title">Mi Celebración</h2>
          <p>Desde tu portal privado puedes consultar las confirmaciones y revisar la lista de invitados de tu evento.</p>
        </div>
      </section>

      <section id="planes" className="lite-section lite-plans" aria-labelledby="lite-plans-title">
        <div className="lite-container">
          <div className="lite-copy">
            <p className="lite-label">Pago único por celebración</p>
            <h2 id="lite-plans-title">Planes Aurevia</h2>
          </div>
          <div className="lite-plan-grid">
            {publicPlans.map((plan) => (
              <article key={plan.code} className="lite-plan">
                <h3>{plan.displayName}</h3>
                <p className="lite-price">{formatCop(plan.priceCop)} <small>COP</small></p>
                <p>{plan.tagline}</p>
                <ul>
                  {plan.benefitHighlights.slice(0, 3).map((item) => <li key={item.title}>{item.title}</li>)}
                </ul>
                <a
                  className="lite-button lite-button-outline"
                  href={buildAureviaWhatsAppUrl(`Hola AUREVIA, quiero contratar el plan ${plan.displayName} para mi celebración.`)}
                >
                  Contratar {plan.displayName}
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="contratacion" className="lite-section lite-container lite-contact" aria-labelledby="lite-contact-title">
        <div className="lite-copy">
          <h2 id="lite-contact-title">Cuéntanos cómo quieres celebrar</h2>
          <div className="lite-actions">
            <a className="lite-button lite-button-primary" href={links.contact}>Cotizar por WhatsApp</a>
            <a className="lite-text-link" href={AUREVIA_CONTACT.mailtoUrl}>Escribir por correo</a>
          </div>
        </div>
      </section>
    </>
  );
}

export function mountLitePage() {
  const root = document.getElementById('lite-content');
  if (root) createRoot(root).render(<LitePage />);
}
