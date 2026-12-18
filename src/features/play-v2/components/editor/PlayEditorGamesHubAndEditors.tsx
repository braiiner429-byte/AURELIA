import { useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Eye,
  FileSpreadsheet,
  Heart,
  ImagePlus,
  Lock,
  MailOpen,
  PartyPopper,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { InvitationConfig } from '@/types/template.types';
import { generateFourMomentsCollage, type CollageFormat } from '../../collageGenerator';
import {
  createInitialPlayV2State,
  TIEBREAK_ANNOUNCEMENT_TEXT,
} from '../../playV2LocalEngine';
import {
  countPhraseWords,
  type PlayGameEditorFocus,
} from '../../playV2Validator';
import type { PlayV2ResolvedTheme } from '../../themeAdapter';
import type {
  PlayV2Config,
  PlayV2DilemmaItem,
  PlayV2EngineState,
  PlayV2MissionIconKey,
  PlayV2Participant,
  PlayV2PodiumEntry,
  PlayV2PrizeTier,
  PlayV2TriviaQuestion,
} from '../../types';
import {
  PlayV2DilemmaGame,
  PlayV2PodiumDisplay,
  PlayV2SecretMessageGame,
  PlayV2TriviaGame,
} from '../PlayV2GameViews';

const MISSION_ICON_OPTIONS: Array<{
  key: PlayV2MissionIconKey;
  label: string;
  Icon: typeof Crown;
}> = [
  { key: 'crown', label: 'Protagonistas', Icon: Crown },
  { key: 'users', label: 'Familia y mesa', Icon: Users },
  { key: 'sparkles', label: 'Nueva conexión', Icon: Sparkles },
  { key: 'party', label: 'Hora loca', Icon: PartyPopper },
  { key: 'heart', label: 'Momento emotivo', Icon: Heart },
  { key: 'camera', label: 'Retrato editorial', Icon: Camera },
];

const BUILTIN_FRAME_STYLES = [
  { id: 'signature_gold', label: 'Marco Dorado Signature' },
  { id: 'botanical_ivory', label: 'Marfil Botánico' },
  { id: 'editorial_minimal', label: 'Editorial Minimalista' },
  { id: 'golden_party', label: 'Gala Nocturna & Fiesta' },
];

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No fue posible leer la imagen seleccionada.'));
    reader.readAsDataURL(file);
  });
}

function buildSandboxParticipant(
  displayName = 'Invitado de Prueba',
  tableName = 'Mesa de Honor',
): PlayV2Participant {
  return {
    id: 'sandbox-guest',
    deviceNumber: 1,
    deviceCode: 'INV-001',
    displayName,
    tableName,
    joinedAtMs: Date.now(),
    triviaAnswers: [],
    triviaStreak: 0,
    dilemmaVotes: [],
    moments: {},
    secretMessageAttempt: null,
    totalPoints: 0,
  };
}

export interface PlayEditorGamesHubAndEditorsProps {
  mode: 'studio' | 'client';
  focus: PlayGameEditorFocus;
  onFocusChange: (next: PlayGameEditorFocus) => void;
  selectedItemIndex?: number;
  invitationConfig: InvitationConfig;
  playConfig: PlayV2Config;
  theme: PlayV2ResolvedTheme;
  isCompetitiveLocked: boolean;
  onUpdatePlay: (patch: Partial<PlayV2Config>) => void;
  onOpenBank?: (kind: 'trivia' | 'dilemma') => void;
  onOpenImport?: (kind: 'trivia' | 'dilemma') => void;
}

