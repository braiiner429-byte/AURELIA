/**
 * Colección local curada para la demo de boda "Valeria & Alejandro" (plan experience / memories).
 * Fuente única para invitación principal, recorrido guiado Descubre Aurevia Social y muro/galería social.
 */
export interface BodaValeriaPhoto {
  id: string;
  src: string;
  alt: string;
  label: string;
  focus: string;
  panoramicFocus?: string;
}

const BASE = '/images/demo/boda-valeria-alejandro';

export const BODA_VALERIA_PHOTOS = {
  '01': {
    id: '01',
    src: `${BASE}/01-salida-petalos.webp`,
    alt: 'Valeria y Alejandro salen de la ceremonia entre pétalos blancos.',
    label: 'Recién casados',
    focus: '50% 22%',
    panoramicFocus: '50% 20%',
  },
  '02': {
    id: '02',
    src: `${BASE}/02-jardin-ceremonia.webp`,
    alt: 'La luz de la tarde ilumina el pasillo y el arco floral del jardín.',
    label: 'Jardín de la ceremonia',
    focus: '50% 50%',
    panoramicFocus: '50% 45%',
  },
  '03': {
    id: '03',
    src: `${BASE}/03-familia-mesa.webp`,
    alt: 'Tres familiares se ríen juntos en la mesa del banquete.',
    label: 'En familia',
    focus: '50% 28%',
  },
  '04': {
    id: '04',
    src: `${BASE}/04-anillos.webp`,
    alt: 'Dos argollas doradas descansan sobre una cinta de seda junto al ramo.',
    label: 'Los anillos',
    focus: '52% 56%',
  },
  '05': {
    id: '05',
    src: `${BASE}/05-brindis.webp`,
    alt: 'Los recién casados levantan sus copas durante el brindis.',
    label: 'El brindis',
    focus: '50% 22%',
    panoramicFocus: '50% 20%',
  },
  '06': {
    id: '06',
    src: `${BASE}/06-fiesta-amigas.webp`,
    alt: 'Valeria baila con sus amigas en la pista.',
    label: 'La fiesta',
    focus: '50% 24%',
    panoramicFocus: '50% 26%',
  },
  '07': {
    id: '07',
    src: `${BASE}/07-primer-baile.webp`,
    alt: 'Los novios comparten su primer baile bajo las luces del salón.',
    label: 'Primer baile',
    focus: '50% 24%',
  },
  '08': {
    id: '08',
    src: `${BASE}/08-abrazo-mama.webp`,
    alt: 'Valeria abraza a su mamá después de la ceremonia.',
    label: 'Abrazo con mamá',
    focus: '50% 28%',
  },
  '09': {
    id: '09',
    src: `${BASE}/09-beso-desde-la-tercera-fila.webp`,
    alt: 'Desde las sillas de los invitados se ve el beso de los novios bajo el arco floral.',
    label: 'El sí en el jardín',
    focus: '56% 36%',
  },
  '10': {
    id: '10',
    src: `${BASE}/10-selfie-con-valeria.webp`,
    alt: 'Valeria posa con dos amigas para una selfie en el jardín.',
    label: 'Con la novia',
    focus: '50% 24%',
  },
  '11': {
    id: '11',
    src: `${BASE}/11-salud-desde-la-mesa.webp`,
    alt: 'Una invitada levanta su copa hacia los novios desde su mesa.',
    label: 'El brindis',
    focus: '50% 34%',
  },
  '12': {
    id: '12',
    src: `${BASE}/12-abuela-en-la-pista.webp`,
    alt: 'La abuela, vestida de verde, baila con su hijo.',
    label: 'Baile en la pista',
    focus: '50% 24%',
  },
  '13': {
    id: '13',
    src: `${BASE}/13-corte-de-la-torta.webp`,
    alt: 'Los novios cortan la torta de dos pisos entre los invitados.',
    label: 'Corte de la torta',
    focus: '50% 34%',
  },
  '14': {
    id: '14',
    src: `${BASE}/14-selfie-con-alejandro.webp`,
    alt: 'Alejandro se toma una selfie con dos amigos en la pista.',
    label: 'Con el novio',
    focus: '50% 24%',
  },
} as const satisfies Record<string, BodaValeriaPhoto>;

/** Carrusel de 4 portadas de Aurevia Social para Valeria & Alejandro (01 -> 02 -> 05 -> 06) */
export const BODA_VALERIA_SOCIAL_COVERS = [
  BODA_VALERIA_PHOTOS['01'],
  BODA_VALERIA_PHOTOS['02'],
  BODA_VALERIA_PHOTOS['05'],
  BODA_VALERIA_PHOTOS['06'],
] as const;

/** Cuatro miniaturas ordenadas de la invitación principal (04, 09, 08, 07) */
export const BODA_VALERIA_INVITATION_GALLERY = [
  {
    id: 'bva-04-anillos',
    storagePath: BODA_VALERIA_PHOTOS['04'].src,
    caption: BODA_VALERIA_PHOTOS['04'].alt,
  },
  {
    id: 'bva-09-beso',
    storagePath: BODA_VALERIA_PHOTOS['09'].src,
    caption: BODA_VALERIA_PHOTOS['09'].alt,
  },
  {
    id: 'bva-08-abrazo',
    storagePath: BODA_VALERIA_PHOTOS['08'].src,
    caption: BODA_VALERIA_PHOTOS['08'].alt,
  },
  {
    id: 'bva-07-baile',
    storagePath: BODA_VALERIA_PHOTOS['07'].src,
    caption: BODA_VALERIA_PHOTOS['07'].alt,
  },
];
