import type { PlayV2GameKey } from './types';

export const PLAY_V2_OFFICIAL_ORDER: readonly PlayV2GameKey[] = [
  'trivia',
  'dilemma',
  'four_moments',
  'secret_message',
] as const;

export const PLAY_V2_GAME_META: Record<
  PlayV2GameKey,
  {
    code: string;
    roman: string;
    genreLabel: string;
    title: string;
    subtitle: string;
    defaultOffsetMinutes: number;
    maxSummary: string;
  }
> = {
  trivia: {
    code: 'CAPÍTULO I',
    roman: 'I',
    genreLabel: 'Concurso de Gala',
    title: '¿Cuánto me conoces?',
    subtitle: 'Diez preguntas íntimas, rachas crecientes y gran cierre de doble puntuación.',
    defaultOffsetMinutes: 0,
    maxSummary: '10 preguntas · Racha creciente',
  },
  dilemma: {
    code: 'CAPÍTULO II',
    roman: 'II',
    genreLabel: 'Duelo de Predicción',
    title: 'El gran dilema',
    subtitle: 'Dos caminos enfrentados, suspenso colectivo y el veredicto oficial.',
    defaultOffsetMinutes: 45,
    maxSummary: '500 pts por acierto oficial',
  },
  four_moments: {
    code: 'CAPÍTULO III',
    roman: 'III',
    genreLabel: 'Colección Editorial',
    title: 'Cuatro momentos',
    subtitle: 'Cuatro retratos memorables de la velada y tu recuerdo descargable.',
    defaultOffsetMinutes: 90,
    maxSummary: 'Hasta 1.500 pts · Collage editorial',
  },
  secret_message: {
    code: 'CAPÍTULO IV',
    roman: 'IV',
    genreLabel: 'Carta de Gratitud',
    title: 'El mensaje secreto',
    subtitle: 'Reconstruye las palabras dedicadas antes de su apertura solemne.',
    defaultOffsetMinutes: 135,
    maxSummary: '1.000 pts al descifrar',
  },
};
