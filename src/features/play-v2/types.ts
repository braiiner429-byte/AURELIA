import { z } from 'zod';
import type { StylePresetId } from '@/lib/stylePresets';

export type PlayV2GameKey = 'trivia' | 'dilemma' | 'four_moments' | 'secret_message';

export type PlayV2MissionKey = 'protagonist' | 'my_people' | 'new_connection' | 'hora_loca';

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

export interface PlayV2DemoProfile {
  presetId: StylePresetId;
  label: string;
  occasionTag: string;
  eventTitle: string;
  honorees: string;
  monogram: string;
  eventDateLabel: string;
  heroImageUrl: string;
}

export const PLAY_V2_DEMO_PROFILES: Record<string, PlayV2DemoProfile> = {
  royal_emerald: {
    presetId: 'royal_emerald',
    label: 'Royal Emerald · XV Años',
    occasionTag: 'Gala de XV Años',
    eventTitle: 'XV de Isabella',
    honorees: 'Isabella Restrepo',
    monogram: 'I · R',
    eventDateLabel: 'Sábado · Noche de Gala',
    heroImageUrl: '/images/editorial/demo-xv-cover.jpg',
  },
  romantic_ivory: {
    presetId: 'romantic_ivory',
    label: 'Luxury Classic · Boda',
    occasionTag: 'Celebración Nupcial',
    eventTitle: 'Valeria & Alejandro',
    honorees: 'Valeria & Alejandro',
    monogram: 'V&A',
    eventDateLabel: 'Hacienda Santa Bárbara',
    heroImageUrl: '/images/editorial/demo-wedding-cover.jpg',
  },
  golden_night: {
    presetId: 'golden_night',
    label: 'Golden Night · Gala Nocturna',
    occasionTag: 'Celebración Nocturna VIP',
    eventTitle: 'Gala Golden Night',
    honorees: 'Sebastián Montoya',
    monogram: 'S · M',
    eventDateLabel: 'Edición Especial · Medianoche',
    heroImageUrl: '/images/editorial/demo-birthday-cover.jpg',
  },
  executive_black: {
    presetId: 'executive_black',
    label: 'Executive Black · Corporativo',
    occasionTag: 'Gala Anual',
    eventTitle: 'Aurevia Summit',
    honorees: 'Consejo Directivo',
    monogram: 'A · S',
    eventDateLabel: 'Cena de Reconocimiento',
    heroImageUrl: '/images/editorial/corporate-cover.jpg',
  },
  sweet_bloom: {
    presetId: 'sweet_bloom',
    label: 'Sweet Bloom · Baby Shower',
    occasionTag: 'Dulce Bienvenida',
    eventTitle: 'Bienvenida Emma',
    honorees: 'Emma & Familia',
    monogram: 'E',
    eventDateLabel: 'Jardín de Primavera',
    heroImageUrl: '/images/editorial/baby-shower-cover.jpg',
  },
  golden_achievement: {
    presetId: 'golden_achievement',
    label: 'Golden Achievement · Grado',
    occasionTag: 'Gala de Graduación',
    eventTitle: 'Grado de Valentina',
    honorees: 'Valentina Gómez',
    monogram: 'V · G',
    eventDateLabel: 'Promoción de Honor',
    heroImageUrl: '/images/editorial/graduation-cover.jpg',
  },
};

export type PlayV2PreparationStatus =
  | 'draft'
  | 'pending_review'
  | 'ready'
  | 'in_celebration'
  | 'finished';

export type PlayV2MissionIconKey =
  | 'crown'
  | 'users'
  | 'sparkles'
  | 'party'
  | 'heart'
  | 'camera';

export interface PlayV2TriviaQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  /** Falso en preguntas nuevas o importadas hasta que el organizador/cliente marque explícitamente la respuesta oficial */
  correctConfirmed?: boolean;
}

export interface PlayV2DilemmaItem {
  id: string;
  prompt: string;
  optionALabel: string;
  optionAPhotoUrl?: string;
  optionBLabel: string;
  optionBPhotoUrl?: string;
  officialIndex: 0 | 1;
  officialConfirmed?: boolean;
  explanation?: string;
}

export interface PlayV2PhotoMission {
  key: PlayV2MissionKey;
  title: string;
  description: string;
  guestInstructions?: string;
  iconKey?: PlayV2MissionIconKey;
  frameStyleId?: string;
  lockedUntilHoraLoca: boolean;
}

