import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';

const slug = 'boda-valeria-alejandro';
const invitation = `/demo/${slug}?plan=experience`;
const social = `/social/${slug}`;

export const SIGNATURE_DEMO_LINKS = {
  slug,
  audio: '/audio/aurevia-signature.wav',
  invitation,
  rsvp: `${invitation}#aurevia-rsvp-section`,
  social,
  camera: `${social}?tab=camara`,
  gallery: `${social}?tab=galeria`,
  messages: `${social}?tab=mensajes`,
  play: `${invitation}&exp=play`,
  live: '/boda/pantalla?plan=experience',
  contact: buildAureviaWhatsAppUrl('Hola AUREVIA, quiero cotizar una experiencia para mi celebración.'),
} as const;
