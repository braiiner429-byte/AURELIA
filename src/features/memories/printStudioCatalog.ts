import type { InvitationConfig } from '@/types/template.types';
import type { EventRecord } from '@/types/event.types';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import { RESERVED_SLUGS } from '@/lib/publicLinks';
import { isPhotoLiveAvailable } from '@/features/photo-live/availability';

export const printFormats = {
  table_tent: { label: 'Carta horizontal · 4 piezas', mm: [279.4, 215.9], pixels: [3300, 2550], grid: [2, 2] },
  table_pair: { label: 'Carta horizontal · 2 piezas', mm: [279.4, 215.9], pixels: [3300, 2550], grid: [2, 1] },
  welcome_poster: { label: 'Carta vertical', mm: [215.9, 279.4], pixels: [2550, 3300], grid: [1, 1] },
  a5: { label: 'A5 vertical', mm: [148, 210], pixels: [1748, 2480], grid: [1, 1] },
  square: { label: 'Cuadrado · 10 × 10 cm', mm: [100, 100], pixels: [1181, 1181], grid: [1, 1] },
  story: { label: 'Vertical · 9:16', mm: [91.44, 162.56], pixels: [1080, 1920], grid: [1, 1] },
  digital_screen: { label: 'Horizontal · 16:9', mm: [162.56, 91.44], pixels: [1920, 1080], grid: [1, 1] },
} as const;
export type PrintFormat = keyof typeof printFormats;

export const printDesigns = {
  wedding: [
    { name: 'Romantic Signature', layout: 'portrait', ornament: 'arch', tint: '#D9B1AB' },
    { name: 'Botanical Wedding', layout: 'column', ornament: 'leaves', tint: '#A2AD8D' },
    { name: 'Champagne Editorial', layout: 'masthead', ornament: 'rule', tint: '#D2AD74' },
  ],
  quinceanera: [
    { name: 'Royal Celebration', layout: 'column', ornament: 'diamond', tint: '#AA93B9' },
    { name: 'Princess Pearl', layout: 'portrait', ornament: 'orbit', tint: '#DEBACA' },
    { name: 'Gala Edition', layout: 'masthead', ornament: 'rays', tint: '#B29868' },
  ],
  birthday: [
    { name: 'Birthday Memories', layout: 'portrait', ornament: 'orbit', tint: '#CE957C' },
    { name: 'Golden Celebration', layout: 'column', ornament: 'rays', tint: '#D2AB62' },
    { name: 'Birthday Editorial', layout: 'masthead', ornament: 'rule', tint: '#CCA28D' },
  ],
  baby_shower: [
    { name: 'Sweet Arrival', layout: 'portrait', ornament: 'arch', tint: '#DFBDB1' },
    { name: 'Little Dreams', layout: 'masthead', ornament: 'orbit', tint: '#AAB5CB' },
    { name: 'Baby Botanical', layout: 'column', ornament: 'leaves', tint: '#AAB998' },
  ],
  graduation: [
    { name: 'Graduation Edition', layout: 'portrait', ornament: 'diamond', tint: '#99ACBE' },
    { name: 'Academic Signature', layout: 'masthead', ornament: 'rule', tint: '#B2ACBA' },
    { name: 'Golden Achievement', layout: 'column', ornament: 'rays', tint: '#CAA570' },
  ],
  corporate: [
    { name: 'Corporate Signature', layout: 'column', ornament: 'rule', tint: '#9AA6B3' },
    { name: 'Business Editorial', layout: 'portrait', ornament: 'diamond', tint: '#A3AAA9' },
    { name: 'Executive Pearl', layout: 'masthead', ornament: 'arch', tint: '#C7B59F' },
  ],
} as const;
export type PrintCategory = keyof typeof printDesigns;
export type PrintDesign = (typeof printDesigns)[PrintCategory][number];

export const categoryNames: Record<PrintCategory, string> = {
  wedding: 'Boda', quinceanera: 'XV años', birthday: 'Cumpleaños',
  baby_shower: 'Baby Shower', graduation: 'Graduación', corporate: 'Corporativo',
};

export function printCategory(config: InvitationConfig): PrintCategory {
  if (config.templateCategory && config.templateCategory in printDesigns) return config.templateCategory as PrintCategory;
  if (config.eventType === 'birthday_vip') return 'birthday';
  return config.eventType in printDesigns ? config.eventType as PrintCategory : 'wedding';
}