export interface PlayV2PrizeTier {
  rank: 1 | 2 | 3;
  label: string;
  prizeTitle: string;
  imageUrl?: string;
  claimInstructions?: string;
}

export interface PlayV2VisualOverride {
  useInvitationTheme: boolean;
  stylePresetId?: StylePresetId;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  surfaceColor?: string;
  textColor?: string;
  monogram?: string;
  fontHeading?: string;
  fontBody?: string;
}

export const playV2ConfigSchema = z.object({
  enabled: z.boolean().default(false),
  standaloneMode: z.boolean().default(false),
  preparationStatus: z
    .enum(['draft', 'pending_review', 'ready', 'in_celebration', 'finished'])
    .default('draft'),
  autoUnlockEnabled: z.boolean().default(true),
  unlockIntervalMinutes: z.coerce.number().int().min(1).max(180).default(45),
  scheduledStartIso: z.string().optional(),
  scheduledCloseIso: z.string().optional(),
  animationsEnabled: z.boolean().default(true),
  gameOrder: z
    .array(z.enum(['trivia', 'dilemma', 'four_moments', 'secret_message']))
    .length(4)
    .default(['trivia', 'dilemma', 'four_moments', 'secret_message']),
  trivia: z.object({
    questionSeconds: z.coerce.number().int().min(10).max(60).default(20),
    finalQuestionSeconds: z.coerce.number().int().min(15).max(90).default(30),
    autoAdvance: z.boolean().default(true),
    allowTableMode: z.boolean().default(true),
    questions: z.array(
      z.object({
        id: z.string(),
        prompt: z.string(),
        options: z.tuple([z.string(), z.string(), z.string(), z.string()]),
        correctIndex: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
        correctConfirmed: z.boolean().optional(),
      }),
    ),
  }),
  dilemma: z.object({
    roundSeconds: z.coerce.number().int().min(10).max(45).default(15),
    autoAdvance: z.boolean().default(true),
    items: z.array(
      z.object({
        id: z.string(),
        prompt: z.string(),
        optionALabel: z.string(),
        optionAPhotoUrl: z.string().optional(),
        optionBLabel: z.string(),
        optionBPhotoUrl: z.string().optional(),
        officialIndex: z.union([z.literal(0), z.literal(1)]),
        officialConfirmed: z.boolean().optional(),
        explanation: z.string().optional(),
      }),
    ),
  }),
  fourMoments: z.object({
    hasHoraLoca: z.boolean().default(true),
    equivalentTitle: z.string().default('Momento Sorpresa de Cierre'),
    allowedFrameIds: z.array(z.string()).default([]),
    collageSettings: z
      .object({
        defaultFormat: z.enum(['square_1080', 'story_1080_1920']).default('story_1080_1920'),
        showEventTitle: z.boolean().default(true),
        showDate: z.boolean().default(true),
        showMonogram: z.boolean().default(true),
      })
      .optional(),
    missions: z.array(
      z.object({
        key: z.enum(['protagonist', 'my_people', 'new_connection', 'hora_loca']),
        title: z.string(),
        description: z.string(),
        guestInstructions: z.string().optional(),
        iconKey: z
          .enum(['crown', 'users', 'sparkles', 'party', 'heart', 'camera'])
          .optional(),
        frameStyleId: z.string().optional(),
        lockedUntilHoraLoca: z.boolean(),
      }),
    ),
  }),
  secretMessage: z.object({
    phrase: z.string(),
    scrambledTokens: z
      .array(
        z.object({
          id: z.string(),
          word: z.string(),
        }),
      )
      .optional(),
    signature: z.string().default('Con todo nuestro cariño'),
    durationSeconds: z.coerce.number().int().min(15).max(120).default(45),
    cinematicStyle: z
      .enum(['wax_envelope', 'royal_parchment', 'minimal_card'])
      .default('wax_envelope'),
    monogramOverride: z.string().optional(),
    soundEnabled: z.boolean().default(true),
  }),
  podiumPrizesCount: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(3),
  prizes: z.array(
    z.object({
      rank: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      label: z.string(),
      prizeTitle: z.string(),
      imageUrl: z.string().optional(),
      claimInstructions: z.string().optional(),
    }),
  ),
  soundEffectsEnabled: z.boolean().default(true),
  accessControl: z
    .object({
      clientToken: z.string().default('cl-aurevia-local'),
      djToken: z.string().default('dj-aurevia-local'),
      tvToken: z.string().default('tv-aurevia-local'),
      clientEditingAllowed: z.boolean().default(true),
      lastApprovedAtIso: z.string().optional(),
      versionHistory: z
        .array(
          z.object({
            version: z.number(),
            savedAtIso: z.string(),
            actor: z.enum(['studio', 'client']),
            summary: z.string(),
          }),
        )
        .default([]),
    })
    .optional(),
  visualOverride: z
    .object({
      useInvitationTheme: z.boolean().default(true),
      stylePresetId: z.string().optional(),
      primaryColor: z.string().optional(),
      secondaryColor: z.string().optional(),
      accentColor: z.string().optional(),
      backgroundColor: z.string().optional(),
      surfaceColor: z.string().optional(),
      textColor: z.string().optional(),
      monogram: z.string().optional(),
      fontHeading: z.string().optional(),
      fontBody: z.string().optional(),
    })
    .optional(),
});

