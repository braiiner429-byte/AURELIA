export interface NoiseMemorySlide {
  id: string;
  num: string;
  category: string;
  src: string;
  fallbackSrc: string;
  alt: string;
  /** CSS-style focal point [x, y] in 0..1 (y: 0 = top, 1 = bottom) so faces never crop */
  focus: readonly [number, number];
}

export const NOISE_MEMORY_SLIDES: readonly NoiseMemorySlide[] = [
  {
    id: 'boda',
    num: '01',
    category: 'Boda',
    src: '/images/editorial/wedding-moment-1.webp',
    fallbackSrc: '/images/editorial/wedding-moment-1.jpg',
    alt: 'Novios caminando juntos entre pétalos con familiares celebrando bajo luz natural cálida',
    focus: [0.5, 0.34],
  },
  {
    id: 'xv-anos',
    num: '02',
    category: 'XV Años',
    src: '/images/demo/xv-glam-closing.webp',
    fallbackSrc: '/images/demo/xv-glam-closing.jpg',
    alt: 'Quinceañera compartiendo un momento emotivo de celebración con su familia',
    focus: [0.5, 0.24],
  },
  {
    id: 'baby-shower',
    num: '03',
    category: 'Baby Shower · Cumpleaños',
    src: '/images/editorial/baby-shower-cover.webp',
    fallbackSrc: '/images/editorial/baby-shower-cover.jpg',
    alt: 'Familia compartiendo un momento especial con su bebé rodeada de decoración elegante y seres queridos',
    focus: [0.5, 0.2],
  },
] as const;
