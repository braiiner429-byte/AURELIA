import { createDefaultInvitationConfig, type InvitationConfig, type TemplateId } from '@/types/template.types';
import { createDefaultPlayV2Config } from '@/features/play-v2/types';
import { CATEGORY_LIGHT_IDENTITIES } from '@/lib/luxuryLightTheme';
import { getShowcaseByPreset } from '@/features/templates/data/newCategoryTemplates';
import { BODA_VALERIA_INVITATION_GALLERY, BODA_VALERIA_PHOTOS } from './bodaValeriaMedia';
import { createDefaultSocialConfig, DEFAULT_CELEBRATION_MOMENTS } from '@/features/social/types';

export type DemoSlug =
  | 'boda-valeria-alejandro'
  | 'marble-signature'
  | 'xv-isabella'
  | 'cumpleanos-golden-night'
  | 'baby-shower-emma'
  | 'graduacion-valentina'
  | 'aurevia-business-summit-2027';
export type DemoStage = 'before' | 'during' | 'after';

export interface DemoTriviaQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  points: number;
}

export interface DemoSong {
  id: string;
  title: string;
  artist: string;
  votes: number;
  status: 'approved' | 'played' | 'pending';
  duelTag?: string;
}

export interface DemoGuestMessage {
  id: string;
  author: string;
  text: string;
  isExample: boolean;
  createdAt: string;
}

export interface DemoPhotoItem {
  id: string;
  title: string;
  author: string;
  tableName: string;
  dataUrl: string;
  isExample: boolean;
}

export interface DemoEventDefinition {
  slug: DemoSlug;
  templateId: TemplateId;
  recommendedPackageCode: 'essential' | 'memories' | 'experience' | 'signature';
  categoryLabel: string;
  headline: string;
  coupleOrHonoree: string;
  dateLabel: string;
  cityLabel: string;
  cardBg: string;
  cardText: string;
  cardAccent: string;
  heroSvgDataUri: string;
  coverPhotoUrl: string;
  config: InvitationConfig;
  exampleGuest: {
    groupName: string;
    authorizedQuota: number;
    members: string[];
    tableNumber: number;
    tableName: string;
    passCode: string;
  };
  tables: Array<{ id: string; name: string; color: string; basePoints: number; membersCount: number }>;
  trivia: DemoTriviaQuestion[];
  bingoMissions: string[];
  rafflePrizes: string[];
  songs: DemoSong[];
  qrStations: Array<{ id: string; order: number; title: string; clue: string; points: number }>;
  initialPhotos: DemoPhotoItem[];
  initialMessages: DemoGuestMessage[];
}