export type PlayV2Config = z.infer<typeof playV2ConfigSchema>;

export interface PlayV2Participant {
  id: string;
  deviceNumber: number;
  deviceCode: string;
  displayName: string;
  tableName?: string;
  joinedAtMs: number;
  triviaAnswers: Array<{
    questionId: string;
    selectedIndex: 0 | 1 | 2 | 3;
    isCorrect: boolean;
    streakAfter: number;
    pointsAwarded: number;
    answeredAtMs: number;
  }>;
  triviaStreak: number;
  dilemmaVotes: Array<{
    dilemmaId: string;
    selectedIndex: 0 | 1;
    isCorrect: boolean;
    pointsAwarded: number;
    votedAtMs: number;
  }>;
  moments: Partial<
    Record<
      PlayV2MissionKey,
      {
        missionKey: PlayV2MissionKey;
        previewDataUrl: string;
        frameName: string;
        validationStatus: 'pending' | 'approved' | 'rejected';
        uploadedAtMs: number;
        validatedAtMs?: number;
      }
    >
  >;
  secretMessageAttempt: {
    submittedWords: string[];
    isSolved: boolean;
    pointsAwarded: number;
    submittedAtMs: number;
  } | null;
  totalPoints: number;
}

export interface PlayV2TiebreakRecord {
  rank: 1 | 2 | 3;
  tiedPoints: number;
  candidateIds: string[];
  winnerId: string;
  resolvedAtMs: number;
}

export interface PlayV2PodiumEntry {
  rank: 1 | 2 | 3;
  participant: PlayV2Participant;
  prizeTitle: string;
  wonByTiebreak: boolean;
}

export interface PlayV2EngineState {
  eventSlug: string;
  eventTitle: string;
  honorees: string;
  eventDateLabel: string;
  status: 'idle' | 'running' | 'paused' | 'closed';
  startedAtMs: number | null;
  pausedAtMs: number | null;
  totalPausedMs: number;
  /** En modo demo local acelera el reloj virtual (ej. 45 min en 18 segundos) */
  localSpeedMultiplier: number;
  simulatedBonusElapsedMs: number;
  manualUnlockedGames: PlayV2GameKey[];
  horaLocaActive: boolean;
  horaLocaStartedAtMs: number | null;
  activeSpotlightGame: PlayV2GameKey | null;
  triviaCursor: {
    questionIndex: number;
    phase: 'idle' | 'open' | 'reveal' | 'finished';
    openedAtMs: number | null;
  };
  dilemmaCursor: {
    dilemmaIndex: number;
    phase: 'idle' | 'voting' | 'percentages' | 'reveal' | 'finished';
    openedAtMs: number | null;
  };
  secretMessagePhase: 'idle' | 'open' | 'revealed';
  secretMessageOpenedAtMs: number | null;
  podiumFrozenAtMs: number | null;
  frozenEligibleRankingIds: string[];
  tiebreaks: PlayV2TiebreakRecord[];
  activeTiebreakDisplay: {
    rank: 1 | 2 | 3;
    tiedPoints: number;
    candidateIds: string[];
    winnerId: string;
    step: 'announced' | 'spotlight' | 'resolved';
  } | null;
  podiumRevealed: boolean;
  participants: Record<string, PlayV2Participant>;
  nextDeviceNumber: number;
  lastAnnouncement: string | null;
  /** Identidad visual activa para demostración o herencia de Studio */
  demoPresetId?: StylePresetId;
  /** En simulación local permite auto-aprobar fotos desde Play Control (nunca visible al invitado) */
  demoAutoApprovePhotos?: boolean;
  /** Control Preview/Program de escena para Play TV desde Play Control */
  tvOverrideScene?: 'auto' | 'welcome' | 'leaderboard' | 'podium';
  updatedAtMs: number;
}

