import { CELEBRATION_MEDIA_LIBRARY, getMediaById } from '../media/celebrationMediaLibrary';

export interface CurvedMemoryItem {
  id: string;
  src: string;
  fallbackSrc: string;
  alt: string;
  title: string;
  celebration: string;
  caption: string;
  focus: readonly [number, number];
}

function buildCurvedItem(
  id: string,
  mediaId: string,
  title: string,
  celebration: string,
  caption: string,
): CurvedMemoryItem {
  const asset = getMediaById(mediaId) ?? CELEBRATION_MEDIA_LIBRARY[0];
  return {
    id,
    src: asset.webpSrc,
    fallbackSrc: asset.src,
    alt: asset.alt,
    title,
    celebration,
    caption,
    focus: asset.mobileFocus,
  };
}

export const CURVED_MEMORIES: readonly CurvedMemoryItem[] = [
  buildCurvedItem(
    'salida-petalos',
    'wed-moment-1',
    'Salida entre pétalos',
    'Boda · Mirada de invitados',
    'Instantes espontáneos capturados desde la primera fila.',
  ),
  buildCurvedItem(
    'sonrisas-pista',
    'shared-step-4',
    'Sonrisas en vivo',
    'Amigos · Red privada',
    'Cada mesa comparte su propia perspectiva de la noche.',
  ),
  buildCurvedItem(
    'primer-brindis',
    'wed-moment-2',
    'El primer baile',
    'Boda · Salón principal',
    'La emoción del baile conservada en alta resolución.',
  ),
  buildCurvedItem(
    'familia-dulce-espera',
    'baby-cover-editorial',
    'Abrazos en familia',
    'Baby Shower · Recuerdo privado',
    'Mensajes y fotografías reunidos en un espacio íntimo.',
  ),
  buildCurvedItem(
    'brindis-amigos',
    'bday-moment-table',
    'Brindis inolvidable',
    'Cumpleaños · Terraza',
    'Risas inesperadas que permanecen mucho después de la fiesta.',
  ),
  buildCurvedItem(
    'gala-xv',
    'xv-glam-closing',
    'Noche de gala',
    'XV Años · Álbum privado',
    'Cada dedicatoria y abrazo guardado sin compresión.',
  ),
  buildCurvedItem(
    'logro-grado',
    'grad-cover-editorial',
    'Orgullo compartido',
    'Graduación · Legado familiar',
    'Un logro irrepetible revivido desde cada ángulo.',
  ),
] as const;