function escapeXml(str: string) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function makeEditorialArtwork(bg1: string, bg2: string, accent: string, monogram: string, subtitle: string) {
  const safeMono = escapeXml(monogram);
  const safeSub = escapeXml(subtitle);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
    <rect width="900" height="600" fill="url(#g)"/>
    <rect x="36" y="36" width="828" height="528" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.5"/>
    <circle cx="450" cy="270" r="118" fill="none" stroke="${accent}" stroke-opacity="0.6" stroke-width="1.5"/>
    <text x="450" y="285" text-anchor="middle" fill="${accent}" font-family="Georgia, serif" font-size="56" letter-spacing="8">${safeMono}</text>
    <text x="450" y="450" text-anchor="middle" fill="${accent}" fill-opacity="0.85" font-family="sans-serif" font-size="18" letter-spacing="6">${safeSub}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const WEDDING_TRIVIA = [
  {
    id: 'wt1',
    question: '¿En qué ciudad se comprometieron Valeria y Alejandro?',
    options: ['Cartagena', 'Medellín', 'Villa de Leyva', 'Bogotá'],
    correctIndex: 0,
    points: 100,
  },
  {
    id: 'wt2',
    question: '¿Cuál fue su primer viaje juntos?',
    options: ['Eje Cafetero', 'Santa Marta', 'San Andrés', 'Barichara'],
    correctIndex: 3,
    points: 120,
  },
  {
    id: 'wt3',
    question: '¿Qué canción eligieron para su primer baile?',
    options: ['Mi Bendición', 'Photograph', 'La Vida Entera', 'Perfect'],
    correctIndex: 0,
    points: 150,
  },
] satisfies Array<DemoTriviaQuestion & {
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}>;

export const DEMO_EVENTS: Record<DemoSlug, DemoEventDefinition> = {
  'boda-valeria-alejandro': {
    slug: 'boda-valeria-alejandro',
    templateId: 'luxury_classic',
    recommendedPackageCode: 'experience',
    categoryLabel: 'Boda · Luxury Classic',
    headline: 'Valeria & Alejandro',
    coupleOrHonoree: 'Valeria & Alejandro',
    dateLabel: '19 de diciembre de 2027 · Hacienda San Gabriel',
    cityLabel: 'Medellín, Colombia',
    cardBg: '#FAF8F3',
    cardText: '#202320',
    cardAccent: '#B99A61',
    heroSvgDataUri: makeEditorialArtwork('#FAF8F3', '#EDE5D8', '#826735', 'V & A', 'EDICIÓN MARFIL & ORO'),
    coverPhotoUrl: BODA_VALERIA_PHOTOS['01'].src,
    config: (() => {
      const cfg = createDefaultInvitationConfig('luxury_classic', {
        title: 'Valeria & Alejandro',
        subtitle: 'Nos casamos para celebrar una vida juntos',
        honorees: 'Valeria & Alejandro',
        stylePresetId: 'romantic_ivory',
        monogram: 'V & A',
        heroPhotoPath: BODA_VALERIA_PHOTOS['01'].src,
        galleryPhotos: BODA_VALERIA_INVITATION_GALLERY,
        eventType: 'wedding',
        eventDate: '2027-12-19T16:30:00-05:00',
        timezone: 'America/Bogota',
        location: {
          venueName: 'Hacienda San Gabriel',
          address: 'Km 5 Vía Las Palmas, Medellín',
          googleMapsUrl: 'https://maps.google.com',
          wazeUrl: 'https://waze.com',
        },
        dressCode: {
          title: 'Etiqueta Rigurosa',
          description: 'Traje oscuro y corbata; vestido largo de noche. Blanco reservado para la novia.',
          paletteNotes: 'Tonos tierra, oliva, champaña o negro.',
        },
        giftInfo: {
          title: 'Lluvia de Sobres',
          description: 'Tu presencia es nuestro mayor obsequio. Contaremos con cofre especial en la recepción.',
          note: 'Ejemplo demostrativo',
        },
        schedule: [
          { id: 'w1', time: '16:30', title: 'Ceremonia en Jardín', description: 'Votos al atardecer entre olivos.' },
          { id: 'w2', time: '18:00', title: 'Cóctel & Cuarteto', description: 'Brindis de bienvenida en terraza.' },
          { id: 'w3', time: '19:45', title: 'Cena & Primer Baile', description: 'Salón principal de cristal.' },
          { id: 'w4', time: '22:00', title: 'Hora Loca & Pista', description: 'Música en vivo y cabina interactiva.' },
        ],
      });
      const identity = CATEGORY_LIGHT_IDENTITIES.wedding;
      cfg.theme = {
        ...cfg.theme,
        primaryColor: identity.ink,
        secondaryColor: identity.softAccent,
        accentColor: identity.gold,
        backgroundColor: identity.bg,
        surfaceColor: identity.surface,
        textColor: identity.ink,
      };
      cfg.sections = cfg.sections.map((s) => ({ ...s, enabled: true }));
      cfg.social = {
        ...createDefaultSocialConfig({ enabled: true }),
        moments: DEFAULT_CELEBRATION_MOMENTS.map((m) =>
          m.id === 'homenajeados'
            ? {
                ...m,
                title: 'Foto con los novios',
                description: 'El retrato especial junto a Valeria y Alejandro.',
              }
            : m,
        ),
      };
      const play = createDefaultPlayV2Config(cfg.honorees, cfg.title, { enabled: true });
      cfg.playV2 = {
        ...play,
        trivia: {
          ...play.trivia,
          questions: WEDDING_TRIVIA.map(({ id, question, options, correctIndex }) => ({
            id,
            prompt: question,
            options,
            correctIndex,
            correctConfirmed: true,
          })),
        },
        dilemma: {
          ...play.dilemma,
          items: [
            {
              id: 'wedding-first-step',
              prompt: '¿Quién dio el primer paso?',
              optionALabel: 'Valeria',
              optionAPhotoUrl: '/images/editorial/wedding-moment-1.jpg',
              optionBLabel: 'Alejandro',
              optionBPhotoUrl: '/images/editorial/wedding-moment-2.jpg',
              officialIndex: 0,
              officialConfirmed: true,
              explanation: 'Valeria escribió el primer mensaje.',
            },
          ],
        },
        secretMessage: {
          ...play.secretMessage,
          phrase: 'Gracias por celebrar con nosotros',
          signature: 'Valeria & Alejandro',
        },
      };
      return cfg;
    })(),
    exampleGuest: {
      groupName: 'Familia Mendoza (Ejemplo)',
      authorizedQuota: 3,
      members: ['Camila Mendoza', 'Andrés Mendoza', 'Sofía Mendoza'],
      tableNumber: 3,
      tableName: 'Jardín de Olivos',
      passCode: 'DEMO-VYA-03',
    },
    tables: [
      { id: 't1', name: 'Mesa 1 · Novios & Padrinos', color: '#B99A61', basePoints: 420, membersCount: 8 },
      { id: 't2', name: 'Mesa 2 · Familia Gómez', color: '#193B32', basePoints: 360, membersCount: 8 },
      { id: 't3', name: 'Mesa 3 · Jardín de Olivos', color: '#826735', basePoints: 390, membersCount: 6 },
      { id: 't4', name: 'Mesa 4 · Amigos Universidad', color: '#202320', basePoints: 310, membersCount: 10 },
    ],
    trivia: WEDDING_TRIVIA,
    bingoMissions: [
      'Selfie con tu mesa',
      'El primer brindis',
      'Detalle floral del jardín',
      'Momento del primer baile',
      'Foto con los novios',
      'Sonrisa espontánea',
      'Mesa de postres',
      'Abrazo grupal',
      'Mejor paso en la pista',
    ],
    rafflePrizes: [
      'Botella de Vino Reserva Especial',
      'Bono Desayuno Brunch para Dos',
      'Recuerdo Editorial Enmarcado',
    ],
    songs: [
      { id: 'ws1', title: 'Bésame Mucho (Versión Jazz)', artist: 'Andrea Bocelli', votes: 18, status: 'played' },
      { id: 'ws2', title: 'La Bicicleta', artist: 'Carlos Vives & Shakira', votes: 24, status: 'approved', duelTag: 'Duelo Latino' },
      { id: 'ws3', title: 'Volví a Nacer', artist: 'Carlos Vives', votes: 19, status: 'approved', duelTag: 'Duelo Latino' },
      { id: 'ws4', title: 'September', artist: 'Earth, Wind & Fire', votes: 15, status: 'pending' },
    ],
    qrStations: [
      { id: 'wq1', order: 1, title: 'Arco de Ceremonia', clue: 'Junto al sendero de flores blancas', points: 100 },
      { id: 'wq2', order: 2, title: 'Barra de Cócteles', clue: 'Cerca de las copas de bienvenida', points: 120 },
      { id: 'wq3', order: 3, title: 'Rincón del Pastel', clue: 'En el salón principal junto al cofre', points: 150 },
    ],
    initialPhotos: [
      {
        id: 'wp1',
        title: 'Ceremonia al Atardecer (Ejemplo)',
        author: 'Mesa 1 · Padrinos',
        tableName: 'Mesa 1',
        dataUrl: makeEditorialArtwork('#FAF8F3', '#EDE5D8', '#193B32', 'V & A', 'ATMOSFERA DE BODA'),
        isExample: true,
      },
      {
        id: 'wp2',
        title: 'Brindis en la Terraza (Ejemplo)',
        author: 'Familia Mendoza',
        tableName: 'Mesa 3',
        dataUrl: makeEditorialArtwork('#193B32', '#0F251F', '#B99A61', 'BRINDIS', 'RECUERDO DEMO'),
        isExample: true,
      },
    ],
    initialMessages: [
      {
        id: 'wm1',
        author: 'Tía Claudia (Ejemplo)',
        text: 'Que el amor y la complicidad de hoy los acompañen en cada capítulo de su matrimonio.',
        isExample: true,
        createdAt: 'Ejemplo precargado',
      },
      {
        id: 'wm2',
        author: 'Mateo & Laura (Ejemplo)',
        text: '¡Qué alegría celebrar con ustedes en Medellín! Les deseamos una vida maravillosa.',
        isExample: true,
        createdAt: 'Ejemplo precargado',
      },
    ],
  },

  'xv-isabella': {
    slug: 'xv-isabella',
    templateId: 'royal_emerald',
    recommendedPackageCode: 'experience',
    categoryLabel: 'Mis XV Años · Royal Emerald',
    headline: 'Los XV de Isabella',
    coupleOrHonoree: 'Isabella Restrepo',
    dateLabel: '14 de Febrero · Palacio Esmeralda',
    cityLabel: 'Bogotá, Colombia',
    cardBg: '#193B32',
    cardText: '#FAF8F3',
    cardAccent: '#D4AF37',
    heroSvgDataUri: makeEditorialArtwork('#193B32', '#0F251F', '#D4AF37', 'XV · I', 'ROYAL EMERALD'),
    coverPhotoUrl: '/images/editorial/demo-xv-cover.jpg',
    config: (() => {
      const cfg = createDefaultInvitationConfig('royal_emerald', {
        title: 'Los XV de Isabella',
        subtitle: 'Una noche real entre esmeraldas y música',
        honorees: 'Isabella Restrepo',
        monogram: 'XV · I',
        heroPhotoPath: '/images/editorial/demo-xv-cover.jpg',
        eventType: 'quinceanera',
        eventDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 48).toISOString(),
        timezone: 'America/Bogota',
        location: {
          venueName: 'Pabellón Cristalino',
          address: 'Calle 93 #12-40, Bogotá',
          googleMapsUrl: 'https://maps.google.com',
          wazeUrl: 'https://waze.com',
        },
        dressCode: {
          title: 'Gala Juvenil',
          description: 'Vestimenta formal elegante. Reservamos el verde esmeralda para Isabella.',
          paletteNotes: 'Negro, champaña, plata o azul noche.',
        },
        giftInfo: {
          title: 'Cofre de Deseos',
          description: 'Tu compañía hace mágica esta noche; dispondremos de lluvia de sobres en la entrada.',
          note: 'Ejemplo demostrativo',
        },
        schedule: [
          { id: 'x1', time: '19:00', title: 'Alfombra Esmeralda', description: 'Recepción y estación de fotos.' },
          { id: 'x2', time: '20:15', title: 'Entrada Real & Vals', description: 'Protocolo familiar y brindis.' },
          { id: 'x3', time: '21:15', title: 'Cena & Show Sorpresa', description: 'Coreografía con damas y caballeros.' },
          { id: 'x4', time: '22:30', title: 'Neón & DJ en Vivo', description: 'Batalla de mesas y cabina musical.' },
        ],
      });
      cfg.sections = cfg.sections.map((s) => ({ ...s, enabled: true }));
      return cfg;
    })(),
    exampleGuest: {
      groupName: 'Sofía Ramírez & Amigas (Ejemplo)',
      authorizedQuota: 2,
      members: ['Sofía Ramírez', 'Luciana Torres'],
      tableNumber: 5,
      tableName: 'Pabellón Esmeralda',
      passCode: 'DEMO-XVIN-05',
    },
    tables: [
      { id: 'xt1', name: 'Mesa 1 · Familia Restrepo', color: '#193B32', basePoints: 340, membersCount: 8 },
      { id: 'xt2', name: 'Mesa 3 · Corte de Honor', color: '#D4AF37', basePoints: 480, membersCount: 10 },
      { id: 'xt3', name: 'Mesa 5 · Pabellón Esmeralda', color: '#235044', basePoints: 410, membersCount: 8 },
    ],
    trivia: [
      {
        id: 'xtq1',
        question: '¿Cuál es el deporte o hobby favorito de Isabella?',
        options: ['Danza contemporánea', 'Tenis', 'Fotografía', 'Natación'],
        correctIndex: 0,
        points: 100,
      },
      {
        id: 'xtq2',
        question: '¿Qué destino sueña conocer Isabella en su viaje de 15?',
        options: ['París', 'Tokio', 'Nueva York', 'Florencia'],
        correctIndex: 3,
        points: 130,
      },
    ],
    bingoMissions: [
      'Selfie con la quinceañera',
      'Foto en la alfombra esmeralda',
      'Brindis de amigas',
      'Momento del vals',
      'Mesa más animada',
      'Foto con antifaz o neón',
      'Decoración de flores',
      'Baile sorpresa',
      'Cierre con luces',
    ],
    rafflePrizes: [
      'Audífonos Inalámbricos Edición Gala',
      'Kit Polaroid Instantáneo',
      'Bono Experiencia Café & Postres',
    ],
    songs: [
      { id: 'xs1', title: 'Levitating', artist: 'Dua Lipa', votes: 31, status: 'approved', duelTag: 'Duelo Pop' },
      { id: 'xs2', title: 'TQG', artist: 'Karol G & Shakira', votes: 29, status: 'approved', duelTag: 'Duelo Pop' },
      { id: 'xs3', title: 'Tiempo de Vals', artist: 'Chayanne', votes: 14, status: 'played' },
    ],
    qrStations: [
      { id: 'xq1', order: 1, title: 'Marco Esmeralda', clue: 'En la zona de fotos de bienvenida', points: 100 },
      { id: 'xq2', order: 2, title: 'Estación de Mocktails', clue: 'Frente a la barra sin alcohol', points: 120 },
    ],
    initialPhotos: [
      {
        id: 'xp1',
        title: 'Alfombra Esmeralda (Ilustrativo)',
        author: 'Corte de Honor',
        tableName: 'Mesa 3',
        dataUrl: '/images/editorial/demo-xv-cover.jpg',
        isExample: true,
      },
      {
        id: 'xp2',
        title: 'Salón de Gala (Ilustrativo)',
        author: 'Familia Restrepo',
        tableName: 'Mesa 1',
        dataUrl: '/images/demo/xv-glam-gala.jpg',
        isExample: true,
      },
      {
        id: 'xp3',
        title: 'Retrato Real (Ilustrativo)',
        author: 'Invitados',
        tableName: 'Mesa 5',
        dataUrl: '/images/demo/xv-glam-portrait.jpg',
        isExample: true,
      },
      {
        id: 'xp4',
        title: 'Brindis de Honor (Ilustrativo)',
        author: 'Corte de Honor',
        tableName: 'Mesa 3',
        dataUrl: '/images/editorial/hero-celebration.jpg',
        isExample: true,
      },
      {
        id: 'xp5',
        title: 'Luces de Celebración (Ilustrativo)',
        author: 'Invitados',
        tableName: 'Mesa 2',
        dataUrl: '/images/demo/xv-glam-closing.jpg',
        isExample: true,
      },
      {
        id: 'xp6',
        title: 'Noche Esmeralda (Ilustrativo)',
        author: 'Invitados',
        tableName: 'Mesa 4',
        dataUrl: '/images/og/og-xv.jpg',
        isExample: true,
      },
    ],
    initialMessages: [
      {
        id: 'xm1',
        author: 'Abuelita Carmen (Ejemplo)',
        text: 'Verte brillar hoy llena de orgullo a toda la familia. ¡Felices 15 años, mi princesa!',
        isExample: true,
        createdAt: 'Ejemplo precargado',
      },
    ],
  },

  'cumpleanos-golden-night': {
    slug: 'cumpleanos-golden-night',
    templateId: 'golden_night',
    recommendedPackageCode: 'experience',
    categoryLabel: 'Cumpleaños VIP · Golden Night',
    headline: 'Celebración Golden Night',
    coupleOrHonoree: 'Mateo Valencia · 40 Años',
    dateLabel: '28 de Marzo · Sky Lounge 40',
    cityLabel: 'Cartagena, Colombia',
    cardBg: '#0C0E12',
    cardText: '#F5F2EB',
    cardAccent: '#D4AF37',
    heroSvgDataUri: makeEditorialArtwork('#0C0E12', '#161922', '#D4AF37', '40 · MV', 'GOLDEN NIGHT VIP'),
    coverPhotoUrl: '/images/editorial/demo-birthday-cover.jpg',
    config: (() => {
      const cfg = createDefaultInvitationConfig('golden_night', {
        title: 'Celebración Golden Night',
        subtitle: 'Cuatro décadas de historia, música y brindis',
        honorees: 'Mateo Valencia · 40 Años',
        monogram: '40 · MV',
        heroPhotoPath: '/images/editorial/demo-birthday-cover.jpg',
        eventType: 'birthday_vip',
        eventDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60).toISOString(),
        timezone: 'America/Bogota',
        location: {
          venueName: 'Sky Lounge Rooftop',
          address: 'Centro Histórico, Cartagena',
          googleMapsUrl: 'https://maps.google.com',
          wazeUrl: 'https://waze.com',
        },
        dressCode: {
          title: 'Black Tie / Dorado',
          description: 'Atuendo negro total con acentos dorados o metálicos.',
          paletteNotes: 'Negro, grafito y oro.',
        },
        giftInfo: {
          title: 'Detalle de Cumpleaños',
          description: 'Tu presencia en la pista es el mejor regalo de esta noche.',
          note: 'Ejemplo demostrativo',
        },
        schedule: [
          { id: 'c1', time: '20:00', title: 'Recepción Rooftop', description: 'Coctelería de autor con vista al mar.' },
          { id: 'c2', time: '21:30', title: 'Brindis de los 40', description: 'Palabras y copa de champaña.' },
          { id: 'c3', time: '22:30', title: 'DJ Set & Trivia VIP', description: 'Clásicos de los 90s y 2000s.' },
        ],
      });
      cfg.sections = cfg.sections.map((s) => ({ ...s, enabled: true }));
      return cfg;
    })(),
    exampleGuest: {
      groupName: 'Invitado VIP · Sala Lounge (Ejemplo)',
      authorizedQuota: 2,
      members: ['Daniela Pardo', 'Julián Castro'],
      tableNumber: 1,
      tableName: 'VIP Lounge',
      passCode: 'DEMO-GN40-01',
    },
    tables: [
      { id: 'ct1', name: 'Mesa 1 · VIP Lounge', color: '#D4AF37', basePoints: 520, membersCount: 6 },
      { id: 'ct2', name: 'Mesa 2 · Socios & Amigos', color: '#252A34', basePoints: 460, membersCount: 8 },
    ],
    trivia: [
      {
        id: 'ctq1',
        question: '¿En qué año nació Mateo?',
        options: ['1985', '1986', '1987', '1984'],
        correctIndex: 1,
        points: 100,
      },
      {
        id: 'ctq2',
        question: '¿Cuál es su género musical favorito para cerrar la noche?',
        options: ['Rock en Español', 'Salsa Clásica', 'Deep House', 'Vallenato'],
        correctIndex: 1,
        points: 150,
      },
    ],
    bingoMissions: [
      'Selfie con el festejado',
      'Vista nocturna del rooftop',
      'Cóctel dorado',
      'Brindis VIP',
      'Outfit Black & Gold',
      'Foto en la cabina DJ',
      'Risa del recuerdo',
      'Grupo de amigos',
      'Último brindis',
    ],
    rafflePrizes: [
      'Botella Single Malt Edición Aniversario',
      'Cena Degustación para Dos',
    ],
    songs: [
      { id: 'cs1', title: 'De Música Ligera', artist: 'Soda Stereo', votes: 27, status: 'approved', duelTag: 'Duelo Clásicos' },
      { id: 'cs2', title: 'Idilio', artist: 'Willie Colón', votes: 25, status: 'approved', duelTag: 'Duelo Clásicos' },
      { id: 'cs3', title: 'Blinding Lights', artist: 'The Weeknd', votes: 14, status: 'played' },
    ],
    qrStations: [
      { id: 'cq1', order: 1, title: 'Terraza Mirador', clue: 'Frente a la muralla iluminada', points: 120 },
      { id: 'cq2', order: 2, title: 'Cabina de Vinilos', clue: 'A un costado del DJ', points: 150 },
    ],
    initialPhotos: [
      {
        id: 'cp1',
        title: 'Vista Golden Night (Ejemplo)',
        author: 'VIP Lounge',
        tableName: 'Mesa 1',
        dataUrl: makeEditorialArtwork('#0C0E12', '#161922', '#D4AF37', '40 VIP', 'NOCHE DORADA'),
        isExample: true,
      },
    ],
    initialMessages: [
      {
        id: 'cm1',
        author: 'Equipo de Amigos (Ejemplo)',
        text: '¡Por 40 años más llenos de viajes, proyectos y grandes celebraciones juntos!',
        isExample: true,
        createdAt: 'Ejemplo precargado',
      },
    ],
  },
  'baby-shower-emma': (() => {
    const showcase = getShowcaseByPreset('sweet_bloom')!;
    return {
      slug: 'baby-shower-emma',
      templateId: showcase.config.templateId,
      recommendedPackageCode: 'memories',
      categoryLabel: 'Baby Shower · Sweet Bloom',
      headline: showcase.config.title,
      coupleOrHonoree: showcase.config.honorees,
      dateLabel: 'Sábado · 3:00 PM · Jardín La Toscana',
      cityLabel: 'Medellín, Colombia',
      cardBg: showcase.config.theme.backgroundColor,
      cardText: showcase.config.theme.textColor,
      cardAccent: showcase.config.theme.accentColor,
      heroSvgDataUri: makeEditorialArtwork('#FAF4EE', '#F3E4E6', '#8E9E8B', 'E · M', 'SWEET BLOOM · BABY SHOWER'),
      coverPhotoUrl: showcase.coverUrl,
      config: showcase.config,
      exampleGuest: {
        groupName: 'Familia Restrepo (Ejemplo)',
        authorizedQuota: 3,
        members: ['Lucía Restrepo', 'Martín Restrepo', 'Ana Restrepo'],
        tableNumber: 2,
        tableName: 'Rincón de Flores',
        passCode: 'DEMO-EMMA-02',
      },
      tables: [
        { id: 'bst1', name: 'Mesa 1 · Futuros Papás & Abuelos', color: '#E2A3B0', basePoints: 260, membersCount: 6 },
        { id: 'bst2', name: 'Mesa 2 · Rincón de Flores', color: '#8E9E8B', basePoints: 240, membersCount: 6 },
      ],
      trivia: [
        {
          id: 'bstq1',
          question: '¿Cómo eligieron Camila y Andrés el nombre de Emma?',
          options: ['Por un viaje especial', 'Tradición familiar', 'Les encantó su significado', 'Sugerencia de la abuela'],
          correctIndex: 2,
          points: 100,
        },
        {
          id: 'bstq2',
          question: '¿Cuál es el color favorito para la habitación de Emma?',
          options: ['Rosa empolvado y salvia', 'Amarillo brillante', 'Azul eléctrico', 'Gris oscuro'],
          correctIndex: 0,
          points: 120,
        },
      ],
      bingoMissions: [
        'Selfie con los futuros papás',
        'Detalle floral de la mesa',
        'Body pintado con dedicatoria',
        'Foto en la estación dulce',
        'Sonrisa de abuelos felices',
        'Brindis sin alcohol',
        'Mensaje escrito para Emma',
        'Foto grupal del recuerdo',
        'Regalo envuelto con lazo',
      ],
      rafflePrizes: [
        'Canasta Gourmet Floral',
        'Velas Aromáticas Botánicas',
      ],
      songs: [
        { id: 'bss1', title: 'What a Wonderful World', artist: 'Louis Armstrong', votes: 22, status: 'approved' },
        { id: 'bss2', title: 'Isn\'t She Lovely', artist: 'Stevie Wonder', votes: 26, status: 'approved' },
      ],
      qrStations: [
        { id: 'bsq1', order: 1, title: 'Mesa de Bodys', clue: 'Junto a los pinceles pastel', points: 100 },
      ],
      initialPhotos: [
        {
          id: 'bsp1',
          title: 'Bienvenida de Emma (Ejemplo)',
          author: 'Camila & Andrés',
          tableName: 'Mesa 1',
          dataUrl: showcase.coverUrl,
          isExample: true,
        },
        {
          id: 'bsp2',
          title: 'Detalles de la Tarde (Ejemplo)',
          author: 'Tía Sofía',
          tableName: 'Mesa 2',
          dataUrl: makeEditorialArtwork('#FAF4EE', '#EFE6DE', '#8E9E8B', 'EMMA', 'DULCE ESPERA'),
          isExample: true,
        },
      ],
      initialMessages: [
        {
          id: 'bsm1',
          author: 'Abuela Elena (Ejemplo)',
          text: 'Emma llega a un hogar lleno de amor, paciencia y alegría infinita. ¡Ya queremos abrazarte!',
          isExample: true,
          createdAt: 'Ejemplo precargado',
        },
      ],
    };
  })(),
  'graduacion-valentina': (() => {
    const showcase = getShowcaseByPreset('golden_achievement')!;
    return {
      slug: 'graduacion-valentina',
      templateId: showcase.config.templateId,
      recommendedPackageCode: 'experience',
      categoryLabel: 'Graduaciones · Golden Achievement',
      headline: showcase.config.title,
      coupleOrHonoree: showcase.config.honorees,
      dateLabel: 'Viernes · 7:00 PM · Grand Ballroom',
      cityLabel: 'Bogotá, Colombia',
      cardBg: showcase.config.theme.backgroundColor,
      cardText: showcase.config.theme.textColor,
      cardAccent: showcase.config.theme.accentColor,
      heroSvgDataUri: makeEditorialArtwork('#0D0E12', '#171920', '#D4AF37', 'V · 27', 'GOLDEN ACHIEVEMENT'),
      coverPhotoUrl: showcase.coverUrl,
      config: showcase.config,
      exampleGuest: {
        groupName: 'Familia Gómez & Amigos (Ejemplo)',
        authorizedQuota: 4,
        members: ['Carlos Gómez', 'Marta Ríos', 'Valeria Gómez', 'Mateo Silva'],
        tableNumber: 1,
        tableName: 'Mesa de Honor · Promoción 2027',
        passCode: 'DEMO-GRAD-01',
      },
      tables: [
        { id: 'grt1', name: 'Mesa 1 · Familia Gómez', color: '#D4AF37', basePoints: 490, membersCount: 8 },
        { id: 'grt2', name: 'Mesa 2 · Taller Arquitectura', color: '#242733', basePoints: 440, membersCount: 10 },
        { id: 'grt3', name: 'Mesa 3 · Mejores Amigos', color: '#826735', basePoints: 395, membersCount: 8 },
      ],
      trivia: [
        {
          id: 'grq1',
          question: '¿Cuál fue la mención honorífica del proyecto de grado de Valentina?',
          options: ['Suma Cum Laude', 'Mención Especial', 'Tesis Laureada', 'Premio Diseño'],
          correctIndex: 0,
          points: 120,
        },
        {
          id: 'grq2',
          question: '¿En qué universidad culminó su carrera profesional?',
          options: ['Universidad de los Andes', 'Universidad Nacional', 'Universidad Javeriana', 'Universidad EAFIT'],
          correctIndex: 0,
          points: 100,
        },
      ],
      bingoMissions: [
        'Selfie con la graduada',
        'Foto con toga o diploma',
        'Brindis de promoción',
        'Foto en la alfombra dorada',
        'Sonrisa con padres orgullosos',
        'Mesa más animada',
        'Paso épico en la pista',
        'Detalle dorado de gala',
        'Último brindis de la noche',
      ],
      rafflePrizes: [
        'Botella de Champaña Edición Gala',
        'Sesión Fotográfica Editorial',
        'Bono Cena Celebración',
      ],
      songs: [
        { id: 'grs1', title: 'Viva La Vida', artist: 'Coldplay', votes: 34, status: 'approved', duelTag: 'Duelo Celebración' },
        { id: 'grs2', title: 'Don\'t Stop Me Now', artist: 'Queen', votes: 31, status: 'approved', duelTag: 'Duelo Celebración' },
        { id: 'grs3', title: 'We Are the Champions', artist: 'Queen', votes: 22, status: 'played' },
      ],
      qrStations: [
        { id: 'grqr1', order: 1, title: 'Muro de Títulos', clue: 'Junto a la entrada del salón dorado', points: 120 },
        { id: 'grqr2', order: 2, title: 'Cabina 360°', clue: 'A un costado de la pista central', points: 150 },
      ],
      initialPhotos: [
        {
          id: 'grp1',
          title: 'Retrato Oficial de Grado (Ejemplo)',
          author: 'Valentina Gómez',
          tableName: 'Mesa 1',
          dataUrl: showcase.coverUrl,
          isExample: true,
        },
        {
          id: 'grp2',
          title: 'Gala Promoción 2027 (Ejemplo)',
          author: 'Taller Arquitectura',
          tableName: 'Mesa 2',
          dataUrl: makeEditorialArtwork('#0D0E12', '#171920', '#D4AF37', 'SUMA CUM LAUDE', 'PROMOCIÓN 2027'),
          isExample: true,
        },
      ],
      initialMessages: [
        {
          id: 'grm1',
          author: 'Carlos & Marta · Padres (Ejemplo)',
          text: 'Verte alcanzar este título nos llena el alma de orgullo. ¡El mundo espera todo tu talento!',
          isExample: true,
          createdAt: 'Ejemplo precargado',
        },
      ],
    };
  })(),
  'aurevia-business-summit-2027': (() => {
    const showcase = getShowcaseByPreset('executive_black')!;
    return {
      slug: 'aurevia-business-summit-2027',
      templateId: showcase.config.templateId,
      recommendedPackageCode: 'experience',
      categoryLabel: 'Corporativo · Executive Black',
      headline: showcase.config.title,
      coupleOrHonoree: showcase.config.honorees,
      dateLabel: 'Jueves · 8:30 AM · Ágora Bogotá',
      cityLabel: 'Bogotá, Colombia',
      cardBg: showcase.config.theme.backgroundColor,
      cardText: showcase.config.theme.textColor,
      cardAccent: showcase.config.theme.accentColor,
      heroSvgDataUri: makeEditorialArtwork('#101215', '#191C22', '#C9A86A', 'ABS · 27', 'EXECUTIVE SUMMIT'),
      coverPhotoUrl: showcase.coverUrl,
      config: showcase.config,
      exampleGuest: {
        groupName: 'Credencial VIP · Dirección Ejecutiva (Ejemplo)',
        authorizedQuota: 2,
        members: ['Carolina Vélez', 'Andrés Sarmiento'],
        tableNumber: 1,
        tableName: 'Zona Ejecutiva A',
        passCode: 'CORP-VIP-01',
      },
      tables: [
        { id: 'cpt1', name: 'Mesa 1 · Directivos & Speakers', color: '#C9A86A', basePoints: 510, membersCount: 8 },
        { id: 'cpt2', name: 'Mesa 2 · Aliados Estratégicos', color: '#191C22', basePoints: 470, membersCount: 10 },
        { id: 'cpt3', name: 'Mesa 3 · Innovación & Producto', color: '#3A4252', basePoints: 430, membersCount: 8 },
      ],
      trivia: [
        {
          id: 'cpq1',
          question: '¿Cuál es el eje central de Aurevia Business Summit 2027?',
          options: [
            'Liderazgo, innovación y experiencia',
            'Exclusivamente manufactura',
            'Feria gastronómica',
            'Torneo deportivo',
          ],
          correctIndex: 0,
          points: 100,
        },
        {
          id: 'cpq2',
          question: '¿Qué herramienta permite registrar la asistencia empresarial sin filas?',
          options: ['Lista impresa', 'Credencial QR en vivo', 'Llamada telefónica', 'Correo manual'],
          correctIndex: 1,
          points: 120,
        },
      ],
      bingoMissions: [
        'Networking con un speaker',
        'Foto en el escenario principal',
        'Café de bienvenida',
        'Escaneo de credencial QR',
        'Foto con aliados estratégicos',
        'Nota clave del Keynote',
        'Mesa de innovación',
        'Brindis de cierre ejecutivo',
        'Foto del equipo directivo',
      ],
      rafflePrizes: [
        'Pase VIP Summit Internacional',
        'Consultoría Estratégica Ejecutiva',
      ],
      songs: [
        { id: 'cps1', title: 'Midnight City (Instrumental Lounge)', artist: 'Executive Sessions', votes: 19, status: 'approved' },
        { id: 'cps2', title: 'Golden Hour Ambient', artist: 'Summit Collective', votes: 17, status: 'played' },
      ],
      qrStations: [
        { id: 'cpqr1', order: 1, title: 'Stand Grupo Altura', clue: 'Junto al lobby de acreditación', points: 100 },
        { id: 'cpqr2', order: 2, title: 'Zona CloudLatam', clue: 'Frente al auditorio principal', points: 150 },
      ],
      initialPhotos: [
        {
          id: 'cpp1',
          title: 'Keynote en Escenario Principal (Ejemplo)',
          author: 'Comité Organizador',
          tableName: 'Mesa 1',
          dataUrl: showcase.coverUrl,
          isExample: true,
        },
        {
          id: 'cpp2',
          title: 'Espacio de Networking (Ejemplo)',
          author: 'Aliados Summit',
          tableName: 'Mesa 2',
          dataUrl: makeEditorialArtwork('#101215', '#191C22', '#C9A86A', 'EXECUTIVE', 'BUSINESS SUMMIT 2027'),
          isExample: true,
        },
      ],
      initialMessages: [
        {
          id: 'cpm1',
          author: 'Dirección General · Grupo Altura (Ejemplo)',
          text: 'Una experiencia digital impecable que elevó la imagen y la organización de nuestro encuentro anual.',
          isExample: true,
          createdAt: 'Ejemplo precargado',
        },
      ],
    };
  })(),
  'marble-signature': (() => {
    const baseWedding = createDefaultInvitationConfig('luxury_classic', {
      title: 'Nuestra Boda',
      subtitle: 'Nos casamos para celebrar el comienzo de nuestra historia juntos',
      honorees: 'Valeria & Alejandro',
      monogram: 'V & A',
      eventType: 'wedding',
      eventDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60).toISOString(),
      timezone: 'America/Bogota',
      heroPhotoPath: '/images/editorial/demo-wedding-cover.webp',
      galleryPhotos: [
        { id: 'ms-1', storagePath: '/images/editorial/demo-wedding-cover.webp', caption: 'El comienzo de nuestra historia' },
        { id: 'ms-2', storagePath: '/images/editorial/wedding-moment-1.webp', caption: 'La ceremonia' },
        { id: 'ms-3', storagePath: '/images/editorial/wedding-moment-2.webp', caption: 'El primer baile' },
        { id: 'ms-4', storagePath: '/images/editorial/hero-celebration.webp', caption: 'Brindis bajo las luces' },
      ],
      location: {
        venueName: 'Hacienda San Rafael · Jardín Principal',
        address: 'Vía Las Palmas Km 7, Medellín, Colombia',
        googleMapsUrl: 'https://maps.google.com/?q=Medellin+Colombia',
        wazeUrl: 'https://waze.com/ul?ll=6.2442,-75.5812&navigate=yes',
      },
      ceremonyLocation: {
        enabled: true,
        title: 'Ceremonia Religiosa',
        timeLabel: '4:30 PM',
        venueName: 'Capilla Santa María de los Ángeles',
        address: 'Calle 10 Sur # 42-20, El Poblado, Medellín',
        googleMapsUrl: 'https://maps.google.com/?q=Medellin+Colombia',
        wazeUrl: 'https://waze.com/ul?ll=6.2088,-75.5681&navigate=yes',
      },
      familySection: {
        enabled: true,
        parentsTitle: 'Con la bendición de nuestros padres',
        parentsNames: 'Carlos Morales & Elena Restrepo · Jorge Herrera & Sofía Arango',
        godparentsTitle: 'Nuestros Padrinos',
        godparentsNames: 'Andrés Salcedo & Camila Mejía',
      },
    });
    baseWedding.stylePresetId = 'marble_signature';
    baseWedding.theme = {
      ...baseWedding.theme,
      primaryColor: '#5B4938',
      secondaryColor: '#EFE4D2',
      accentColor: '#C5A059',
      backgroundColor: '#FCF9F2',
      surfaceColor: '#FFFFFF',
      textColor: '#4A3C2E',
    };
    baseWedding.motion = {
      ...(baseWedding.motion ?? {
        introFirstVisitOnly: false,
        introDurationMs: 2600,
        introHeadline: 'Valeria & Alejandro',
        titleReveal: 'fade',
        photoMotion: 'ken_burns',
        particlesEnabled: true,
        particlesDensity: 'medium',
        particlesType: 'golden_dust',
        lightingEffect: 'ambient_glow',
        lightingIntensity: 'soft',
        lightingColor: '#C5A059',
        sectionTransition: 'fade',
        buttonAnimation: 'lift',
        confettiEnabled: true,
        parallaxEnabled: false,
      }),
      introType: 'envelope_seal',
      introFirstVisitOnly: false,
      introDurationMs: 2600,
      introHeadline: 'Valeria & Alejandro',
    };
    baseWedding.sections = baseWedding.sections.map((s) => ({ ...s, enabled: true }));
    const play = createDefaultPlayV2Config(baseWedding.honorees, baseWedding.title, { enabled: true });
    baseWedding.playV2 = {
      ...play,
      trivia: {
        ...play.trivia,
        questions: WEDDING_TRIVIA.map(({ id, question, options, correctIndex }) => ({
          id,
          prompt: question,
          options,
          correctIndex,
          correctConfirmed: true,
        })),
      },
      secretMessage: {
        ...play.secretMessage,
        phrase: 'Gracias por celebrar con nosotros',
        signature: 'Valeria & Alejandro',
      },
    };
    return {
      slug: 'marble-signature',
      templateId: 'luxury_classic',
      recommendedPackageCode: 'experience',
      categoryLabel: 'Boda · Colección Marble Signature',
      headline: 'Valeria & Alejandro · Marble Signature',
      coupleOrHonoree: 'Valeria & Alejandro',
      dateLabel: 'Sábado 19 de Diciembre · 4:30 PM',
      cityLabel: 'Hacienda San Rafael · Medellín',
      cardBg: '#FCF9F2',
      cardText: '#4A3C2E',
      cardAccent: '#C5A059',
      heroSvgDataUri: makeEditorialArtwork('#FCF9F2', '#EFE4D2', '#C5A059', 'V & A', 'MARBLE SIGNATURE'),
      coverPhotoUrl: '/images/editorial/demo-wedding-cover.webp',
      config: baseWedding,
      exampleGuest: {
        groupName: 'Familia Mendoza (Ejemplo)',
        authorizedQuota: 3,
        members: ['Camila Mendoza', 'Andrés Mendoza', 'Sofía Mendoza'],
        tableNumber: 3,
        tableName: 'Jardín de Olivos',
        passCode: 'DEMO-MS-03',
      },
      tables: [
        { id: 'mst1', name: 'Mesa 1 · Novios & Padrinos', color: '#C5A059', basePoints: 420, membersCount: 8 },
        { id: 'mst2', name: 'Mesa 2 · Familia Gómez', color: '#5B4938', basePoints: 360, membersCount: 8 },
        { id: 'mst3', name: 'Mesa 3 · Jardín de Olivos', color: '#826735', basePoints: 390, membersCount: 6 },
      ],
      trivia: WEDDING_TRIVIA,
      bingoMissions: [
        'Selfie con tu mesa',
        'El primer brindis',
        'Detalle floral del jardín',
        'Momento del primer baile',
        'Foto con los novios',
        'Sonrisa espontánea',
      ],
      rafflePrizes: ['Botella de Vino Reserva Especial', 'Recuerdo Editorial Enmarcado'],
      songs: [
        { id: 'mss1', title: 'Mi Bendición', artist: 'Juan Luis Guerra', votes: 24, status: 'approved' },
        { id: 'mss2', title: 'Perfect', artist: 'Ed Sheeran', votes: 19, status: 'played' },
      ],
      qrStations: [
        { id: 'msqr1', order: 1, title: 'Arco Floral', clue: 'En la entrada del jardín', points: 100 },
        { id: 'msqr2', order: 2, title: 'Mesa de Brindis', clue: 'Junto al salón principal', points: 120 },
      ],
      initialPhotos: [
        {
          id: 'msp1',
          title: 'La ceremonia (Ejemplo)',
          author: 'Familia Mendoza',
          tableName: 'Mesa 3',
          dataUrl: '/images/editorial/wedding-moment-1.webp',
          isExample: true,
        },
        {
          id: 'msp2',
          title: 'El primer baile (Ejemplo)',
          author: 'Camila & Andrés',
          tableName: 'Mesa 1',
          dataUrl: '/images/editorial/wedding-moment-2.webp',
          isExample: true,
        },
      ],
      initialMessages: [
        {
          id: 'msm1',
          author: 'Familia Mendoza (Ejemplo)',
          text: '¡Qué emoción acompañarlos en este capítulo tan especial! Les deseamos una vida llena de luz.',
          isExample: true,
          createdAt: 'Ejemplo precargado',
        },
      ],
    };
  })(),
};

export const DEMO_EVENTS_LIST = Object.values(DEMO_EVENTS);