export const printPurposes = {
  social: { label: 'Aurevia Social', title: 'Esta historia también la escribes tú', note: 'Escanea, captura y comparte tus mejores momentos.' },
  camera: { label: 'Cámara fotográfica', title: 'Captura un momento. Conserva un recuerdo', note: 'Escanea para abrir la cámara de la celebración.' },
  gallery: { label: 'Galería', title: 'Revive los mejores momentos de nuestra celebración', note: 'Escanea para explorar la galería.' },
  messages: { label: 'Dedicatorias', title: 'Hay palabras que duran para siempre', note: 'Escanea para dejar tu dedicatoria.' },
  play: { label: 'Aurevia Play', title: 'La diversión comienza contigo', note: 'Escanea, participa y descubre si puedes ganar.' },
  live: { label: 'Aurevia Live', title: 'Tus recuerdos en pantalla gigante', note: 'Comparte una fotografía y podrá aparecer durante la celebración.' },
  invitation: { label: 'Invitación', title: 'Todos los detalles de nuestra celebración', note: 'Escanea para abrir la invitación.' },
  rsvp: { label: 'Confirmaciones', title: 'Confirma tu asistencia', note: 'Escanea para enviar tu respuesta.' },
} as const;
export type PrintPurpose = keyof typeof printPurposes;

export function availablePrintPurposes(event: EventRecord, config: InvitationConfig, playEnabled: boolean): PrintPurpose[] {
  const modules = event.enabled_modules;
  const social = modules.gallery && config.social?.enabled !== false && config.social?.postEventAvailability !== 'closed';
  const camera = social && config.social?.postEventAvailability !== 'read_only' && config.social?.cameraEnabled !== false && config.photoLive?.enabled !== false;
  const gallery = social && config.social?.galleryEnabled !== false;
  const messages = social && modules.guestbook && config.social?.dedicationsEnabled !== false;
  const allowed: Record<PrintPurpose, boolean> = {
    invitation: true, social: Boolean(social), camera: Boolean(camera), gallery: Boolean(gallery),
    messages: Boolean(messages), play: playEnabled,
    live: Boolean(camera && modules.big_screen && config.social?.liveProjectionEnabled),
    rsvp: Boolean(modules.rsvp && config.guestRsvp?.mode === 'simple' && config.sections.some((section) => section.id === 'rsvp' && section.enabled)),
  };
  return (Object.keys(printPurposes) as PrintPurpose[]).filter((key) => allowed[key]);
}

export function commercialPrintOrigin(value?: string): string | null {
  try {
    const url = new URL(value?.trim() ?? '');
    const hostname = url.hostname;
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.search || url.hash || url.pathname !== '/' ||
      !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(hostname) ||
      /(?:^|\.)(?:localhost|local|internal|test|invalid|example|lan|home|arpa)$/i.test(hostname)) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function printableTarget(origin: string, event: EventRecord, purpose: PrintPurpose, table?: number) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.slug) || RESERVED_SLUGS.has(event.slug)) return null;
  const slug = event.slug;
  const paths: Record<PrintPurpose, string> = {
    invitation: `/e/${slug}`,
    rsvp: `/${slug}/confirmar`,
    social: `/social/${slug}`,
    camera: `/social/${slug}?tab=camara`,
    gallery: `/social/${slug}?tab=galeria`,
    live: `/social/${slug}?tab=camara`,
    messages: `/social/${slug}?tab=mensajes`,
    play: `/play/${slug}/individual`,
  };
  const url = new URL(paths[purpose], origin);
  if (table && event.enabled_modules.tables && url.pathname.startsWith('/social/')) url.searchParams.set('table', `Mesa ${table}`);
  return url.href;
}

export function commercialPrintBlock(event: EventRecord, origin: string | null): string | null {
  if (event.is_test_data || event.slug === 'valeria-alejandro' || Object.prototype.hasOwnProperty.call(DEMO_EVENTS, event.slug) || /^(?:test|demo|local|ensayo)(?:-|$)/.test(event.slug)) return 'Esta celebración está reservada para pruebas. Usa el modo local.';
  if (!event.published_config || !['published', 'live'].includes(event.status)) return 'Publica la invitación antes de exportar material comercial.';
  if (!origin) return 'Configura el dominio público HTTPS de Aurevia para exportar el material comercial.';
  return null;
}

export function printCameraNotice(config: InvitationConfig, date: string | null) {
  return isPhotoLiveAvailable(config.photoLive, date, config.timezone) ? null : 'La cámara está fuera de su horario de disponibilidad en este momento.';
}