export function PlayEditorGamesHubAndEditors({
  mode,
  focus,
  onFocusChange,
  selectedItemIndex,
  invitationConfig,
  playConfig,
  theme,
  isCompetitiveLocked,
  onUpdatePlay,
  onOpenBank,
  onOpenImport,
}: PlayEditorGamesHubAndEditorsProps) {
  const isClient = mode === 'client';

  // Selección activa para Trivia y Dilema
  const [activeTriviaIdx, setActiveTriviaIdx] = useState<number>(selectedItemIndex ?? 0);
  const [activeDilemmaIdx, setActiveDilemmaIdx] = useState<number>(selectedItemIndex ?? 0);

  // Estados de vista previa aislada (no altera puntuaciones ni datos reales)
  const [testingTriviaOpen, setTestingTriviaOpen] = useState(false);
  const [triviaSimPhase, setTriviaSimPhase] = useState<'open' | 'reveal'>('open');
  const [triviaSimParticipant, setTriviaSimParticipant] = useState<PlayV2Participant>(() =>
    buildSandboxParticipant(),
  );

  const [testingDilemmaOpen, setTestingDilemmaOpen] = useState(false);
  const [dilemmaSimPhase, setDilemmaSimPhase] = useState<'voting' | 'percentages' | 'reveal'>('voting');
  const [dilemmaSimParticipant, setDilemmaSimParticipant] = useState<PlayV2Participant>(() =>
    buildSandboxParticipant(),
  );

  const [collagePreviewFormat, setCollagePreviewFormat] = useState<CollageFormat>(
    playConfig.fourMoments.collageSettings?.defaultFormat ?? 'story_1080_1920',
  );
  const [collagePreviewUrl, setCollagePreviewUrl] = useState<string | null>(null);
  const [collageGenerating, setCollageGenerating] = useState(false);

  const [secretPreviewMode, setSecretPreviewMode] = useState<'none' | 'scramble' | 'cinematic'>('none');
  const [secretSimParticipant, setSecretSimParticipant] = useState<PlayV2Participant>(() =>
    buildSandboxParticipant(),
  );

  const [podiumPreviewMode, setPodiumPreviewMode] = useState<'none' | 'podium' | 'tiebreak'>('none');

  // Cálculos de estado por juego para el Hub Editorial (Sección 7)
  const triviaPendingCount = playConfig.trivia.questions.filter(
    (q) =>
      q.correctConfirmed === false ||
      q.prompt.trim().length < 5 ||
      q.options.some((o) => !o.trim()),
  ).length;

  const dilemmaPendingCount = playConfig.dilemma.items.filter(
    (d) =>
      d.officialConfirmed === false ||
      d.prompt.trim().length < 5 ||
      !d.optionALabel.trim() ||
      !d.optionBLabel.trim(),
  ).length;

  const momentsPendingCount = playConfig.fourMoments.missions.filter(
    (m) => !m.title.trim() || !m.description.trim(),
  ).length;

  const secretWordCount = countPhraseWords(playConfig.secretMessage.phrase);
  const secretReady =
    secretWordCount >= 2 && playConfig.secretMessage.signature.trim().length >= 2;

  const prizesReady = Array.from({ length: playConfig.podiumPrizesCount }, (_, i) => i + 1).every(
    (rank) => {
      const pr = playConfig.prizes.find((p) => p.rank === rank);
      return Boolean(pr && pr.prizeTitle.trim().length >= 3);
    },
  );

  const safeTriviaIdx = Math.min(
    Math.max(0, activeTriviaIdx),
    Math.max(0, playConfig.trivia.questions.length - 1),
  );
  const currentTrivia = playConfig.trivia.questions[safeTriviaIdx];

  const safeDilemmaIdx = Math.min(
    Math.max(0, activeDilemmaIdx),
    Math.max(0, playConfig.dilemma.items.length - 1),
  );
  const currentDilemma = playConfig.dilemma.items[safeDilemmaIdx];

  // ── Acciones de Trivia (Sección 8) ─────────────────────────────────────────
  const addNewTriviaQuestion = () => {
    if (isCompetitiveLocked) return;
    // Regla estricta Sección 8: NO asignar automáticamente la primera opción como respuesta correcta confirmada
    const newQ: PlayV2TriviaQuestion = {
      id: `tr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      prompt: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      correctConfirmed: false,
    };
    const nextList = [...playConfig.trivia.questions, newQ];
    onUpdatePlay({
      trivia: {
        ...playConfig.trivia,
        questions: nextList,
      },
    });
    setActiveTriviaIdx(nextList.length - 1);
  };

  const updateTriviaQuestion = (idx: number, patch: Partial<PlayV2TriviaQuestion>) => {
    if (isCompetitiveLocked) return;
    const next = playConfig.trivia.questions.map((q, i) => (i === idx ? { ...q, ...patch } : q));
    onUpdatePlay({ trivia: { ...playConfig.trivia, questions: next } });
  };

  const duplicateTriviaQuestion = (idx: number) => {
    if (isCompetitiveLocked) return;
    const src = playConfig.trivia.questions[idx];
    if (!src) return;
    const copy: PlayV2TriviaQuestion = {
      ...src,
      id: `tr-dup-${Date.now()}`,
      prompt: `${src.prompt} (copia)`,
    };
    const next = [...playConfig.trivia.questions];
    next.splice(idx + 1, 0, copy);
    onUpdatePlay({ trivia: { ...playConfig.trivia, questions: next } });
    setActiveTriviaIdx(idx + 1);
  };

  const removeTriviaQuestion = (idx: number) => {
    if (isCompetitiveLocked || playConfig.trivia.questions.length <= 1) return;
    const next = playConfig.trivia.questions.filter((_, i) => i !== idx);
    onUpdatePlay({ trivia: { ...playConfig.trivia, questions: next } });
    setActiveTriviaIdx(Math.max(0, idx - 1));
  };

  const moveTriviaQuestion = (idx: number, dir: -1 | 1) => {
    if (isCompetitiveLocked) return;
    const target = idx + dir;
    if (target < 0 || target >= playConfig.trivia.questions.length) return;
    const next = [...playConfig.trivia.questions];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onUpdatePlay({ trivia: { ...playConfig.trivia, questions: next } });
    setActiveTriviaIdx(target);
  };

  // ── Acciones de El gran dilema (Sección 9) ─────────────────────────────────
  const addNewDilemma = () => {
    if (isCompetitiveLocked) return;
    const parts = (invitationConfig.honorees || 'Opción A & Opción B')
      .split(/\s*(?:&|y)\s*/i)
      .filter(Boolean);
    const newItem: PlayV2DilemmaItem = {
      id: `dl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      prompt: '',
      optionALabel: parts[0] || '',
      optionBLabel: parts[1] || '',
      officialIndex: 0,
      officialConfirmed: false,
      explanation: '',
    };
    const next = [...playConfig.dilemma.items, newItem];
    onUpdatePlay({ dilemma: { ...playConfig.dilemma, items: next } });
    setActiveDilemmaIdx(next.length - 1);
  };

  const updateDilemmaItem = (idx: number, patch: Partial<PlayV2DilemmaItem>) => {
    if (isCompetitiveLocked) return;
    const next = playConfig.dilemma.items.map((d, i) => (i === idx ? { ...d, ...patch } : d));
    onUpdatePlay({ dilemma: { ...playConfig.dilemma, items: next } });
  };

  const duplicateDilemma = (idx: number) => {
    if (isCompetitiveLocked) return;
    const src = playConfig.dilemma.items[idx];
    if (!src) return;
    const copy: PlayV2DilemmaItem = {
      ...src,
      id: `dl-dup-${Date.now()}`,
      prompt: `${src.prompt} (copia)`,
    };
    const next = [...playConfig.dilemma.items];
    next.splice(idx + 1, 0, copy);
    onUpdatePlay({ dilemma: { ...playConfig.dilemma, items: next } });
    setActiveDilemmaIdx(idx + 1);
  };

  const removeDilemma = (idx: number) => {
    if (isCompetitiveLocked || playConfig.dilemma.items.length <= 1) return;
    const next = playConfig.dilemma.items.filter((_, i) => i !== idx);
    onUpdatePlay({ dilemma: { ...playConfig.dilemma, items: next } });
    setActiveDilemmaIdx(Math.max(0, idx - 1));
  };

  const moveDilemma = (idx: number, dir: -1 | 1) => {
    if (isCompetitiveLocked) return;
    const target = idx + dir;
    if (target < 0 || target >= playConfig.dilemma.items.length) return;
    const next = [...playConfig.dilemma.items];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onUpdatePlay({ dilemma: { ...playConfig.dilemma, items: next } });
    setActiveDilemmaIdx(target);
  };

  const handleDilemmaPhotoUpload = async (
    idx: number,
    side: 'A' | 'B',
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const dataUrl = await readImageAsDataUrl(file);
    updateDilemmaItem(idx, side === 'A' ? { optionAPhotoUrl: dataUrl } : { optionBPhotoUrl: dataUrl });
  };

  // ── Vista previa real del Collage (Sección 10) ─────────────────────────────
  const handlePreviewCollage = async (fmt: CollageFormat) => {
    setCollagePreviewFormat(fmt);
    setCollageGenerating(true);
    try {
      const samplePhotos = [
        '/images/editorial/demo-wedding-cover.jpg',
        '/images/editorial/hero-celebration.jpg',
        '/images/editorial/demo-xv-cover.jpg',
        '/images/editorial/demo-birthday-cover.jpg',
      ];
      const url = await generateFourMomentsCollage({
        format: fmt,
        theme,
        eventDateLabel: invitationConfig.eventDate
          ? new Date(invitationConfig.eventDate).toLocaleDateString('es-CO', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })
          : 'Celebración Oficial',
        participantLabel: 'Invitado de Honor · Demostración Editorial',
        photos: playConfig.fourMoments.missions.map((m, i) => ({
          title:
            m.key === 'hora_loca' && !playConfig.fourMoments.hasHoraLoca
              ? playConfig.fourMoments.equivalentTitle
              : m.title,
          dataUrl: samplePhotos[i % samplePhotos.length],
        })),
      });
      setCollagePreviewUrl(url);
    } finally {
      setCollageGenerating(false);
    }
  };

  // Estado aislado para probar Trivia real sin afectar datos reales
  const triviaSandboxState: PlayV2EngineState = useMemo(() => {
    const base = createInitialPlayV2State({
      eventSlug: 'sandbox-preview',
      eventTitle: invitationConfig.title || 'Vista Previa',
      honorees: invitationConfig.honorees || 'Protagonistas',
      eventDateLabel: 'Simulación de Estudio',
    });
    return {
      ...base,
      status: 'running',
      triviaCursor: {
        questionIndex: safeTriviaIdx,
        phase: triviaSimPhase,
        openedAtMs: Date.now(),
      },
      participants: {
        [triviaSimParticipant.id]: triviaSimParticipant,
      },
    };
  }, [invitationConfig.honorees, invitationConfig.title, safeTriviaIdx, triviaSimParticipant, triviaSimPhase]);

  // Estado aislado para probar Dilema real con porcentajes simulados claramente identificados
  const dilemmaSandboxState: PlayV2EngineState = useMemo(() => {
    const base = createInitialPlayV2State({
      eventSlug: 'sandbox-dilemma',
      eventTitle: invitationConfig.title || 'Vista Previa',
      honorees: invitationConfig.honorees || 'Protagonistas',
      eventDateLabel: 'Simulación de Estudio',
    });
    const fakeVoters: Record<string, PlayV2Participant> = {
      [dilemmaSimParticipant.id]: dilemmaSimParticipant,
    };
    if (currentDilemma) {
      // Datos simulados de demostración (62% / 38%)
      for (let i = 0; i < 8; i++) {
        const id = `sim-voter-${i}`;
        const choice: 0 | 1 = i < 5 ? 0 : 1;
        fakeVoters[id] = {
          ...buildSandboxParticipant(`Invitado Demo ${i + 1}`, 'Simulación'),
          id,
          dilemmaVotes: [
            {
              dilemmaId: currentDilemma.id,
              selectedIndex: choice,
              isCorrect: choice === currentDilemma.officialIndex,
              pointsAwarded: choice === currentDilemma.officialIndex ? 500 : 0,
              votedAtMs: Date.now(),
            },
          ],
        };
      }
    }
    return {
      ...base,
      status: 'running',
      dilemmaCursor: {
        dilemmaIndex: safeDilemmaIdx,
        phase: dilemmaSimPhase,
        openedAtMs: Date.now(),
      },
      participants: fakeVoters,
    };
  }, [currentDilemma, dilemmaSimParticipant, dilemmaSimPhase, invitationConfig.honorees, invitationConfig.title, safeDilemmaIdx]);

  /* ═══════════════════════════════════════════════════════════════════════════
   * HUB EDITORIAL DE LAS 5 EXPERIENCIAS (SECCIÓN 7)
   * ═══════════════════════════════════════════════════════════════════════════ */
  if (focus === 'hub') {
    const cards: Array<{
      id: Exclude<PlayGameEditorFocus, 'hub'>;
      num: string;
      title: string;
      description: string;
      countLabel: string;
      pendingLabel: string | null;
      ready: boolean;
    }> = [
      {
        id: 'trivia',
        num: '01',
        title: '¿Cuánto me conoces?',
        description: isClient
          ? 'Preguntas divertidas y emotivas sobre su historia, gustos y anécdotas.'
          : 'Concurso de preguntas con cuatro opciones, rachas progresivas y pregunta final de doble puntuación.',
        countLabel: `${playConfig.trivia.questions.length} preguntas configuradas`,
        pendingLabel:
          triviaPendingCount > 0 ? `${triviaPendingCount} pendiente(s) por completar` : null,
        ready: playConfig.trivia.questions.length > 0 && triviaPendingCount === 0,
      },
      {
        id: 'dilemma',
        num: '02',
        title: 'El gran dilema',
        description: isClient
          ? 'Duelos de dos opciones donde tus invitados intentan adivinar su respuesta oficial.'
          : 'Predicción colectiva entre dos caminos enfrentados con suspenso de porcentajes y veredicto.',
        countLabel: `${playConfig.dilemma.items.length} dilemas configurados`,
        pendingLabel:
          dilemmaPendingCount > 0 ? `${dilemmaPendingCount} pendiente(s) por confirmar` : null,
        ready: playConfig.dilemma.items.length > 0 && dilemmaPendingCount === 0,
      },
      {
        id: 'four_moments',
        num: '03',
        title: 'Cuatro momentos',
        description: isClient
          ? 'Cuatro misiones fotográficas especiales y collage descargable para cada invitado.'
          : 'Colección de 4 misiones integradas con Photo Live, desbloqueo en Hora Loca y collage 1080×1920.',
        countLabel: `${playConfig.fourMoments.missions.length} misiones y collage`,
        pendingLabel:
          momentsPendingCount > 0 ? `${momentsPendingCount} misión(es) incompleta(s)` : null,
        ready: playConfig.fourMoments.missions.length === 4 && momentsPendingCount === 0,
      },
      {
        id: 'secret_message',
        num: '04',
        title: 'El mensaje secreto',
        description: isClient
          ? 'Una frase especial de agradecimiento que tus invitados ordenarán antes de abrir la carta.'
          : 'Rompecabezas de palabras desordenadas seguido por la apertura cinematográfica de la carta.',
        countLabel: isClient
          ? `${secretWordCount} palabras configuradas`
          : `${secretWordCount} palabras · ${playConfig.secretMessage.durationSeconds}s`,
        pendingLabel: !secretReady ? 'Falta escribir frase o firma' : null,
        ready: secretReady,
      },
      {
        id: 'podium',
        num: '05',
        title: 'Gran final',
        description: isClient
          ? 'Define los premios o detalles especiales para los ganadores de la noche.'
          : 'Podio oficial para quienes completen los 4 juegos y sorteo criptográfico único en caso de empate.',
        countLabel: `${playConfig.podiumPrizesCount} posición(es) premiadas`,
        pendingLabel: !prizesReady ? 'Falta detallar premios del podio' : null,
        ready: prizesReady,
      },
    ];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-champagne/25 pb-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
              {isClient ? 'Personalización de Entretenimiento' : 'Fase 2 · Editor Compartido de Juegos'}
            </p>
            <h3 className="font-serif text-2xl font-semibold text-emeraldDeep">
              {isClient ? 'Prepara las experiencias de tu celebración' : 'Experiencias de Aurevia Play'}
            </h3>
          </div>
          {onOpenBank && (
            <button
              type="button"
              onClick={() => onOpenBank('trivia')}
              className="inline-flex items-center gap-1.5 rounded-full border border-champagne/50 bg-ivory-soft px-3.5 py-1.5 text-xs font-semibold text-emeraldDeep transition hover:bg-champagne/15"
            >
              <BookOpen className="h-3.5 w-3.5 text-champagne-dark" />
              Explorar banco de ideas
            </button>
          )}
        </div>

        <div className="divide-y divide-champagne/25 rounded-3xl border border-champagne/35 bg-white">
          {cards.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between gap-4 p-5 transition hover:bg-ivory-soft/50 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-4">
                <span className="font-serif text-3xl font-semibold leading-none text-champagne-dark">
                  {c.num}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-serif text-xl font-semibold text-emeraldDeep">
                      {c.title}
                    </h4>
                    {c.ready ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 border border-emerald-200">
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                        Configurado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 border border-amber-200">
                        <AlertCircle className="h-3 w-3 text-amber-600" />
                        Pendiente
                      </span>
                    )}
                  </div>
                  <p className="mt-1 max-w-xl text-xs leading-relaxed text-graphite-muted">
                    {c.description}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]">
                    <span className="font-medium text-emeraldDeep">{c.countLabel}</span>
                    {c.pendingLabel && (
                      <span className="font-semibold text-amber-700">· {c.pendingLabel}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onFocusChange(c.id);
                    if (c.id === 'trivia') setTestingTriviaOpen(true);
                    if (c.id === 'dilemma') setTestingDilemmaOpen(true);
                    if (c.id === 'secret_message') setSecretPreviewMode('cinematic');
                    if (c.id === 'podium') setPodiumPreviewMode('podium');
                  }}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Vista previa
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => onFocusChange(c.id)}
                >
                  Personalizar
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * CABECERA DE RETORNO AL HUB DE JUEGOS
   * ═══════════════════════════════════════════════════════════════════════════ */
  const renderBackHeader = (code: string, title: string, subtitle: string) => (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-champagne/25 pb-3.5">
      <div>
        <button
          type="button"
          onClick={() => onFocusChange('hub')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emeraldDeep hover:text-champagne-dark"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a los cinco desafíos
        </button>
        <div className="mt-1 flex items-baseline gap-2.5">
          <span className="font-serif text-xl font-semibold text-champagne-dark">{code}.</span>
          <h3 className="font-serif text-2xl font-semibold text-emeraldDeep">{title}</h3>
        </div>
        <p className="text-xs text-graphite-muted">{subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'trivia', label: '01 Trivia' },
            { id: 'dilemma', label: '02 Dilema' },
            { id: 'four_moments', label: '03 Fotos' },
            { id: 'secret_message', label: '04 Secreto' },
            { id: 'podium', label: '05 Premios' },
          ] as const
        ).map((nav) => (
          <button
            key={nav.id}
            type="button"
            onClick={() => onFocusChange(nav.id)}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
              focus === nav.id
                ? 'bg-emeraldDeep text-ivory'
                : 'border border-champagne/30 bg-ivory-soft text-graphite-muted hover:text-emeraldDeep'
            }`}
          >
            {nav.label}
          </button>
        ))}
      </div>
    </div>
  );

  /* ═══════════════════════════════════════════════════════════════════════════
   * 01. EDITOR DE TRIVIA — ¿CUÁNTO ME CONOCES? (SECCIÓN 8)
   * ═══════════════════════════════════════════════════════════════════════════ */
  if (focus === 'trivia') {
    return (
      <div className="space-y-5">
        {renderBackHeader(
          '01',
          '¿Cuánto me conoces?',
          isClient
            ? 'Escribe preguntas sobre los protagonistas de la celebración y marca la respuesta correcta.'
            : 'Gestiona la lista numerada de preguntas, opciones A–D, respuestas oficiales protegidas y tiempos.',
        )}

        {/* Acciones rápidas de Banco e Importación */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-champagne/30 bg-ivory-soft px-4 py-3">
          <p className="text-xs text-graphite-muted">
            <strong>{playConfig.trivia.questions.length}</strong> preguntas en el evento · La última pregunta otorga automáticamente <strong>doble puntuación (×2)</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            {onOpenBank && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isCompetitiveLocked}
                onClick={() => onOpenBank('trivia')}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Banco de preguntas
              </Button>
            )}
            {onOpenImport && !isClient && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isCompetitiveLocked}
                onClick={() => onOpenImport('trivia')}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Importar CSV / Excel
              </Button>
            )}
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={isCompetitiveLocked}
              onClick={addNewTriviaQuestion}
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar pregunta
            </Button>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          {/* Panel izquierdo: Lista numerada de preguntas */}
          <div className="space-y-2 xl:col-span-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
              Lista de preguntas ({playConfig.trivia.questions.length})
            </p>
            <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {playConfig.trivia.questions.map((q, idx) => {
                const isSelected = idx === safeTriviaIdx;
                const isLast = idx === playConfig.trivia.questions.length - 1;
                const isComplete =
                  q.prompt.trim().length >= 5 &&
                  q.options.every((o) => o.trim().length > 0) &&
                  q.correctConfirmed !== false;

                return (
                  <div
                    key={q.id}
                    onClick={() => setActiveTriviaIdx(idx)}
                    className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                      isSelected
                        ? 'border-emeraldDeep bg-ivory-soft shadow-sm'
                        : 'border-champagne/30 bg-white hover:border-champagne'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emeraldDeep text-[11px] font-bold text-ivory">
                          {idx + 1}
                        </span>
                        {isLast && (
                          <span className="rounded-full bg-champagne/25 px-2 py-0.5 text-[10px] font-bold uppercase text-emeraldDeep">
                            Final ×2
                          </span>
                        )}
                        {isComplete ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Lista
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700">
                            <AlertCircle className="h-3 w-3" />
                            Pendiente
                          </span>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={isCompetitiveLocked || idx === 0}
                          onClick={() => moveTriviaQuestion(idx, -1)}
                          className="rounded p-1 text-graphite-muted hover:bg-white hover:text-emeraldDeep disabled:opacity-30"
                          title="Subir pregunta"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isCompetitiveLocked || idx === playConfig.trivia.questions.length - 1}
                          onClick={() => moveTriviaQuestion(idx, 1)}
                          className="rounded p-1 text-graphite-muted hover:bg-white hover:text-emeraldDeep disabled:opacity-30"
                          title="Bajar pregunta"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isCompetitiveLocked}
                          onClick={() => duplicateTriviaQuestion(idx)}
                          className="rounded p-1 text-graphite-muted hover:bg-white hover:text-emeraldDeep disabled:opacity-30"
                          title="Duplicar pregunta"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isCompetitiveLocked || playConfig.trivia.questions.length <= 1}
                          onClick={() => removeTriviaQuestion(idx)}
                          className="rounded p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                          title="Eliminar pregunta"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs font-semibold text-emeraldDeep">
                      {q.prompt.trim() || 'Escribe el enunciado de esta pregunta…'}
                    </p>
                    <p className="mt-1 text-[11px] text-graphite-muted">
                      {q.correctConfirmed === false ? (
                        <span className="font-semibold text-amber-700">
                          Sin respuesta oficial confirmada
                        </span>
                      ) : (
                        <>
                          Respuesta oficial:{' '}
                          <strong className="text-emerald-700">
                            {['A', 'B', 'C', 'D'][q.correctIndex]}.{' '}
                            {q.options[q.correctIndex] || '—'}
                          </strong>
                        </>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Panel derecho: Editor de la pregunta seleccionada */}
          {currentTrivia && (
            <div className="space-y-4 rounded-3xl border border-champagne/35 bg-white p-5 xl:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-champagne-dark">
                    Editando pregunta {safeTriviaIdx + 1} de {playConfig.trivia.questions.length}
                  </span>
                  <h4 className="font-serif text-xl font-semibold text-emeraldDeep">
                    {isClient
                      ? 'Escribe una pregunta sobre los protagonistas de la celebración'
                      : 'Enunciado y cuatro opciones de respuesta'}
                  </h4>
                </div>
                <Button
                  type="button"
                  variant="champagne"
                  size="sm"
                  onClick={() => {
                    setTriviaSimParticipant(buildSandboxParticipant());
                    setTriviaSimPhase('open');
                    setTestingTriviaOpen((v) => !v);
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  {testingTriviaOpen ? 'Cerrar prueba' : 'Probar esta pregunta'}
                </Button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                  Pregunta *
                </label>
                <textarea
                  rows={2}
                  disabled={isCompetitiveLocked}
                  value={currentTrivia.prompt}
                  onChange={(e) =>
                    updateTriviaQuestion(safeTriviaIdx, { prompt: e.target.value })
                  }
                  placeholder="Ej. ¿Dónde se conocieron Valeria y Alejandro?"
                  className="mt-1.5 w-full rounded-2xl border border-champagne/45 bg-ivory-soft px-4 py-3 font-serif text-lg text-emeraldDeep outline-none focus:border-emeraldDeep disabled:opacity-60"
                />
              </div>

              {/* Cuatro opciones con selector circular explícito */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                    {isClient
                      ? 'Opciones — Marca en el círculo la respuesta correcta *'
                      : 'Opciones de respuesta (selecciona el círculo de la Respuesta oficial) *'}
                  </span>
                  {currentTrivia.correctConfirmed === false && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                      Falta confirmar respuesta oficial
                    </span>
                  )}
                </div>

                {(['A', 'B', 'C', 'D'] as const).map((letter, optIdx) => {
                  const idxTyped = optIdx as 0 | 1 | 2 | 3;
                  const isOfficial =
                    currentTrivia.correctConfirmed !== false &&
                    currentTrivia.correctIndex === idxTyped;

                  return (
                    <div
                      key={letter}
                      className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                        isOfficial
                          ? 'border-emerald-500 bg-emerald-50/60'
                          : 'border-champagne/35 bg-ivory-soft/60'
                      }`}
                    >
                      {/* Selector circular explícito para definir la respuesta correcta */}
                      <button
                        type="button"
                        disabled={isCompetitiveLocked}
                        aria-label={`Marcar opción ${letter} como respuesta oficial`}
                        onClick={() =>
                          updateTriviaQuestion(safeTriviaIdx, {
                            correctIndex: idxTyped,
                            correctConfirmed: true,
                          })
                        }
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition ${
                          isOfficial
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                            : 'border-stone-400 bg-white text-transparent hover:border-emerald-600'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                      </button>

                      <span className="w-5 shrink-0 font-serif text-base font-bold text-emeraldDeep">
                        {letter}.
                      </span>

                      <input
                        type="text"
                        disabled={isCompetitiveLocked}
                        value={currentTrivia.options[optIdx]}
                        onChange={(e) => {
                          const nextOpts = [...currentTrivia.options] as [
                            string,
                            string,
                            string,
                            string,
                          ];
                          nextOpts[optIdx] = e.target.value;
                          updateTriviaQuestion(safeTriviaIdx, { options: nextOpts });
                        }}
                        placeholder={`Escribe la opción ${letter}…`}
                        className="min-w-0 flex-1 rounded-xl border border-transparent bg-white px-3 py-2 text-sm text-graphite outline-none focus:border-champagne"
                      />

                      {isOfficial && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                          <CheckCircle2 className="h-3 w-3" />
                          Respuesta oficial
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Configuración de tiempos generales y reglas inmutables */}
              {!isClient ? (
                <div className="grid gap-3 border-t border-champagne/25 pt-4 sm:grid-cols-3">
                  <Input
                    label="Tiempo normal (seg)"
                    type="number"
                    min={10}
                    max={60}
                    disabled={isCompetitiveLocked}
                    value={String(playConfig.trivia.questionSeconds)}
                    onChange={(e) =>
                      onUpdatePlay({
                        trivia: {
                          ...playConfig.trivia,
                          questionSeconds: Math.max(10, Math.min(60, Number(e.target.value) || 20)),
                        },
                      })
                    }
                  />
                  <Input
                    label="Pregunta final ×2 (seg)"
                    type="number"
                    min={15}
                    max={90}
                    disabled={isCompetitiveLocked}
                    value={String(playConfig.trivia.finalQuestionSeconds)}
                    onChange={(e) =>
                      onUpdatePlay({
                        trivia: {
                          ...playConfig.trivia,
                          finalQuestionSeconds: Math.max(
                            15,
                            Math.min(90, Number(e.target.value) || 30),
                          ),
                        },
                      })
                    }
                  />
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-champagne/35 bg-ivory-soft px-3.5 py-2.5 text-xs font-semibold text-emeraldDeep self-end">
                    <span>Avance automático</span>
                    <input
                      type="checkbox"
                      disabled={isCompetitiveLocked}
                      checked={playConfig.trivia.autoAdvance !== false}
                      onChange={(e) =>
                        onUpdatePlay({
                          trivia: { ...playConfig.trivia, autoAdvance: e.target.checked },
                        })
                      }
                    />
                  </label>
                </div>
              ) : null}

              <div className="rounded-2xl border border-champagne/30 bg-ivory-soft px-4 py-3 text-[11px] leading-relaxed text-graphite-muted">
                <strong className="text-emeraldDeep">Sistema oficial de puntuación:</strong> 1.º acierto
                1.000 pts · 2.º seguido 1.100 pts · 3.º seguido 1.200 pts · 4.º+ seguido 1.300 pts ·
                Incorrecta 0 pts (reinicia racha) · Última pregunta otorga doble puntuación (×2), sin
                penalización por velocidad.
              </div>

              {/* Sandbox real reutilizando PlayV2TriviaGame */}
              {testingTriviaOpen && (
                <div className="space-y-3 rounded-3xl border-2 border-champagne bg-[#141A18] p-4 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-champagne">
                      Simulación aislada con componente real (no modifica datos reales)
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setTriviaSimParticipant(buildSandboxParticipant());
                          setTriviaSimPhase('open');
                        }}
                        className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold hover:bg-white/20"
                      >
                        Reiniciar intento
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTriviaSimPhase((p) => (p === 'open' ? 'reveal' : 'open'))
                        }
                        className="rounded-full bg-champagne px-3 py-1 text-[11px] font-bold text-stone-950"
                      >
                        {triviaSimPhase === 'open' ? 'Simular revelación' : 'Volver a reloj'}
                      </button>
                    </div>
                  </div>

                  <PlayV2TriviaGame
                    config={playConfig}
                    state={triviaSandboxState}
                    participant={triviaSimParticipant}
                    theme={theme}
                    onSubmitAnswer={(qId, selIdx) => {
                      const isFinal =
                        safeTriviaIdx === playConfig.trivia.questions.length - 1;
                      const isCorrect = currentTrivia.correctIndex === selIdx;
                      const pts = isCorrect ? (isFinal ? 2000 : 1000) : 0;
                      setTriviaSimParticipant((prev) => ({
                        ...prev,
                        triviaStreak: isCorrect ? 1 : 0,
                        totalPoints: pts,
                        triviaAnswers: [
                          {
                            questionId: qId,
                            selectedIndex: selIdx,
                            isCorrect,
                            streakAfter: isCorrect ? 1 : 0,
                            pointsAwarded: pts,
                            answeredAtMs: Date.now(),
                          },
                        ],
                      }));
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 02. EDITOR DE EL GRAN DILEMA (SECCIÓN 9)
   * ═══════════════════════════════════════════════════════════════════════════ */
  if (focus === 'dilemma') {
    return (
      <div className="space-y-5">
        {renderBackHeader(
          '02',
          'El gran dilema',
          isClient
            ? 'Plantea dos opciones y marca cuál es la respuesta real de los protagonistas.'
            : 'Configura duelos de predicción con fotografías opcionales, respuesta oficial predefinida y explicación.',
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-champagne/30 bg-ivory-soft px-4 py-3">
          <p className="text-xs text-graphite-muted">
            <strong>{playConfig.dilemma.items.length}</strong> dilemas configurados · Cada acierto suma{' '}
            <strong>500 puntos</strong> según la respuesta oficial (nunca gana automáticamente la mayoría).
          </p>
          <div className="flex flex-wrap gap-2">
            {onOpenBank && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isCompetitiveLocked}
                onClick={() => onOpenBank('dilemma')}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Ideas de dilemas
              </Button>
            )}
            {onOpenImport && !isClient && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isCompetitiveLocked}
                onClick={() => onOpenImport('dilemma')}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Importar CSV / Excel
              </Button>
            )}
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={isCompetitiveLocked}
              onClick={addNewDilemma}
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar dilema
            </Button>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          {/* Lista numerada */}
          <div className="space-y-2 xl:col-span-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
              Dilemas del evento ({playConfig.dilemma.items.length})
            </p>
            <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
              {playConfig.dilemma.items.map((d, idx) => {
                const isSelected = idx === safeDilemmaIdx;
                const isComplete =
                  d.prompt.trim().length >= 5 &&
                  d.optionALabel.trim().length > 0 &&
                  d.optionBLabel.trim().length > 0 &&
                  d.officialConfirmed !== false;

                return (
                  <div
                    key={d.id}
                    onClick={() => setActiveDilemmaIdx(idx)}
                    className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                      isSelected
                        ? 'border-emeraldDeep bg-ivory-soft shadow-sm'
                        : 'border-champagne/30 bg-white hover:border-champagne'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emeraldDeep text-[11px] font-bold text-ivory">
                          {idx + 1}
                        </span>
                        {isComplete ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Listo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700">
                            <AlertCircle className="h-3 w-3" />
                            Pendiente
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled={isCompetitiveLocked || idx === 0}
                          onClick={() => moveDilemma(idx, -1)}
                          className="rounded p-1 text-graphite-muted hover:text-emeraldDeep disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isCompetitiveLocked || idx === playConfig.dilemma.items.length - 1}
                          onClick={() => moveDilemma(idx, 1)}
                          className="rounded p-1 text-graphite-muted hover:text-emeraldDeep disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isCompetitiveLocked}
                          onClick={() => duplicateDilemma(idx)}
                          className="rounded p-1 text-graphite-muted hover:text-emeraldDeep disabled:opacity-30"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isCompetitiveLocked || playConfig.dilemma.items.length <= 1}
                          onClick={() => removeDilemma(idx)}
                          className="rounded p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs font-semibold text-emeraldDeep">
                      {d.prompt.trim() || 'Escribe el dilema…'}
                    </p>
                    <p className="mt-1 text-[11px] text-graphite-muted">
                      {d.optionALabel || 'Opción A'} vs {d.optionBLabel || 'Opción B'} ·{' '}
                      {d.officialConfirmed === false ? (
                        <strong className="text-amber-700">Sin respuesta oficial</strong>
                      ) : (
                        <strong className="text-emerald-700">
                          Oficial: {d.officialIndex === 0 ? d.optionALabel : d.optionBLabel}
                        </strong>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Formulario de edición del dilema */}
          {currentDilemma && (
            <div className="space-y-4 rounded-3xl border border-champagne/35 bg-white p-5 xl:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-champagne-dark">
                    Dilema {safeDilemmaIdx + 1} de {playConfig.dilemma.items.length}
                  </span>
                  <h4 className="font-serif text-xl font-semibold text-emeraldDeep">
                    Pregunta, dos opciones enfrentadas y veredicto oficial
                  </h4>
                </div>
                <Button
                  type="button"
                  variant="champagne"
                  size="sm"
                  onClick={() => {
                    setDilemmaSimParticipant(buildSandboxParticipant());
                    setDilemmaSimPhase('voting');
                    setTestingDilemmaOpen((v) => !v);
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  {testingDilemmaOpen ? 'Cerrar prueba' : 'Probar este dilema'}
                </Button>
              </div>

              <Input
                label="Pregunta del dilema *"
                disabled={isCompetitiveLocked}
                value={currentDilemma.prompt}
                onChange={(e) => updateDilemmaItem(safeDilemmaIdx, { prompt: e.target.value })}
                placeholder="Ej. ¿Quién es más romántico?"
              />

              <div className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    {
                      side: 'A' as const,
                      idx: 0 as const,
                      label: currentDilemma.optionALabel,
                      photo: currentDilemma.optionAPhotoUrl,
                    },
                    {
                      side: 'B' as const,
                      idx: 1 as const,
                      label: currentDilemma.optionBLabel,
                      photo: currentDilemma.optionBPhotoUrl,
                    },
                  ] as const
                ).map((opt) => {
                  const isOfficial =
                    currentDilemma.officialConfirmed !== false &&
                    currentDilemma.officialIndex === opt.idx;

                  return (
                    <div
                      key={opt.side}
                      className={`space-y-3 rounded-2xl border p-4 transition ${
                        isOfficial
                          ? 'border-emerald-500 bg-emerald-50/50'
                          : 'border-champagne/35 bg-ivory-soft/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          disabled={isCompetitiveLocked}
                          onClick={() =>
                            updateDilemmaItem(safeDilemmaIdx, {
                              officialIndex: opt.idx,
                              officialConfirmed: true,
                            })
                          }
                          className="inline-flex items-center gap-2 text-xs font-bold"
                        >
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                              isOfficial
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-stone-400 bg-white text-transparent'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-emeraldDeep">Opción {opt.side}</span>
                        </button>

                        {isOfficial && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            <CheckCircle2 className="h-3 w-3" />
                            Respuesta oficial
                          </span>
                        )}
                      </div>

                      <input
                        type="text"
                        disabled={isCompetitiveLocked}
                        value={opt.label}
                        onChange={(e) =>
                          updateDilemmaItem(
                            safeDilemmaIdx,
                            opt.side === 'A'
                              ? { optionALabel: e.target.value }
                              : { optionBLabel: e.target.value },
                          )
                        }
                        placeholder={opt.side === 'A' ? 'Ej. Valeria' : 'Ej. Alejandro'}
                        className="w-full rounded-xl border border-champagne/40 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-emeraldDeep"
                      />

                      {opt.photo ? (
                        <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-champagne/30">
                          <img src={opt.photo} alt={opt.label} className="h-full w-full object-cover" />
                          <button
                            type="button"
                            disabled={isCompetitiveLocked}
                            onClick={() =>
                              updateDilemmaItem(
                                safeDilemmaIdx,
                                opt.side === 'A'
                                  ? { optionAPhotoUrl: undefined }
                                  : { optionBPhotoUrl: undefined },
                              )
                            }
                            className="absolute right-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-semibold text-white"
                          >
                            Quitar foto
                          </button>
                        </div>
                      ) : (
                        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-champagne/60 bg-white py-3 text-xs font-semibold text-emeraldDeep hover:bg-ivory-soft">
                          <ImagePlus className="h-4 w-4 text-champagne-dark" />
                          Fotografía opcional ({opt.side})
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={isCompetitiveLocked}
                            onChange={(e) => void handleDilemmaPhotoUpload(safeDilemmaIdx, opt.side, e)}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>

              <Input
                label="Explicación opcional (se muestra al revelar el veredicto)"
                disabled={isCompetitiveLocked}
                value={currentDilemma.explanation ?? ''}
                onChange={(e) => updateDilemmaItem(safeDilemmaIdx, { explanation: e.target.value })}
                placeholder="Ej. Siempre prepara las sorpresas de aniversario."
              />

              {!isClient && (
                <div className="grid gap-3 border-t border-champagne/25 pt-4 sm:grid-cols-2">
                  <Input
                    label="Tiempo de votación (segundos)"
                    type="number"
                    min={10}
                    max={45}
                    disabled={isCompetitiveLocked}
                    value={String(playConfig.dilemma.roundSeconds)}
                    onChange={(e) =>
                      onUpdatePlay({
                        dilemma: {
                          ...playConfig.dilemma,
                          roundSeconds: Math.max(10, Math.min(45, Number(e.target.value) || 15)),
                        },
                      })
                    }
                  />
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-champagne/35 bg-ivory-soft px-3.5 py-2.5 text-xs font-semibold text-emeraldDeep self-end">
                    <span>Avance automático</span>
                    <input
                      type="checkbox"
                      disabled={isCompetitiveLocked}
                      checked={playConfig.dilemma.autoAdvance !== false}
                      onChange={(e) =>
                        onUpdatePlay({
                          dilemma: { ...playConfig.dilemma, autoAdvance: e.target.checked },
                        })
                      }
                    />
                  </label>
                </div>
              )}

              {testingDilemmaOpen && (
                <div className="space-y-3 rounded-3xl border-2 border-champagne bg-[#141A18] p-4 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Datos simulados de demostración · No modifica resultados reales
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'voting', label: '1. Votación' },
                          { id: 'percentages', label: '2. Suspenso %' },
                          { id: 'reveal', label: '3. Veredicto Oficial' },
                        ] as const
                      ).map((ph) => (
                        <button
                          key={ph.id}
                          type="button"
                          onClick={() => setDilemmaSimPhase(ph.id)}
                          className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                            dilemmaSimPhase === ph.id
                              ? 'bg-champagne text-stone-950'
                              : 'bg-white/10 text-white'
                          }`}
                        >
                          {ph.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <PlayV2DilemmaGame
                    config={playConfig}
                    state={dilemmaSandboxState}
                    participant={dilemmaSimParticipant}
                    theme={theme}
                    onSubmitVote={(dId, selIdx) => {
                      const ok = currentDilemma.officialIndex === selIdx;
                      setDilemmaSimParticipant((prev) => ({
                        ...prev,
                        totalPoints: ok ? 500 : 0,
                        dilemmaVotes: [
                          {
                            dilemmaId: dId,
                            selectedIndex: selIdx,
                            isCorrect: ok,
                            pointsAwarded: ok ? 500 : 0,
                            votedAtMs: Date.now(),
                          },
                        ],
                      }));
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 03. EDITOR DE CUATRO MOMENTOS Y COLLAGE (SECCIÓN 10)
   * ═══════════════════════════════════════════════════════════════════════════ */
  if (focus === 'four_moments') {
    const customFrames = invitationConfig.photoLive?.frames ?? [];
    const frameChoices = [
      ...BUILTIN_FRAME_STYLES,
      ...customFrames.map((f) => ({ id: f.id, label: `Marco del evento: ${f.name}` })),
    ];

    return (
      <div className="space-y-5">
        {renderBackHeader(
          '03',
          'Cuatro momentos',
          'Personaliza las cuatro misiones fotográficas conectadas con Photo Live y el collage descargable.',
        )}

        <div className="grid gap-4 rounded-2xl border border-champagne/35 bg-ivory-soft p-4 sm:grid-cols-2">
          <label className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-xs font-semibold text-emeraldDeep">
            <span>¿La celebración incluye Hora Loca? (bloquea la misión 04 hasta activarla)</span>
            <input
              type="checkbox"
              disabled={isCompetitiveLocked}
              checked={playConfig.fourMoments.hasHoraLoca}
              onChange={(e) =>
                onUpdatePlay({
                  fourMoments: { ...playConfig.fourMoments, hasHoraLoca: e.target.checked },
                })
              }
            />
          </label>

          {!playConfig.fourMoments.hasHoraLoca ? (
            <Input
              label="Nombre del momento especial equivalente (Misión 04)"
              disabled={isCompetitiveLocked}
              value={playConfig.fourMoments.equivalentTitle}
              onChange={(e) =>
                onUpdatePlay({
                  fourMoments: { ...playConfig.fourMoments, equivalentTitle: e.target.value },
                })
              }
              placeholder="Ej. Brindis Estelar o Apertura de Pista"
            />
          ) : (
            <div className="flex items-center rounded-xl bg-white px-4 py-3 text-xs text-graphite-muted">
              Las misiones 01, 02 y 03 están abiertas simultáneamente; la 04 se desbloquea en vivo al activar la Hora Loca.
            </div>
          )}
        </div>

        {/* Tarjetas de edición de las 4 misiones */}
        <div className="grid gap-4 md:grid-cols-2">
          {playConfig.fourMoments.missions.map((mission, idx) => {
            const isFourth = mission.key === 'hora_loca';
            return (
              <div
                key={mission.key}
                className="space-y-3 rounded-3xl border border-champagne/35 bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif text-lg font-bold text-champagne-dark">
                    Momento 0{idx + 1}
                  </span>
                  {isFourth ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800 border border-amber-200">
                      <Lock className="h-3 w-3" />
                      {playConfig.fourMoments.hasHoraLoca
                        ? 'Bloqueada hasta Hora Loca'
                        : 'Momento especial equivalente'}
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                      Disponible desde apertura
                    </span>
                  )}
                </div>

                <Input
                  label="Título de la misión *"
                  disabled={isCompetitiveLocked}
                  value={mission.title}
                  onChange={(e) => {
                    const next = [...playConfig.fourMoments.missions];
                    next[idx] = { ...mission, title: e.target.value };
                    onUpdatePlay({
                      fourMoments: { ...playConfig.fourMoments, missions: next },
                    });
                  }}
                />

                <Input
                  label="Descripción breve *"
                  disabled={isCompetitiveLocked}
                  value={mission.description}
                  onChange={(e) => {
                    const next = [...playConfig.fourMoments.missions];
                    next[idx] = { ...mission, description: e.target.value };
                    onUpdatePlay({
                      fourMoments: { ...playConfig.fourMoments, missions: next },
                    });
                  }}
                />

                <Input
                  label="Instrucciones para el invitado"
                  disabled={isCompetitiveLocked}
                  value={mission.guestInstructions ?? ''}
                  onChange={(e) => {
                    const next = [...playConfig.fourMoments.missions];
                    next[idx] = { ...mission, guestInstructions: e.target.value };
                    onUpdatePlay({
                      fourMoments: { ...playConfig.fourMoments, missions: next },
                    });
                  }}
                  placeholder="Ej. Reúne a tu mesa y sonríe para el álbum oficial."
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-emeraldDeep">
                      Icono editorial
                    </label>
                    <select
                      disabled={isCompetitiveLocked}
                      value={mission.iconKey ?? 'camera'}
                      onChange={(e) => {
                        const next = [...playConfig.fourMoments.missions];
                        next[idx] = {
                          ...mission,
                          iconKey: e.target.value as PlayV2MissionIconKey,
                        };
                        onUpdatePlay({
                          fourMoments: { ...playConfig.fourMoments, missions: next },
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-champagne/40 bg-ivory-soft px-2.5 py-2 text-xs"
                    >
                      {MISSION_ICON_OPTIONS.map((ic) => (
                        <option key={ic.key} value={ic.key}>
                          {ic.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-emeraldDeep">
                      Marco fotográfico
                    </label>
                    <select
                      disabled={isCompetitiveLocked}
                      value={mission.frameStyleId ?? 'signature_gold'}
                      onChange={(e) => {
                        const next = [...playConfig.fourMoments.missions];
                        next[idx] = { ...mission, frameStyleId: e.target.value };
                        onUpdatePlay({
                          fourMoments: { ...playConfig.fourMoments, missions: next },
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-champagne/40 bg-ivory-soft px-2.5 py-2 text-xs"
                    >
                      {frameChoices.map((fr) => (
                        <option key={fr.id} value={fr.id}>
                          {fr.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Configuración y vista previa real del Collage descargable */}
        <div className="rounded-3xl border border-champagne/40 bg-ivory-soft p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-champagne-dark">
                Recuerdo Editorial Descargable
              </p>
              <h4 className="font-serif text-xl font-semibold text-emeraldDeep">
                Configuración del Collage Oficial (1080 × 1080 y 1080 × 1920)
              </h4>
              <p className="text-xs text-graphite-muted">
                Puntuación oficial inmutable: 250 pts por foto aprobada + 500 pts al completar las 4 (máximo 1.500 pts, sin duplicar al reemplazar).
              </p>
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={collageGenerating && collagePreviewFormat === 'square_1080'}
                onClick={() => void handlePreviewCollage('square_1080')}
              >
                Probar 1080 × 1080
              </Button>
              <Button
                type="button"
                variant="champagne"
                size="sm"
                isLoading={collageGenerating && collagePreviewFormat === 'story_1080_1920'}
                onClick={() => void handlePreviewCollage('story_1080_1920')}
              >
                Probar 1080 × 1920
              </Button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {(
              [
                { key: 'showMonogram' as const, label: 'Mostrar monograma en collage' },
                { key: 'showEventTitle' as const, label: 'Mostrar nombre del evento' },
                { key: 'showDate' as const, label: 'Mostrar fecha de celebración' },
              ] as const
            ).map((tg) => (
              <label
                key={tg.key}
                className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 text-xs font-medium text-emeraldDeep"
              >
                <span>{tg.label}</span>
                <input
                  type="checkbox"
                  checked={playConfig.fourMoments.collageSettings?.[tg.key] !== false}
                  onChange={(e) =>
                    onUpdatePlay({
                      fourMoments: {
                        ...playConfig.fourMoments,
                        collageSettings: {
                          defaultFormat:
                            playConfig.fourMoments.collageSettings?.defaultFormat ??
                            'story_1080_1920',
                          showEventTitle:
                            playConfig.fourMoments.collageSettings?.showEventTitle ?? true,
                          showDate: playConfig.fourMoments.collageSettings?.showDate ?? true,
                          showMonogram:
                            playConfig.fourMoments.collageSettings?.showMonogram ?? true,
                          [tg.key]: e.target.checked,
                        },
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>

          {collagePreviewUrl && (
            <div className="mt-5 flex flex-col items-center rounded-2xl bg-[#111615] p-5">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-champagne">
                Vista previa real generada ({collagePreviewFormat === 'square_1080' ? '1080 × 1080' : '1080 × 1920'})
              </p>
              <img
                src={collagePreviewUrl}
                alt="Vista previa del collage"
                className="max-h-96 rounded-xl border border-champagne/40 object-contain shadow-xl"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 04. EDITOR DE EL MENSAJE SECRETO (SECCIÓN 11)
   * ═══════════════════════════════════════════════════════════════════════════ */
  if (focus === 'secret_message') {
    const isRecommendedRange = secretWordCount >= 5 && secretWordCount <= 10;
    const secretSandboxState: PlayV2EngineState = {
      ...createInitialPlayV2State({
        eventSlug: 'sandbox-secret',
        eventTitle: invitationConfig.title || 'Vista Previa',
        honorees: invitationConfig.honorees || 'Protagonistas',
        eventDateLabel: 'Simulación de Estudio',
      }),
      status: 'running',
      secretMessagePhase: secretPreviewMode === 'cinematic' ? 'revealed' : 'open',
      secretMessageOpenedAtMs: Date.now(),
      participants: {
        [secretSimParticipant.id]: secretSimParticipant,
      },
    };

    return (
      <div className="space-y-5">
        {renderBackHeader(
          '04',
          'El mensaje secreto',
          isClient
            ? 'Escribe un mensaje especial para tus invitados; el sistema desordenará las palabras automáticamente.'
            : 'Configura la dedicatoria, firma, contador de palabras y apertura cinematográfica.',
        )}

        <div className="space-y-4 rounded-3xl border border-champagne/35 bg-white p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                {isClient
                  ? 'Escribe un mensaje especial para tus invitados *'
                  : 'Frase corta de agradecimiento *'}
              </label>
              <span
                className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${
                  secretWordCount < 2
                    ? 'bg-rose-100 text-rose-800'
                    : isRecommendedRange
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                }`}
              >
                {secretWordCount} {secretWordCount === 1 ? 'palabra' : 'palabras'}{' '}
                {isRecommendedRange ? '· Extensión ideal (5–10)' : '· Recomendado: 5 a 10 palabras'}
              </span>
            </div>

            <textarea
              rows={2}
              disabled={isCompetitiveLocked}
              value={playConfig.secretMessage.phrase}
              onChange={(e) =>
                onUpdatePlay({
                  secretMessage: { ...playConfig.secretMessage, phrase: e.target.value },
                })
              }
              placeholder="Ej. Gracias por ser parte de nuestra felicidad"
              className="mt-2 w-full rounded-2xl border border-champagne/45 bg-ivory-soft px-4 py-3 font-serif text-xl italic text-emeraldDeep outline-none focus:border-emeraldDeep"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Firma de los organizadores o protagonistas *"
              disabled={isCompetitiveLocked}
              value={playConfig.secretMessage.signature}
              onChange={(e) =>
                onUpdatePlay({
                  secretMessage: { ...playConfig.secretMessage, signature: e.target.value },
                })
              }
              placeholder="Ej. Valeria & Alejandro"
            />

            <Input
              label="Monograma en sello de la carta"
              disabled={isCompetitiveLocked}
              value={playConfig.secretMessage.monogramOverride ?? invitationConfig.monogram ?? ''}
              onChange={(e) =>
                onUpdatePlay({
                  secretMessage: { ...playConfig.secretMessage, monogramOverride: e.target.value },
                })
              }
              placeholder="Ej. V & A"
            />

            {!isClient && (
              <>
                <Input
                  label="Tiempo para descifrar (segundos)"
                  type="number"
                  min={15}
                  max={120}
                  disabled={isCompetitiveLocked}
                  value={String(playConfig.secretMessage.durationSeconds)}
                  onChange={(e) =>
                    onUpdatePlay({
                      secretMessage: {
                        ...playConfig.secretMessage,
                        durationSeconds: Math.max(15, Math.min(120, Number(e.target.value) || 45)),
                      },
                    })
                  }
                />

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                    Estilo de presentación cinematográfica
                  </label>
                  <select
                    value={playConfig.secretMessage.cinematicStyle ?? 'wax_envelope'}
                    onChange={(e) =>
                      onUpdatePlay({
                        secretMessage: {
                          ...playConfig.secretMessage,
                          cinematicStyle: e.target.value as
                            | 'wax_envelope'
                            | 'royal_parchment'
                            | 'minimal_card',
                        },
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2.5 text-xs"
                  >
                    <option value="wax_envelope">Sobre con sello de lacre editorial</option>
                    <option value="royal_parchment">Pergamino solemne de gala</option>
                    <option value="minimal_card">Papelería fina minimalista</option>
                  </select>
                </div>
              </>
            )}
          </div>

          <label className="flex items-center justify-between rounded-xl bg-ivory-soft px-4 py-3 text-xs font-semibold text-emeraldDeep">
            <span>Reproducir acorde solemne autorizado al revelar la carta</span>
            <input
              type="checkbox"
              checked={playConfig.secretMessage.soundEnabled}
              onChange={(e) =>
                onUpdatePlay({
                  secretMessage: { ...playConfig.secretMessage, soundEnabled: e.target.checked },
                })
              }
            />
          </label>

          <p className="text-[11px] text-graphite-muted">
            Reglas oficiales: 45 segundos predeterminados · Intentos libres dentro del tiempo · Soporta palabras repetidas · 1.000 puntos por descifrar sin bonificación por velocidad.
          </p>

          {/* Dos vistas previas reales obligatorias (Sección 11) */}
          <div className="flex flex-wrap gap-2 border-t border-champagne/25 pt-4">
            <Button
              type="button"
              variant={secretPreviewMode === 'scramble' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => {
                setSecretSimParticipant(buildSandboxParticipant());
                setSecretPreviewMode((m) => (m === 'scramble' ? 'none' : 'scramble'));
              }}
            >
              <MailOpen className="h-3.5 w-3.5" />
              1. Vista previa: Ordenar palabras
            </Button>
            <Button
              type="button"
              variant={secretPreviewMode === 'cinematic' ? 'champagne' : 'outline'}
              size="sm"
              onClick={() =>
                setSecretPreviewMode((m) => (m === 'cinematic' ? 'none' : 'cinematic'))
              }
            >
              <Sparkles className="h-3.5 w-3.5" />
              2. Vista previa: Revelación cinematográfica
            </Button>
          </div>

          {secretPreviewMode !== 'none' && (
            <div className="rounded-3xl border-2 border-champagne bg-[#141A18] p-4">
              <div className="mb-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-champagne">
                <span>
                  {secretPreviewMode === 'scramble'
                    ? 'Prueba real de palabras desordenadas'
                    : 'Prueba real de carta abierta a invitados'}
                </span>
                <button
                  type="button"
                  onClick={() => setSecretSimParticipant(buildSandboxParticipant())}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reiniciar
                </button>
              </div>
              <PlayV2SecretMessageGame
                config={playConfig}
                state={secretSandboxState}
                participant={secretSimParticipant}
                theme={theme}
                onSubmitAttempt={(words) => {
                  const target = playConfig.secretMessage.phrase
                    .trim()
                    .toLowerCase()
                    .split(/\s+/)
                    .join(' ');
                  const solved = words.join(' ').trim().toLowerCase() === target;
                  if (solved) {
                    setSecretSimParticipant((prev) => ({
                      ...prev,
                      totalPoints: 1000,
                      secretMessageAttempt: {
                        submittedWords: words,
                        isSolved: true,
                        pointsAwarded: 1000,
                        submittedAtMs: Date.now(),
                      },
                    }));
                  }
                  return { solved };
                }}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   * 05. EDITOR DE PREMIOS Y GRAN FINAL (SECCIÓN 12)
   * ═══════════════════════════════════════════════════════════════════════════ */
  const handlePrizeCountChange = (count: 1 | 2 | 3) => {
    const defaults: Record<1 | 2 | 3, PlayV2PrizeTier> = {
      1: { rank: 1, label: '1° Puesto · Gran Campeón', prizeTitle: 'Premio Mayor de la Celebración' },
      2: { rank: 2, label: '2° Puesto · Segundo Lugar', prizeTitle: 'Reconocimiento Segundo Puesto' },
      3: { rank: 3, label: '3° Puesto · Tercer Lugar', prizeTitle: 'Reconocimiento Tercer Puesto' },
    };
    const nextPrizes: PlayV2PrizeTier[] = [];
    for (let r = 1 as 1 | 2 | 3; r <= count; r = (r + 1) as 1 | 2 | 3) {
      const existing = playConfig.prizes.find((p) => p.rank === r);
      nextPrizes.push(existing ?? defaults[r]);
    }
    onUpdatePlay({ podiumPrizesCount: count, prizes: nextPrizes });
  };

  // Datos ficticios claramente identificados para vista previa de podio y desempate
  const demoFictionalParticipants: Record<string, PlayV2Participant> = {
    'fict-1': {
      ...buildSandboxParticipant('Camila Montoya (Ficticio Demo)', 'Mesa 2'),
      id: 'fict-1',
      deviceCode: 'DEMO-01',
      totalPoints: 6200,
    },
    'fict-2': {
      ...buildSandboxParticipant('Andrés Restrepo (Ficticio Demo)', 'Mesa 5'),
      id: 'fict-2',
      deviceCode: 'DEMO-02',
      totalPoints: podiumPreviewMode === 'tiebreak' ? 6200 : 5700,
    },
    'fict-3': {
      ...buildSandboxParticipant('Sofía Cárdenas (Ficticio Demo)', 'Mesa 1'),
      id: 'fict-3',
      deviceCode: 'DEMO-03',
      totalPoints: 5100,
    },
  };

  const demoPodiumEntries: PlayV2PodiumEntry[] = playConfig.prizes
    .slice(0, playConfig.podiumPrizesCount)
    .map((pr, i) => ({
      rank: pr.rank,
      participant: Object.values(demoFictionalParticipants)[i],
      prizeTitle: pr.prizeTitle,
      wonByTiebreak: i === 0 && podiumPreviewMode === 'tiebreak',
    }));

  const demoPodiumState: PlayV2EngineState = {
    ...createInitialPlayV2State({
      eventSlug: 'sandbox-podium',
      eventTitle: invitationConfig.title || 'Vista Previa',
      honorees: invitationConfig.honorees || 'Protagonistas',
      eventDateLabel: 'Demostración Ficticia',
    }),
    status: 'closed',
    podiumFrozenAtMs: Date.now(),
    podiumRevealed: podiumPreviewMode === 'podium',
    participants: demoFictionalParticipants,
    activeTiebreakDisplay:
      podiumPreviewMode === 'tiebreak'
        ? {
            rank: 1,
            tiedPoints: 6200,
            candidateIds: ['fict-1', 'fict-2'],
            winnerId: 'fict-1',
            step: 'announced',
          }
        : null,
  };

  return (
    <div className="space-y-5">
      {renderBackHeader(
        '05',
        'Premios y Gran Final',
        'Define las posiciones premiadas y revisa las reglas oficiales inmutables de desempate.',
      )}

      {/* Selector de cantidad de posiciones premiadas */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-champagne/35 bg-ivory-soft px-4 py-3">
        <span className="text-xs font-semibold text-emeraldDeep">
          Cantidad de posiciones premiadas en el podio oficial:
        </span>
        <div className="flex gap-2">
          {([1, 2, 3] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              disabled={isCompetitiveLocked}
              onClick={() => handlePrizeCountChange(cnt)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                playConfig.podiumPrizesCount === cnt
                  ? 'bg-emeraldDeep text-ivory'
                  : 'border border-champagne/40 bg-white text-emeraldDeep'
              }`}
            >
              {cnt === 1 ? 'Solo 1.° Puesto' : cnt === 2 ? 'Top 2 Puestos' : 'Podio Completo (3)'}
            </button>
          ))}
        </div>
      </div>

      {/* Tarjetas de cada premio */}
      <div className="grid gap-4 md:grid-cols-3">
        {playConfig.prizes.slice(0, playConfig.podiumPrizesCount).map((prize, idx) => (
          <div
            key={prize.rank}
            className="space-y-3 rounded-3xl border border-champagne/35 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-lg font-bold text-champagne-dark">
                {prize.rank}° Puesto
              </span>
              <Crown className="h-4 w-4 text-champagne" />
            </div>

            <Input
              label="Premio o reconocimiento *"
              disabled={isCompetitiveLocked}
              value={prize.prizeTitle}
              onChange={(e) => {
                const next = [...playConfig.prizes];
                next[idx] = { ...prize, prizeTitle: e.target.value };
                onUpdatePlay({ prizes: next });
              }}
              placeholder="Ej. Cena Gourmet para Dos"
            />

            <Input
              label="Instrucciones para reclamar"
              disabled={isCompetitiveLocked}
              value={prize.claimInstructions ?? ''}
              onChange={(e) => {
                const next = [...playConfig.prizes];
                next[idx] = { ...prize, claimInstructions: e.target.value };
                onUpdatePlay({ prizes: next });
              }}
              placeholder="Ej. Reclamar junto al maestro de ceremonias."
            />

            <Input
              label="Imagen opcional (URL)"
              disabled={isCompetitiveLocked}
              value={prize.imageUrl ?? ''}
              onChange={(e) => {
                const next = [...playConfig.prizes];
                next[idx] = { ...prize, imageUrl: e.target.value };
                onUpdatePlay({ prizes: next });
              }}
              placeholder="/images/editorial/..."
            />
          </div>
        ))}
      </div>

      {/* Bloque permanente e inmutable de reglas oficiales (Sección 12) */}
      <div className="rounded-3xl border border-emeraldDeep/20 bg-ivory-soft p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-emeraldDeep">
          Reglas Oficiales Permanentes (Protegidas contra cambios accidentales)
        </p>
        <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-graphite">
          <li>• Solamente pueden acceder al podio los participantes que completaron los cuatro juegos.</li>
          <li>• La puntuación acumulada determina las posiciones oficiales.</li>
          <li>
            • En caso de empate, el ganador de la posición correspondiente será seleccionado al azar
            entre los dispositivos empatados (selección criptográfica única persistida).
          </li>
        </ul>
        <div className="mt-3 rounded-2xl border border-champagne/40 bg-white p-3.5 text-xs italic text-emeraldDeep">
          “{TIEBREAK_ANNOUNCEMENT_TEXT}”
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            variant={podiumPreviewMode === 'podium' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setPodiumPreviewMode((m) => (m === 'podium' ? 'none' : 'podium'))}
          >
            <Eye className="h-3.5 w-3.5" />
            Vista previa del podio
          </Button>
          <Button
            type="button"
            variant={podiumPreviewMode === 'tiebreak' ? 'champagne' : 'outline'}
            size="sm"
            onClick={() => setPodiumPreviewMode((m) => (m === 'tiebreak' ? 'none' : 'tiebreak'))}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Simular ceremonia de empate (ficticio)
          </Button>
        </div>

        {podiumPreviewMode !== 'none' && (
          <div className="mt-4 space-y-3 rounded-3xl border-2 border-champagne bg-[#141A18] p-4">
            <span className="inline-block rounded-full bg-amber-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Participantes ficticios claramente identificados · Solo demostración visual
            </span>
            <PlayV2PodiumDisplay
              state={demoPodiumState}
              podium={demoPodiumEntries}
              myParticipantId="fict-1"
              theme={theme}
            />
          </div>
        )}
      </div>
    </div>
  );
}
