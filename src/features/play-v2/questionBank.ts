/**
 * Banco Reutilizable de Preguntas y Dilemas — Aurevia Play V2 (Fase 3 — Sección 13)
 * - 100% determinístico y local, sin inteligencia artificial ni servicios externos.
 * - Organizado en las 6 categorías oficiales de celebración y por temática.
 * - Nunca inventa respuestas personales del cliente: toda pregunta importada entra
 *   en estado PENDIENTE hasta que el organizador o cliente confirme la respuesta oficial.
 */
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import type { PlayV2DilemmaItem, PlayV2TriviaQuestion } from './types';

export type QuestionBankTheme =
  | 'historia'
  | 'personalidad'
  | 'gustos'
  | 'anecdotas'
  | 'celebracion';

export const QUESTION_BANK_THEME_LABELS: Record<QuestionBankTheme, string> = {
  historia: 'Historia y recuerdos',
  personalidad: 'Personalidad',
  gustos: 'Gustos y favoritos',
  anecdotas: 'Anécdotas divertidas',
  celebracion: 'Sobre la celebración',
};

export interface BankTriviaTemplate {
  id: string;
  category: CelebrationCategoryId;
  theme: QuestionBankTheme;
  prompt: string;
  suggestedOptionsPlaceholder: [string, string, string, string];
  isCustom?: boolean;
}

export interface BankDilemmaTemplate {
  id: string;
  category: CelebrationCategoryId;
  theme: QuestionBankTheme;
  prompt: string;
  suggestedOptionA: string;
  suggestedOptionB: string;
  isCustom?: boolean;
}

