import { CURVED_MEMORIES } from './memoriesCurvedData';

export interface AureviaFilmDeliverable {
  id: 'memories-film' | 'experience-reel';
  aspect: '16:9' | '9:16';
  eyebrow: string;
  title: string;
  description: string;
  audienceNote: string;
  posterSrc: string;
  posterFallbackSrc: string;
  posterAlt: string;
  posterFocus: readonly [number, number];
  /**
   * Reemplaza `null` por la ruta local (ej. '/videos/aurevia-memories-film.mp4')
   * o URL firmada cuando tengas el archivo de video definitivo.
   */
  videoUrl: string | null;
}

export const AUREVIA_FILM_DELIVERABLES: readonly AureviaFilmDeliverable[] = [
  {
    id: 'memories-film',
    aspect: '16:9',
    eyebrow: 'Formato panorámico 16:9',
    title: 'AUREVIA MEMORIES FILM',
    description:
      'Película personalizada que reúne los momentos emotivos, divertidos y especiales de la celebración.',
    audienceNote: 'Destinada a los protagonistas y sus familias · Entregada después del evento.',
    posterSrc: CURVED_MEMORIES[0].src,
    posterFallbackSrc: CURVED_MEMORIES[0].fallbackSrc,
    posterAlt: CURVED_MEMORIES[0].alt,
    posterFocus: CURVED_MEMORIES[0].focus,
    videoUrl: null,
  },
  {
    id: 'experience-reel',
    aspect: '9:16',
    eyebrow: 'Formato vertical 9:16',
    title: 'AUREVIA EXPERIENCE REEL',
    description:
      'Video promocional preparado para casas de eventos, organizadores y aliados comerciales.',
    audienceNote:
      'Adaptado a redes sociales y publicidad · Sujeto a modalidad contratada y autorizaciones.',
    posterSrc: CURVED_MEMORIES[5]?.src ?? CURVED_MEMORIES[1].src,
    posterFallbackSrc: CURVED_MEMORIES[5]?.fallbackSrc ?? CURVED_MEMORIES[1].fallbackSrc,
    posterAlt: CURVED_MEMORIES[5]?.alt ?? CURVED_MEMORIES[1].alt,
    posterFocus: CURVED_MEMORIES[5]?.focus ?? CURVED_MEMORIES[1].focus,
    videoUrl: null,
  },
];
