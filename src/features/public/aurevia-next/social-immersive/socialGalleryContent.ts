import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';

export interface MomentThemeTokens {
  bgHex: string;
  bgSecondaryHex: string;
  inkHex: string;
  mutedHex: string;
  accentHex: string;
  ringRgba: string;
  glowHex: string;
  isDark: boolean;
}

export interface SocialMomentScript {
  id: string;
  indexLabel: string;
  momentTag: string;
  headline: string;
  accentLine: string;
  subline: string;
  tab: 'inicio' | 'galeria' | 'camara' | 'mensajes';
  theme: MomentThemeTokens;
}

export const SOCIAL_MOMENTS: readonly SocialMomentScript[] = [
  {
    id: 'presentacion',
    indexLabel: '01 / 05',
    momentTag: 'Aurevia Social · La red social privada de tu celebración',
    headline: 'Tu celebración.',
    accentLine: 'Tu propia red social.',
    subline: 'Todos tus invitados conectados en una misma experiencia.',
    tab: 'inicio',
    theme: {
      bgHex: '#FAF7F2',
      bgSecondaryHex: '#EDE2D2',
      inkHex: '#342D27',
      mutedHex: '#68574A',
      accentHex: '#876637',
      ringRgba: 'rgba(135, 102, 55, 0.24)',
      glowHex: '#EDE2D2',
      isDark: false,
    },
  },
  {
    id: 'estados-vivo',
    indexLabel: '02 / 05',
    momentTag: 'Historias y estados en tiempo real',
    headline: 'Lo que sucede.',
    accentLine: 'Mientras sucede.',
    subline: 'Historias verticales y miradas espontáneas publicadas al instante desde cada mesa.',
    tab: 'inicio',
    theme: {
      bgHex: '#EDE2D2',
      bgSecondaryHex: '#D9C8B3',
      inkHex: '#342D27',
      mutedHex: '#68574A',
      accentHex: '#876637',
      ringRgba: 'rgba(135, 102, 55, 0.28)',
      glowHex: '#D9C8B3',
      isDark: false,
    },
  },
  {
    id: 'todos-participan',
    indexLabel: '03 / 05',
    momentTag: 'Cámara · Marcos personalizados · Moderación',
    headline: 'Cada invitado.',
    accentLine: 'Un fotógrafo.',
    subline:
      'Capturan desde su celular con el marco oficial del evento y suman recuerdos a la galería.',
    tab: 'camara',
    theme: {
      bgHex: '#FFFDFA',
      bgSecondaryHex: '#FAF7F2',
      inkHex: '#342D27',
      mutedHex: '#68574A',
      accentHex: '#876637',
      ringRgba: 'rgba(185, 154, 101, 0.28)',
      glowHex: '#EDE2D2',
      isDark: false,
    },
  },
  {
    id: 'aurevia-live',
    indexLabel: '04 / 05',
    momentTag: 'Conexión en vivo con Aurevia Live',
    headline: 'Del celular',
    accentLine: 'a la pantalla gigante.',
    subline: 'Las fotografías autorizadas se proyectan en formato panorámico frente a todo el salón.',
    tab: 'galeria',
    theme: {
      bgHex: '#080808',
      bgSecondaryHex: '#141210',
      inkHex: '#FAF7F2',
      mutedHex: '#EDE2D2',
      accentHex: '#D7BD91',
      ringRgba: 'rgba(215, 189, 145, 0.28)',
      glowHex: '#B99A65',
      isDark: true,
    },
  },
  {
    id: 'cierre-comercial',
    indexLabel: '05 / 05',
    momentTag: 'Aurevia Social · Recuerdos para siempre',
    headline: 'Una celebración.',
    accentLine: 'Miles de recuerdos.',
    subline: 'Una red social privada creada exclusivamente para tu gran día.',
    tab: 'mensajes',
    theme: {
      bgHex: '#FAF7F2',
      bgSecondaryHex: '#EDE2D2',
      inkHex: '#342D27',
      mutedHex: '#68574A',
      accentHex: '#876637',
      ringRgba: 'rgba(135, 102, 55, 0.22)',
      glowHex: '#EDE2D2',
      isDark: false,
    },
  },
] as const;

export interface SocialPhotoItem {
  id: string;
  image: string;
  fallbackImage: string;
  alt: string;
  caption: string;
  guest: string;
  initials: string;
  timeAgo: string;
  likes: number;
  focus: readonly [number, number];
}