export const BUILTIN_TRIVIA_BANK: readonly BankTriviaTemplate[] = [
  // ── BODAS ──
  {
    id: 'bk-wed-tr-1',
    category: 'wedding',
    theme: 'historia',
    prompt: '¿Dónde se conocieron los novios?',
    suggestedOptionsPlaceholder: ['En la universidad', 'En una fiesta de amigos', 'En el trabajo', 'Durante un viaje'],
  },
  {
    id: 'bk-wed-tr-2',
    category: 'wedding',
    theme: 'historia',
    prompt: '¿Dónde fue su primera cita oficial?',
    suggestedOptionsPlaceholder: ['En un restaurante italiano', 'Tomando café de tarde', 'En el cine', 'En un concierto'],
  },
  {
    id: 'bk-wed-tr-3',
    category: 'wedding',
    theme: 'historia',
    prompt: '¿Cuál fue el destino de su primer viaje juntos?',
    suggestedOptionsPlaceholder: ['Cartagena', 'Santa Marta', 'Eje Cafetero', 'Un destino internacional'],
  },
  {
    id: 'bk-wed-tr-4',
    category: 'wedding',
    theme: 'gustos',
    prompt: '¿Cuál es la comida favorita que siempre piden juntos?',
    suggestedOptionsPlaceholder: ['Sushi y comida asiática', 'Pasta artesanal', 'Hamburguesas gourmet', 'Tacos y comida mexicana'],
  },
  {
    id: 'bk-wed-tr-5',
    category: 'wedding',
    theme: 'historia',
    prompt: '¿Cómo o dónde ocurrió la propuesta de matrimonio?',
    suggestedOptionsPlaceholder: ['En una cena íntima', 'Durante unas vacaciones', 'Frente a toda la familia', 'En su lugar favorito de la ciudad'],
  },
  {
    id: 'bk-wed-tr-6',
    category: 'wedding',
    theme: 'celebracion',
    prompt: '¿Qué canción eligieron para abrir la pista como esposos?',
    suggestedOptionsPlaceholder: ['Una balada clásica', 'Un bolero romántico', 'Una canción pop actual', 'Una sorpresa bailable'],
  },

  // ── XV AÑOS ──
  {
    id: 'bk-xv-tr-1',
    category: 'quinceanera',
    theme: 'gustos',
    prompt: '¿Cuál es su artista o banda musical favorita?',
    suggestedOptionsPlaceholder: ['Opción A (personalizar)', 'Opción B (personalizar)', 'Opción C (personalizar)', 'Opción D (personalizar)'],
  },
  {
    id: 'bk-xv-tr-2',
    category: 'quinceanera',
    theme: 'gustos',
    prompt: '¿Cuál es su plato o postre favorito?',
    suggestedOptionsPlaceholder: ['Pastas cremosas', 'Sushi', 'Postre de frutos rojos', 'Pizza artesanal'],
  },
  {
    id: 'bk-xv-tr-3',
    category: 'quinceanera',
    theme: 'gustos',
    prompt: '¿Cuál es el color favorito de la quinceañera?',
    suggestedOptionsPlaceholder: ['Verde esmeralda', 'Rosa empolvado', 'Azul zafiro', 'Dorado champaña'],
  },
  {
    id: 'bk-xv-tr-4',
    category: 'quinceanera',
    theme: 'personalidad',
    prompt: '¿Qué profesión o carrera sueña estudiar en el futuro?',
    suggestedOptionsPlaceholder: ['Medicina o salud', 'Diseño, arte o arquitectura', 'Negocios internacionales', 'Ingeniería o tecnología'],
  },
  {
    id: 'bk-xv-tr-5',
    category: 'quinceanera',
    theme: 'personalidad',
    prompt: '¿Cuál es su mayor pasatiempo fuera del colegio?',
    suggestedOptionsPlaceholder: ['Bailar y escuchar música', 'Fotografía y redes', 'Practicar un deporte', 'Viajar con su familia'],
  },

  // ── CUMPLEAÑOS ──
  {
    id: 'bk-bday-tr-1',
    category: 'birthday',
    theme: 'anecdotas',
    prompt: '¿En qué ciudad nació el homenajeado?',
    suggestedOptionsPlaceholder: ['Medellín', 'Bogotá', 'Cali', 'Barranquilla'],
  },
  {
    id: 'bk-bday-tr-2',
    category: 'birthday',
    theme: 'gustos',
    prompt: '¿Cuál es la bebida infaltable para brindar en su cumpleaños?',
    suggestedOptionsPlaceholder: ['Vino tinto reserva', 'Whisky en las rocas', 'Cóctel de autor', 'Champaña bien fría'],
  },
  {
    id: 'bk-bday-tr-3',
    category: 'birthday',
    theme: 'personalidad',
    prompt: '¿Qué frase dice con más frecuencia entre sus amigos?',
    suggestedOptionsPlaceholder: ['Frase típica A', 'Frase típica B', 'Frase típica C', 'Frase típica D'],
  },
  {
    id: 'bk-bday-tr-4',
    category: 'birthday',
    theme: 'historia',
    prompt: '¿Cuál ha sido el viaje más inolvidable de su vida hasta hoy?',
    suggestedOptionsPlaceholder: ['Europa', 'Playas del Caribe', 'Ruta gastronómica', 'Aventura en familia'],
  },

  // ── BABY SHOWER ──
  {
    id: 'bk-baby-tr-1',
    category: 'baby_shower',
    theme: 'historia',
    prompt: '¿Cómo se enteraron los papás de la llegada del bebé?',
    suggestedOptionsPlaceholder: ['En casa una mañana', 'Con una caja sorpresa', 'En un viaje especial', 'Junto a los abuelos'],
  },
  {
    id: 'bk-baby-tr-2',
    category: 'baby_shower',
    theme: 'anecdotas',
    prompt: '¿Cuál ha sido el antojo más frecuente durante el embarazo?',
    suggestedOptionsPlaceholder: ['Frutas ácidas', 'Postres de chocolate', 'Helado artesanal', 'Comida salada a medianoche'],
  },
  {
    id: 'bk-baby-tr-3',
    category: 'baby_shower',
    theme: 'celebracion',
    prompt: '¿Quién eligió el nombre del bebé?',
    suggestedOptionsPlaceholder: ['Mamá', 'Papá', 'Lo eligieron juntos', 'Sugerencia de la familia'],
  },
  {
    id: 'bk-baby-tr-4',
    category: 'baby_shower',
    theme: 'gustos',
    prompt: '¿De qué temática decoraron el cuarto del bebé?',
    suggestedOptionsPlaceholder: ['Bosque y naturaleza', 'Cielo y estrellas', 'Tonos neutros cálidos', 'Flores delicadas'],
  },

  // ── GRADUACIONES ──
  {
    id: 'bk-grad-tr-1',
    category: 'graduation',
    theme: 'historia',
    prompt: '¿Cuál fue la materia o proyecto que más disfrutó durante la carrera?',
    suggestedOptionsPlaceholder: ['El proyecto de grado', 'Las prácticas profesionales', 'Un seminario internacional', 'Diseño e innovación'],
  },
  {
    id: 'bk-grad-tr-2',
    category: 'graduation',
    theme: 'anecdotas',
    prompt: '¿Qué lo acompañaba siempre en las noches largas de estudio?',
    suggestedOptionsPlaceholder: ['Café cargado', 'Playlist de concentración', 'Llamadas con amigos', 'Snacks dulces'],
  },
  {
    id: 'bk-grad-tr-3',
    category: 'graduation',
    theme: 'celebracion',
    prompt: '¿Cuál es su próximo gran paso después de recibir este título?',
    suggestedOptionsPlaceholder: ['Emprender un proyecto propio', 'Especialización o posgrado', 'Nuevo reto profesional', 'Un viaje de celebración'],
  },

  // ── CORPORATIVOS ──
  {
    id: 'bk-corp-tr-1',
    category: 'corporate',
    theme: 'historia',
    prompt: '¿En qué año se fundó nuestra organización?',
    suggestedOptionsPlaceholder: ['Opción año A', 'Opción año B', 'Opción año C', 'Opción año D'],
  },
  {
    id: 'bk-corp-tr-2',
    category: 'corporate',
    theme: 'celebracion',
    prompt: '¿Cuál fue el hito más importante alcanzado por el equipo este año?',
    suggestedOptionsPlaceholder: ['Expansión a nuevas ciudades', 'Lanzamiento de nueva línea', 'Récord de clientes felices', 'Certificación de excelencia'],
  },
  {
    id: 'bk-corp-tr-3',
    category: 'corporate',
    theme: 'personalidad',
    prompt: '¿Cuál es el valor corporativo que mejor representa esta velada?',
    suggestedOptionsPlaceholder: ['Innovación constante', 'Trabajo en equipo', 'Excelencia en servicio', 'Compromiso humano'],
  },
];

