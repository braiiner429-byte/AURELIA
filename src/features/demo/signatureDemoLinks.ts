import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';

const slug = 'boda-valeria-alejandro';
const invitation = '/boda';
const social = '/boda/social';

export const SIGNATURE_DEMO_LINKS = {
  slug,
  audio: '/audio/aurevia-signature.wav',
  invitation,
  rsvp: `${invitation}#aurevia-rsvp-section`,
  social,
  camera: `/social/${slug}?tab=camara`,
  gallery: `/social/${slug}?tab=galeria`,
  messages: `/social/${slug}?tab=mensajes`,
  play: '/boda/play',
  live: '/boda/pantalla',
  contact: buildAureviaWhatsAppUrl('Hola AUREVIA, quiero cotizar una experiencia para mi celebración.'),
} as const;