interface PhotoSeed {
  file: string;
  alt: string;
  caption: string;
  guest: string;
  initials: string;
  timeAgo: string;
  likes: number;
  focus: readonly [number, number];
}

export interface CategorySocialBundle {
  eventTitle: string;
  frameTitle: string;
  frameDate: string;
  dedication: string;
  dedicationAuthor: string;
  photos: readonly SocialPhotoItem[];
}

interface CategorySeedData {
  eventTitle: string;
  frameTitle: string;
  frameDate: string;
  dedication: string;
  dedicationAuthor: string;
  seeds: readonly PhotoSeed[];
}

const CATEGORY_SOCIAL_DATA: Record<CelebrationCategoryId, CategorySeedData> = {
  wedding: {
    eventTitle: 'Camila & Mateo',
    frameTitle: 'C & M · Nuestra Boda',
    frameDate: 'Hacienda Santa Elena',
    dedication: '«Desde nuestra mesa se sentía una alegría imposible de olvidar.»',
    dedicationAuthor: 'Familia Restrepo · Mesa 04',
    seeds: [
      {
        file: 'steps/step-4-disfruta',
        alt: 'Invitados sonriendo y tomando una foto desde su celular en la pista',
        caption: 'Selfie desde la pista central',
        guest: 'Sofía V.',
        initials: 'SV',
        timeAgo: 'Hace 1 min',
        likes: 28,
        focus: [0.5, 0.34],
      },
      {
        file: 'steps/step-3-comparte',
        alt: 'Invitada participando desde su teléfono móvil durante la celebración',
        caption: 'Conectados con el código QR de la mesa',
        guest: 'Laura G.',
        initials: 'LG',
        timeAgo: 'Hace 3 min',
        likes: 19,
        focus: [0.5, 0.38],
      },
      {
        file: 'editorial/wedding-moment-1',
        alt: 'Novios saliendo entre pétalos mientras los invitados celebran',
        caption: 'Salida entre pétalos vista en primera fila',
        guest: 'Camila R.',
        initials: 'CR',
        timeAgo: 'Hace 4 min',
        likes: 42,
        focus: [0.52, 0.26],
      },
      {
        file: 'editorial/wedding-moment-2',
        alt: 'Primer baile y brindis espontáneo rodeados de invitados',
        caption: 'El brindis que encendió toda la noche',
        guest: 'Andrés M.',
        initials: 'AM',
        timeAgo: 'Hace 6 min',
        likes: 35,
        focus: [0.52, 0.34],
      },
      {
        file: 'editorial/demo-wedding-cover',
        alt: 'Retrato de los novios capturado al caer la tarde',
        caption: 'Instante dorado antes de entrar al salón',
        guest: 'Valentina P.',
        initials: 'VP',
        timeAgo: 'Ahora',
        likes: 51,
        focus: [0.5, 0.26],
      },
      {
        file: 'editorial/hero-celebration',
        alt: 'Celebración iluminada proyectada en el salón principal',
        caption: 'La pista encendida en pantalla gigante',
        guest: 'Nicolás D.',
        initials: 'ND',
        timeAgo: 'En vivo',
        likes: 64,
        focus: [0.5, 0.35],
      },
      {
        file: 'steps/step-5-conserva',
        alt: 'Recuerdos reunidos en alta calidad al cierre de la boda',
        caption: 'Álbum colaborativo de la noche',
        guest: 'Elena M.',
        initials: 'EM',
        timeAgo: 'Hace 12 min',
        likes: 31,
        focus: [0.5, 0.4],
      },
      {
        file: 'editorial/birthday-moment-1',
        alt: 'Invitados chocando copas entre risas durante la recepción',
        caption: 'Brindis entre amigos de toda la vida',
        guest: 'Mateo L.',
        initials: 'ML',
        timeAgo: 'Hace 15 min',
        likes: 24,
        focus: [0.5, 0.38],
      },
    ],
  },
  quinceanera: {
    eventTitle: 'XV · Valentina',
    frameTitle: 'Valentina · Mis XV Años',
    frameDate: 'Gran Salón Imperial',
    dedication: '«Te vimos entrar iluminando el salón y supimos que sería inolvidable.»',
    dedicationAuthor: 'Tía Carolina · Mesa Principal',
    seeds: [
      {
        file: 'steps/step-4-disfruta',
        alt: 'Amigas tomándose fotos con el celular en la pista de XV años',
        caption: 'La mesa de amigas en plena pista',
        guest: 'Sara & Paula',
        initials: 'SP',
        timeAgo: 'Hace 1 min',
        likes: 34,
        focus: [0.5, 0.34],
      },
      {
        file: 'steps/step-3-comparte',
        alt: 'Invitada abriendo Aurevia Social desde su celular',
        caption: 'Subiendo historias desde la recepción',
        guest: 'Juliana R.',
        initials: 'JR',
        timeAgo: 'Hace 3 min',
        likes: 21,
        focus: [0.5, 0.38],
      },
      {
        file: 'demo/xv-glam-portrait',
        alt: 'Quinceañera lista antes de su entrada triunfal',
        caption: 'Minutos antes de abrir las puertas',
        guest: 'Lucía P.',
        initials: 'LP',
        timeAgo: 'Hace 5 min',
        likes: 47,
        focus: [0.5, 0.2],
      },
      {
        file: 'demo/xv-glam-closing',
        alt: 'Celebración entre amigas durante la gala de XV años',
        caption: 'Abrazos después del vals principal',
        guest: 'Mariana D.',
        initials: 'MD',
        timeAgo: 'Hace 7 min',
        likes: 39,
        focus: [0.5, 0.36],
      },
      {
        file: 'editorial/demo-xv-cover',
        alt: 'Retrato de quinceañera capturado con marco personalizado',
        caption: 'El brillo exacto de tu gran noche',
        guest: 'Juan Pablo',
        initials: 'JP',
        timeAgo: 'Ahora',
        likes: 56,
        focus: [0.5, 0.18],
      },
      {
        file: 'demo/xv-glam-gala',
        alt: 'Salón de gala de XV años con iluminación escénica',
        caption: 'Todo el salón viviendo el vals en vivo',
        guest: 'Familia Gómez',
        initials: 'FG',
        timeAgo: 'En vivo',
        likes: 68,
        focus: [0.5, 0.45],
      },
      {
        file: 'steps/step-5-conserva',
        alt: 'Colección privada de fotografías de XV años',
        caption: 'Cada dedicatoria reunida para siempre',
        guest: 'Abuela Rosa',
        initials: 'AR',
        timeAgo: 'Hace 11 min',
        likes: 29,
        focus: [0.5, 0.4],
      },
      {
        file: 'editorial/hero-celebration',
        alt: 'Fiesta encendida con luces cálidas y música',
        caption: 'La hora loca desde primera fila',
        guest: 'Tomás C.',
        initials: 'TC',
        timeAgo: 'Hace 14 min',
        likes: 33,
        focus: [0.5, 0.35],
      },
    ],
  },
  birthday: {
    eventTitle: 'Cumpleaños · Martín',
    frameTitle: 'Martín · Edición Especial',
    frameDate: 'Terraza Mirador',
    dedication: '«Tu cara cuando entramos todos juntos fue el mejor regalo de la noche.»',
    dedicationAuthor: 'Daniela & Grupo de Amigos',
    seeds: [
      {
        file: 'steps/step-4-disfruta',
        alt: 'Amigos tomando selfie espontánea durante el cumpleaños',
        caption: 'Selfie grupal recién llegada la sorpresa',
        guest: 'Daniela T.',
        initials: 'DT',
        timeAgo: 'Hace 1 min',
        likes: 29,
        focus: [0.5, 0.34],
      },
      {
        file: 'steps/step-3-comparte',
        alt: 'Invitado compartiendo recuerdos desde su celular',
        caption: 'Todos subiendo fotos sin pedir enlaces',
        guest: 'Esteban M.',
        initials: 'EM',
        timeAgo: 'Hace 3 min',
        likes: 18,
        focus: [0.5, 0.38],
      },
      {
        file: 'editorial/birthday-moment-1',
        alt: 'Brindis de cumpleaños al caer la noche',
        caption: 'Primer brindis en la terraza',
        guest: 'Mateo L.',
        initials: 'ML',
        timeAgo: 'Hace 4 min',
        likes: 37,
        focus: [0.5, 0.38],
      },
      {
        file: 'editorial/birthday-moment-2',
        alt: 'Risas y conversación entre invitados de cumpleaños',
        caption: 'Reencuentro completo alrededor de la mesa',
        guest: 'Laura C.',
        initials: 'LC',
        timeAgo: 'Hace 6 min',
        likes: 32,
        focus: [0.5, 0.35],
      },
      {
        file: 'editorial/demo-birthday-cover',
        alt: 'Momento de las velas capturado por los invitados',
        caption: 'El deseo frente a las velas doradas',
        guest: 'Nicolás R.',
        initials: 'NR',
        timeAgo: 'Ahora',
        likes: 49,
        focus: [0.5, 0.32],
      },
      {
        file: 'editorial/hero-celebration',
        alt: 'Celebración nocturna proyectada en pantalla panorámica',
        caption: 'Las mejores risas proyectadas en el salón',
        guest: 'Camila S.',
        initials: 'CS',
        timeAgo: 'En vivo',
        likes: 58,
        focus: [0.5, 0.35],
      },
      {
        file: 'steps/step-5-conserva',
        alt: 'Recuerdos descargables del cumpleaños',
        caption: 'Todas las fotos listas al día siguiente',
        guest: 'Felipe V.',
        initials: 'FV',
        timeAgo: 'Hace 10 min',
        likes: 25,
        focus: [0.5, 0.4],
      },
      {
        file: 'steps/step-2-personalizamos',
        alt: 'Detalle editorial preparado para la celebración',
        caption: 'Detalles cuidados de principio a fin',
        guest: 'Ana Sofía',
        initials: 'AS',
        timeAgo: 'Hace 16 min',
        likes: 22,
        focus: [0.5, 0.4],
      },
    ],
  },
  baby_shower: {
    eventTitle: 'Dulce Espera · Emma',
    frameTitle: 'Bienvenida Emma',
    frameDate: 'Jardín de Invierno',
    dedication: '«Aún no llegas y ya tienes decenas de historias esperándote con amor.»',
    dedicationAuthor: 'Abuela Elena & Familia',
    seeds: [
      {
        file: 'editorial/baby-shower-moment-2',
        alt: 'Familiares compartiendo sonrisas durante el Baby Shower',
        caption: 'Juegos y ternura en cada mesa',
        guest: 'Juliana S.',
        initials: 'JS',
        timeAgo: 'Hace 2 min',
        likes: 31,
        focus: [0.5, 0.35],
      },
      {
        file: 'steps/step-3-comparte',
        alt: 'Invitada escribiendo una dedicatoria desde su celular',
        caption: 'Escribiendo deseos para el futuro',
        guest: 'Tía Natalia',
        initials: 'TN',
        timeAgo: 'Hace 4 min',
        likes: 24,
        focus: [0.5, 0.38],
      },
      {
        file: 'editorial/baby-shower-moment-1',
        alt: 'Detalles tejidos preparados para el Baby Shower',
        caption: 'Pequeños detalles hechos a mano',
        guest: 'Abuela Elena',
        initials: 'AE',
        timeAgo: 'Hace 6 min',
        likes: 38,
        focus: [0.5, 0.5],
      },
      {
        file: 'steps/step-4-disfruta',
        alt: 'Invitados capturando recuerdos espontáneos desde el teléfono',
        caption: 'Risas espontáneas entre primos',
        guest: 'Carlos & Ana',
        initials: 'CA',
        timeAgo: 'Hace 8 min',
        likes: 27,
        focus: [0.5, 0.34],
      },
      {
        file: 'editorial/baby-shower-cover',
        alt: 'Futuros padres retratados en terraza luminosa',
        caption: 'La ilusión compartida con quienes más queremos',
        guest: 'Familia Ortiz',
        initials: 'FO',
        timeAgo: 'Ahora',
        likes: 53,
        focus: [0.66, 0.22],
      },
      {
        file: 'editorial/hero-celebration',
        alt: 'Encuentro familiar proyectado en la pantalla del salón',
        caption: 'Mensajes y fotos compartidos en pantalla',
        guest: 'Madrina Sofía',
        initials: 'MS',
        timeAgo: 'En vivo',
        likes: 45,
        focus: [0.5, 0.35],
      },
      {
        file: 'steps/step-5-conserva',
        alt: 'Álbum familiar conservado en Aurevia Social',
        caption: 'Un primer recuerdo para toda su vida',
        guest: 'Tío Miguel',
        initials: 'TM',
        timeAgo: 'Hace 12 min',
        likes: 30,
        focus: [0.5, 0.4],
      },
      {
        file: 'steps/step-1-cuentanos',
        alt: 'Mesa decorada con luz cálida de tarde',
        caption: 'Una tarde luminosa en familia',
        guest: 'Clara R.',
        initials: 'CR',
        timeAgo: 'Hace 15 min',
        likes: 20,
        focus: [0.5, 0.42],
      },
    ],
  },
  graduation: {
    eventTitle: 'Grado · Isabella',
    frameTitle: 'Promoción 2026 · Isabella',
    frameDate: 'Claustro Mayor',
    dedication: '«Cada esfuerzo valió la pena; qué orgullo celebrar este logro contigo.»',
    dedicationAuthor: 'Papá, Mamá & Hermana',
    seeds: [
      {
        file: 'steps/step-4-disfruta',
        alt: 'Compañeros de promoción tomando fotos con sus celulares',
        caption: 'Último brindis juntos como promoción',
        guest: 'Valeria N.',
        initials: 'VN',
        timeAgo: 'Hace 1 min',
        likes: 36,
        focus: [0.5, 0.34],
      },
      {
        file: 'steps/step-3-comparte',
        alt: 'Familiar subiendo fotografías de la ceremonia desde el celular',
        caption: 'La familia conectada desde el auditorio',
        guest: 'Hermana Sofía',
        initials: 'HS',
        timeAgo: 'Hace 3 min',
        likes: 23,
        focus: [0.5, 0.38],
      },
      {
        file: 'editorial/birthday-moment-1',
        alt: 'Brindis de honor por la graduación',
        caption: 'Copa en alto por los nuevos comienzos',
        guest: 'Sebastián A.',
        initials: 'SA',
        timeAgo: 'Hace 5 min',
        likes: 33,
        focus: [0.5, 0.38],
      },
      {
        file: 'editorial/birthday-moment-2',
        alt: 'Celebración entre colegas y amigos tras recibir el título',
        caption: 'Anécdotas de cinco años en una sola mesa',
        guest: ' Alejandro P.',
        initials: 'AP',
        timeAgo: 'Hace 7 min',
        likes: 29,
        focus: [0.5, 0.35],
      },
      {
        file: 'editorial/graduation-cover',
        alt: 'Graduada sonriendo con su diploma en mano',
        caption: 'El instante exacto del diploma en alto',
        guest: 'Papá & Mamá',
        initials: 'PM',
        timeAgo: 'Ahora',
        likes: 61,
        focus: [0.5, 0.22],
      },
      {
        file: 'editorial/hero-celebration',
        alt: 'Recepción de grado proyectada en pantalla gigante',
        caption: 'Homenaje en vivo frente a los invitados',
        guest: 'Promoción 2026',
        initials: 'P2',
        timeAgo: 'En vivo',
        likes: 54,
        focus: [0.5, 0.35],
      },
      {
        file: 'steps/step-5-conserva',
        alt: 'Recuerdos del grado guardados en galería privada',
        caption: 'Memoria completa de un logro irrepetible',
        guest: 'Tío Fernando',
        initials: 'TF',
        timeAgo: 'Hace 11 min',
        likes: 28,
        focus: [0.5, 0.4],
      },
      {
        file: 'editorial/corporate-moment-1',
        alt: 'Encuentro formal y brindis entre colegas',
        caption: 'Futuros colegas celebrando el camino',
        guest: 'Gabriela M.',
        initials: 'GM',
        timeAgo: 'Hace 14 min',
        likes: 26,
        focus: [0.5, 0.34],
      },
    ],
  },
  corporate: {
    eventTitle: 'Gala Anual · Aura Summit',
    frameTitle: 'Gala Anual 2026',
    frameDate: 'Centro de Convenciones',
    dedication: '«Cerrar el año viendo a cada equipo en pantalla unió a toda la compañía.»',
    dedicationAuthor: 'Dirección de Cultura & Talento',
    seeds: [
      {
        file: 'editorial/corporate-moment-1',
        alt: 'Equipos brindando y conversando durante el cóctel empresarial',
        caption: 'Networking y bienvenida entre equipos',
        guest: 'Equipo Comercial',
        initials: 'EC',
        timeAgo: 'Hace 2 min',
        likes: 32,
        focus: [0.5, 0.34],
      },
      {
        file: 'steps/step-3-comparte',
        alt: 'Asistente escaneando acceso privado desde su teléfono',
        caption: 'Acceso inmediato con moderación activa',
        guest: 'Comunicaciones',
        initials: 'CM',
        timeAgo: 'Hace 4 min',
        likes: 21,
        focus: [0.5, 0.38],
      },
      {
        file: 'editorial/corporate-moment-2',
        alt: 'Ambiente nocturno en salón de gala corporativa',
        caption: 'Mesas conectadas durante la cena anual',
        guest: 'Área Creativa',
        initials: 'AC',
        timeAgo: 'Hace 6 min',
        likes: 29,
        focus: [0.5, 0.38],
      },
      {
        file: 'steps/step-4-disfruta',
        alt: 'Colaboradores capturando una foto grupal desde su móvil',
        caption: 'Celebración espontánea tras los premios',
        guest: 'Innovación',
        initials: 'IN',
        timeAgo: 'Hace 8 min',
        likes: 41,
        focus: [0.5, 0.34],
      },
      {
        file: 'editorial/corporate-cover',
        alt: 'Reconocimiento en escenario durante evento corporativo',
        caption: 'Reconocimiento anual en el escenario central',
        guest: 'Dirección General',
        initials: 'DG',
        timeAgo: 'Ahora',
        likes: 57,
        focus: [0.5, 0.34],
      },
      {
        file: 'editorial/hero-celebration',
        alt: 'Pantalla panorámica proyectando fotografías autorizadas del evento',
        caption: 'Proyección institucional en pantalla 16:9',
        guest: 'Producción Live',
        initials: 'PL',
        timeAgo: 'En vivo',
        likes: 63,
        focus: [0.5, 0.35],
      },
      {
        file: 'steps/step-5-conserva',
        alt: 'Archivo fotográfico privado de la gala corporativa',
        caption: 'Memoria interna lista para compartir',
        guest: 'Talento Humano',
        initials: 'TH',
        timeAgo: 'Hace 12 min',
        likes: 27,
        focus: [0.5, 0.4],
      },
      {
        file: 'steps/step-2-personalizamos',
        alt: 'Identidad visual personalizada para el encuentro empresarial',
        caption: 'Experiencia alineada con nuestra marca',
        guest: 'Relaciones Públicas',
        initials: 'RP',
        timeAgo: 'Hace 15 min',
        likes: 24,
        focus: [0.5, 0.4],
      },
    ],
  },
};