export const BUILTIN_DILEMMA_BANK: readonly BankDilemmaTemplate[] = [
  // ── BODAS ──
  {
    id: 'bk-wed-dl-1',
    category: 'wedding',
    theme: 'personalidad',
    prompt: '¿Quién es más romántico y detallista?',
    suggestedOptionA: 'La novia',
    suggestedOptionB: 'El novio',
  },
  {
    id: 'bk-wed-dl-2',
    category: 'wedding',
    theme: 'anecdotas',
    prompt: '¿Quién tarda más tiempo en arreglarse antes de salir?',
    suggestedOptionA: 'La novia',
    suggestedOptionB: 'El novio',
  },
  {
    id: 'bk-wed-dl-3',
    category: 'wedding',
    theme: 'personalidad',
    prompt: '¿Quién es un poco más celoso?',
    suggestedOptionA: 'La novia',
    suggestedOptionB: 'El novio',
  },
  {
    id: 'bk-wed-dl-4',
    category: 'wedding',
    theme: 'personalidad',
    prompt: '¿Quién tiene más paciencia en el día a día?',
    suggestedOptionA: 'La novia',
    suggestedOptionB: 'El novio',
  },
  {
    id: 'bk-wed-dl-5',
    category: 'wedding',
    theme: 'historia',
    prompt: '¿Quién dio el primer paso para comenzar la historia?',
    suggestedOptionA: 'La novia',
    suggestedOptionB: 'El novio',
  },

  // ── XV AÑOS ──
  {
    id: 'bk-xv-dl-1',
    category: 'quinceanera',
    theme: 'celebracion',
    prompt: '¿Quién se emocionará primero durante el vals?',
    suggestedOptionA: 'La quinceañera',
    suggestedOptionB: 'Sus papás',
  },
  {
    id: 'bk-xv-dl-2',
    category: 'quinceanera',
    theme: 'gustos',
    prompt: '¿Qué plan prefiere para un fin de semana ideal?',
    suggestedOptionA: 'Tarde de compras y amigas',
    suggestedOptionB: 'Películas y descanso en casa',
  },

  // ── CUMPLEAÑOS ──
  {
    id: 'bk-bday-dl-1',
    category: 'birthday',
    theme: 'celebracion',
    prompt: '¿Quién será el último en abandonar la pista de baile hoy?',
    suggestedOptionA: 'El homenajeado',
    suggestedOptionB: 'Su grupo de amigos',
  },
  {
    id: 'bk-bday-dl-2',
    category: 'birthday',
    theme: 'gustos',
    prompt: '¿Cómo prefiere celebrar sus mejores momentos?',
    suggestedOptionA: 'Una gran fiesta con música',
    suggestedOptionB: 'Una cena íntima inolvidable',
  },

  // ── BABY SHOWER ──
  {
    id: 'bk-baby-dl-1',
    category: 'baby_shower',
    theme: 'personalidad',
    prompt: '¿Quién consentirá más al bebé desde el primer día?',
    suggestedOptionA: 'Mamá',
    suggestedOptionB: 'Papá',
  },
  {
    id: 'bk-baby-dl-2',
    category: 'baby_shower',
    theme: 'anecdotas',
    prompt: '¿Quién se despertará más rápido en las madrugadas?',
    suggestedOptionA: 'Mamá',
    suggestedOptionB: 'Papá',
  },

  // ── GRADUACIONES ──
  {
    id: 'bk-grad-dl-1',
    category: 'graduation',
    theme: 'anecdotas',
    prompt: '¿Cómo preparaba mejor los exámenes decisivos?',
    suggestedOptionA: 'Estudiando semanas antes',
    suggestedOptionB: 'Bajo presión la última noche',
  },

  // ── CORPORATIVOS ──
  {
    id: 'bk-corp-dl-1',
    category: 'corporate',
    theme: 'celebracion',
    prompt: '¿Cuál será el foco prioritario del próximo año?',
    suggestedOptionA: 'Nuevos mercados y crecimiento',
    suggestedOptionB: 'Innovación de producto y talento',
  },
];