export function isAureviaPlayEnabled(
  config?: { playV2?: { enabled?: boolean; standaloneMode?: boolean } | null } | null,
  enabledModules?: { games?: boolean } | null,
): boolean {
  if (!config?.playV2?.enabled) return false;
  if (enabledModules && enabledModules.games === false) return false;
  return true;
}

export function createDefaultPlayV2Config(
  honorees = 'Isabella Restrepo',
  occasionLabel = 'Mis XV Años',
  options?: { enabled?: boolean },
): PlayV2Config {
  return {
    enabled: options?.enabled ?? false,
    standaloneMode: false,
    preparationStatus: 'draft',
    autoUnlockEnabled: true,
    unlockIntervalMinutes: 45,
    animationsEnabled: true,
    gameOrder: ['trivia', 'dilemma', 'four_moments', 'secret_message'],
    trivia: {
      questionSeconds: 20,
      finalQuestionSeconds: 30,
      autoAdvance: true,
      allowTableMode: true,
      questions: [
        {
          id: 'tr-1',
          prompt: `¿Cuál es el color favorito de ${honorees} para esta gala?`,
          options: ['Verde esmeralda y oro', 'Azul neón', 'Rojo carmesí', 'Naranja coral'],
          correctIndex: 0,
          correctConfirmed: true,
        },
        {
          id: 'tr-2',
          prompt: `¿Qué estilo musical no puede faltar en la fiesta de ${honorees}?`,
          options: ['Solo jazz clásico', 'Pop & Urbano bailable', 'Ópera barroca', 'Country'],
          correctIndex: 1,
          correctConfirmed: true,
        },
        {
          id: 'tr-3',
          prompt: `¿Cuál fue la ciudad que más disfrutó conocer ${honorees}?`,
          options: ['Cartagena de Indias', 'Tokio', 'Reikiavik', 'El Cairo'],
          correctIndex: 0,
          correctConfirmed: true,
        },
        {
          id: 'tr-4',
          prompt: `¿Qué actividad apasiona más a ${honorees} en su tiempo libre?`,
          options: ['Coleccionar relojes antiguos', 'Fotografía, diseño y música', 'Pesca en alta mar', 'Ajedrez extremo'],
          correctIndex: 1,
          correctConfirmed: true,
        },
        {
          id: 'tr-5',
          prompt: `¿Cuál es el postre favorito de ${honorees}?`,
          options: ['Gelatina sin sabor', 'Milhojas artesanal con frutos rojos', 'Flan de café amargo', 'Fruta deshidratada'],
          correctIndex: 1,
          correctConfirmed: true,
        },
        {
          id: 'tr-6',
          prompt: `¿Qué hora marca el inicio de la recepción en ${occasionLabel}?`,
          options: ['11:00 AM', '7:00 PM', '2:00 PM', '11:45 PM'],
          correctIndex: 1,
          correctConfirmed: true,
        },
        {
          id: 'tr-7',
          prompt: `¿Con quién compartió ${honorees} su primer ensayo para esta noche?`,
          options: ['Con un instructor extranjero', 'Con sus padres y corte de honor', 'En solitario', 'Por videollamada'],
          correctIndex: 1,
          correctConfirmed: true,
        },
        {
          id: 'tr-8',
          prompt: `¿Cuál es la palabra que mejor describe la personalidad de ${honorees}?`,
          options: ['Luminosa y creativa', 'Silenciosa y distante', 'Impulsiva', 'Estrictamente seria'],
          correctIndex: 0,
          correctConfirmed: true,
        },
        {
          id: 'tr-9',
          prompt: `¿Qué detalle preparó la familia especialmente para los invitados?`,
          options: ['Un examen escrito', 'Estación fotográfica y recuerdos en vivo', 'Silencio absoluto', 'Prohibir fotos'],
          correctIndex: 1,
          correctConfirmed: true,
        },
        {
          id: 'tr-10',
          prompt: `Pregunta Final (×2): ¿Cuál es el mayor deseo de ${honorees} esta noche?`,
          options: [
            'Que todos se vayan temprano',
            'Celebrar, reír y guardar recuerdos inolvidables junto a su gente',
            'No escuchar música',
            'Hacer fila en la entrada',
          ],
          correctIndex: 1,
          correctConfirmed: true,
        },
      ],
    },
    dilemma: {
      roundSeconds: 15,
      autoAdvance: true,
      items: [
        {
          id: 'dl-1',
          prompt: '¿Quién es más probable que se emocione hasta las lágrimas en el brindis?',
          optionALabel: `${honorees}`,
          optionAPhotoUrl: '/images/editorial/demo-xv-cover.jpg',
          optionBLabel: 'Papá & Mamá',
          optionBPhotoUrl: '/images/demo/xv-glam-gala.jpg',
          officialIndex: 1,
          officialConfirmed: true,
          explanation: '¡Papá y mamá confesaron que traían pañuelos listos desde el ensayo!',
        },
        {
          id: 'dl-2',
          prompt: '¿Quién elige siempre la música en los viajes familiares?',
          optionALabel: `${honorees}`,
          optionAPhotoUrl: '/images/demo/xv-glam-portrait.jpg',
          optionBLabel: 'La Corte de Honor',
          optionBPhotoUrl: '/images/editorial/hero-celebration.jpg',
          officialIndex: 0,
          officialConfirmed: true,
          explanation: 'Tiene una playlist preparada con meses de anticipación.',
        },
        {
          id: 'dl-3',
          prompt: '¿Quién toma más fotografías en cada reunión?',
          optionALabel: `${honorees}`,
          optionBLabel: 'Sus mejores amigas',
          officialIndex: 0,
          officialConfirmed: true,
          explanation: 'Siempre busca capturar cada ángulo antes de empezar.',
        },
        {
          id: 'dl-4',
          prompt: '¿Quién abrirá la pista con el paso más atrevido en la hora loca?',
          optionALabel: 'Los primos y amigos',
          optionBLabel: 'Los tíos de honor',
          officialIndex: 0,
          officialConfirmed: true,
          explanation: 'Llevan toda la semana practicando el repertorio de baile.',
        },
        {
          id: 'dl-5',
          prompt: '¿Qué prefirió para cerrar la noche inolvidable?',
          optionALabel: 'Hora loca con luces y música',
          optionBLabel: 'Mesa de postres y café tranquilo',
          officialIndex: 0,
          officialConfirmed: true,
          explanation: '¡La pista iluminada hasta el último minuto!',
        },
      ],
    },
    fourMoments: {
      hasHoraLoca: true,
      equivalentTitle: 'Momento Sorpresa Final',
      allowedFrameIds: [],
      missions: [
        {
          key: 'protagonist',
          title: 'Con el protagonista',
          description: `Tómate una fotografía especial junto a ${honorees}.`,
          lockedUntilHoraLoca: false,
        },
        {
          key: 'my_people',
          title: 'Mi gente',
          description: 'Captura un recuerdo con tu familia, amigos o compañeros de mesa.',
          lockedUntilHoraLoca: false,
        },
        {
          key: 'new_connection',
          title: 'Una nueva conexión',
          description: 'Comparte una foto espontánea con alguien de otra mesa.',
          lockedUntilHoraLoca: false,
        },
        {
          key: 'hora_loca',
          title: 'La hora loca',
          description: '¡Desbloqueada al encenderse la hora loca! Captura la energía de la pista.',
          lockedUntilHoraLoca: true,
        },
      ],
    },
    secretMessage: {
      phrase: 'Gracias por ser parte de nuestra felicidad',
      signature: `${honorees} y familia`,
      durationSeconds: 45,
      cinematicStyle: 'wax_envelope',
      soundEnabled: true,
    },
    podiumPrizesCount: 3,
    prizes: [
      { rank: 1, label: '1° Lugar · Gran Campeón', prizeTitle: 'Experiencia Cena Gourmet para Dos' },
      { rank: 2, label: '2° Lugar · Subcampeón', prizeTitle: 'Botella Reserva & Kit Aurevia' },
      { rank: 3, label: '3° Lugar · Tercer Puesto', prizeTitle: 'Detalle Sorpresa de Gala' },
    ],
    soundEffectsEnabled: true,
    visualOverride: {
      useInvitationTheme: true,
    },
  };
}