export interface SocialPanel {
  id: string;
  indexLabel: string;
  momentTag: string;
  moment: string;
  title: string;
  headline: string;
  accentLine: string;
  message: string;
  tab: 'inicio' | 'galeria' | 'camara' | 'mensajes';
  image: string;
  fallbackImage: string;
  alt: string;
  caption: string;
  guest: string;
  focus: readonly [number, number];
  glowHex: string;
  note?: string;
}

export function getSocialCategoryBundle(category: CelebrationCategoryId): CategorySocialBundle {
  const raw = CATEGORY_SOCIAL_DATA[category] ?? CATEGORY_SOCIAL_DATA.wedding;
  return {
    eventTitle: raw.eventTitle,
    frameTitle: raw.frameTitle,
    frameDate: raw.frameDate,
    dedication: raw.dedication,
    dedicationAuthor: raw.dedicationAuthor,
    photos: raw.seeds.map((seed, idx) => ({
      id: `${category}-social-${idx}`,
      image: `/images/${seed.file}.webp`,
      fallbackImage: `/images/${seed.file}.jpg`,
      alt: seed.alt,
      caption: seed.caption,
      guest: seed.guest.trim(),
      initials: seed.initials,
      timeAgo: seed.timeAgo,
      likes: seed.likes,
      focus: seed.focus,
    })),
  };
}

export function getSocialGallery(category: CelebrationCategoryId): SocialPanel[] {
  const bundle = getSocialCategoryBundle(category);
  const heroIndices = [0, 2, 4, 5, 6] as const;

  return SOCIAL_MOMENTS.map((moment, idx) => {
    const photo = bundle.photos[heroIndices[idx] ?? 0] ?? bundle.photos[0];
    return {
      id: moment.id,
      indexLabel: moment.indexLabel,
      momentTag: moment.momentTag,
      moment: moment.momentTag,
      title: `${moment.headline} ${moment.accentLine}`.trim(),
      headline: moment.headline,
      accentLine: moment.accentLine,
      message: moment.subline,
      tab: moment.tab,
      image: photo.image,
      fallbackImage: photo.fallbackImage,
      alt: photo.alt,
      caption: photo.caption,
      guest: photo.guest,
      focus: photo.focus,
      glowHex: moment.theme.glowHex,
      note: idx === 4 ? bundle.dedication : undefined,
    };
  });
}