const CUSTOM_TRIVIA_BANK_KEY = 'aurevia_play_v2_custom_trivia_bank';
const CUSTOM_DILEMMA_BANK_KEY = 'aurevia_play_v2_custom_dilemma_bank';

export function loadCustomTriviaBank(): BankTriviaTemplate[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_TRIVIA_BANK_KEY);
    return raw ? (JSON.parse(raw) as BankTriviaTemplate[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomTriviaToBank(item: Omit<BankTriviaTemplate, 'id' | 'isCustom'>): BankTriviaTemplate {
  const existing = loadCustomTriviaBank();
  const created: BankTriviaTemplate = {
    ...item,
    id: `cust-tr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    isCustom: true,
  };
  try {
    window.localStorage.setItem(CUSTOM_TRIVIA_BANK_KEY, JSON.stringify([created, ...existing]));
  } catch {
    // ignore storage quota
  }
  return created;
}

export function loadCustomDilemmaBank(): BankDilemmaTemplate[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_DILEMMA_BANK_KEY);
    return raw ? (JSON.parse(raw) as BankDilemmaTemplate[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomDilemmaToBank(item: Omit<BankDilemmaTemplate, 'id' | 'isCustom'>): BankDilemmaTemplate {
  const existing = loadCustomDilemmaBank();
  const created: BankDilemmaTemplate = {
    ...item,
    id: `cust-dl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    isCustom: true,
  };
  try {
    window.localStorage.setItem(CUSTOM_DILEMMA_BANK_KEY, JSON.stringify([created, ...existing]));
  } catch {
    // ignore
  }
  return created;
}

/**
 * Convierte una plantilla del banco en una pregunta del evento.
 * IMPORTANTE: `correctConfirmed: false` garantiza que permanezca PENDIENTE
 * hasta que el organizador o cliente confirme la respuesta real.
 */
export function instantiateTriviaFromBank(tpl: BankTriviaTemplate): PlayV2TriviaQuestion {
  return {
    id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    prompt: tpl.prompt,
    options: [...tpl.suggestedOptionsPlaceholder] as [string, string, string, string],
    correctIndex: 0,
    correctConfirmed: false,
  };
}

export function instantiateDilemmaFromBank(tpl: BankDilemmaTemplate): PlayV2DilemmaItem {
  return {
    id: `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    prompt: tpl.prompt,
    optionALabel: tpl.suggestedOptionA,
    optionBLabel: tpl.suggestedOptionB,
    officialIndex: 0,
    officialConfirmed: false,
    explanation: '',
  };
}
