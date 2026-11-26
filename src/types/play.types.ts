import { z } from 'zod';

export type ActivityType =
  | 'trivia_live'
  | 'table_battle'
  | 'photo_bingo'
  | 'vip_raffle'
  | 'dj_booth'
  | 'live_buzzer'
  | 'qr_hunter'
  | 'live_reactions';

export type ActivityStatus =
  | 'draft'
  | 'ready'
  | 'active'
  | 'paused'
  | 'closed'
  | 'cancelled';

export type ParticipationMode = 'individual' | 'team' | 'both';
export type ScoringMode = 'total' | 'average_eligible';
export type ReactionType = 'heart' | 'clap' | 'party' | 'star';

export const ACTIVITY_TYPE_META: Record<
  ActivityType,
  { label: string; shortLabel: string; description: string; badge: string }
> = {
  trivia_live: {
    label: 'Trivia Live',
    shortLabel: 'Trivia',
    description: 'Preguntas en tiempo real con temporizador de servidor y bonus por velocidad.',
    badge: 'Tiempo Real',
  },
  table_battle: {
    label: 'Batalla de Mesas',
    shortLabel: 'Batalla',
    description: 'Competencia por mesas con modo puntos totales o promedio por participante elegible.',
    badge: 'Equipos',
  },
  photo_bingo: {
    label: 'Bingo Fotográfico',
    shortLabel: 'Bingo',
    description: 'Tablero 3×3 de misiones fotográficas conectado a AUREVIA Memories con moderación.',
    badge: '3×3 Misiones',
  },
  vip_raffle: {
    label: 'Ruleta VIP',
    shortLabel: 'Ruleta',
    description: 'Sorteos gratuitos con selección aleatoria en servidor y animación sincronizada.',
    badge: 'Sorteo',
  },
  dj_booth: {
    label: 'Cabina DJ Interactiva',
    shortLabel: 'Cabina DJ',
    description: 'Solicitudes musicales, votos con límite y control de reproducción por el DJ.',
    badge: 'Música',
  },
  live_buzzer: {
    label: 'Live Buzzer',
    shortLabel: 'Pulsador',
    description: 'Pulsador digital de concurso con orden de llegada en servidor.',
    badge: 'Concurso',
  },
  qr_hunter: {
    label: 'QR Hunter',
    shortLabel: 'QR Hunter',
    description: 'Búsqueda del tesoro por estaciones con tokens opacos y orden libre o secuencial.',
    badge: 'Exploración',
  },
  live_reactions: {
    label: 'Reacciones Live',
    shortLabel: 'Reacciones',
    description: 'Reacciones agregadas en vivo con control de frecuencia.',
    badge: 'En Vivo',
  },
};

export const ACTIVITY_STATUS_LABELS: Record<ActivityStatus, string> = {
  draft: 'Borrador',
  ready: 'Lista',
  active: 'Activa',
  paused: 'Pausada',
  closed: 'Cerrada',
  cancelled: 'Cancelada',
};

export const VALID_STATUS_TRANSITIONS: Record<ActivityStatus, ActivityStatus[]> = {
  draft: ['ready', 'cancelled'],
  ready: ['active', 'draft', 'cancelled'],
  active: ['paused', 'closed', 'cancelled'],
  paused: ['active', 'closed', 'cancelled'],
  closed: ['ready', 'cancelled'],
  cancelled: ['draft'],
};

export const createActivitySchema = z.object({
  activity_type: z.enum([
    'trivia_live',
    'table_battle',
    'photo_bingo',
    'vip_raffle',
    'dj_booth',
    'live_buzzer',
    'qr_hunter',
    'live_reactions',
  ]),
  title: z.string().trim().min(2, 'El título es obligatorio').max(120),
  description: z.string().trim().max(400).default(''),
  instructions: z.string().trim().max(600).default(''),
  participation_mode: z.enum(['individual', 'team', 'both']).default('both'),
  scoring_mode: z.enum(['total', 'average_eligible']).default('total'),
  rounds_count: z.coerce.number().int().min(1).max(100).default(1),
  duration_seconds: z.coerce.number().int().min(5).max(3600).default(30),
  max_attempts: z.coerce.number().int().min(1).max(100).default(1),
  base_points: z.coerce.number().int().min(0).max(10000).default(100),
  speed_bonus_max: z.coerce.number().int().min(0).max(5000).default(50),
  is_enabled: z.boolean().default(true),
  ranking_published: z.boolean().default(true),
});

export type CreateActivityInput = z.infer<typeof createActivitySchema>;

export interface GameTeam {
  id: string;
  event_id: string;
  table_id: string | null;
  name: string;
  color: string;
  is_active: boolean;
}

export interface PlayParticipant {
  id: string;
  event_id: string;
  user_id: string;
  invitation_group_id: string | null;
  team_id: string | null;
  display_name: string;
  is_active: boolean;
  last_seen_at: string;
}

export interface PlayActivity {
  id: string;
  event_id: string;
  activity_type: ActivityType;
  title: string;
  description: string;
  instructions: string;
  status: ActivityStatus;
  participation_mode: ParticipationMode;
  scoring_mode: ScoringMode;
  rounds_count: number;
  duration_seconds: number;
  max_attempts: number;
  base_points: number;
  speed_bonus_max: number;
  opens_at: string | null;
  closes_at: string | null;
  is_enabled: boolean;
  ranking_published: boolean;
  current_round_number: number;
  config_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ActivityRound {
  id: string;
  event_id: string;
  activity_id: string;
  round_number: number;
  title: string;
  status: 'pending' | 'active' | 'paused' | 'closed';
  duration_seconds: number;
  started_at: string | null;
  ends_at: string | null;
  closed_at: string | null;
  metadata_json: Record<string, unknown>;
}

export interface ActivityLiveState {
  event_id: string;
  active_activity_id: string | null;
  active_round_id: string | null;
  status: string;
  round_ends_at: string | null;
  payload_json: {
    round_number?: number;
    round_title?: string;
    revealed_correct_option_id?: string | null;
    reactions?: Partial<Record<ReactionType, number>>;
    last_raffle_result?: {
      id: string;
      prize_title: string;
      winner_label: string;
      drawn_at: string;
    };
    metadata?: Record<string, unknown>;
  };
  updated_at: string;
}

export interface PlayPortalContext {
  error?: string;
  event?: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    template_id: string;
    published_config: Record<string, unknown> | null;
    enabled_modules: Record<string, boolean>;
  };
  participant: PlayParticipant | null;
  team: { id: string; name: string; color: string } | null;
  total_points: number;
  individual_rank: number | null;
  team_rank: number | null;
  activities: PlayActivity[];
  live_state: ActivityLiveState | null;
  server_now: string;
}

export interface RankingRowIndividual {
  participant_id: string;
  display_name: string;
  team_name: string | null;
  team_color: string | null;
  total_points: number;
  movements_count: number;
}

export interface RankingRowTeam {
  team_id: string;
  team_name: string;
  team_color: string;
  active_members: number;
  total_points: number;
  avg_points: number;
}

export interface EventRankingsPayload {
  error?: string;
  individual: RankingRowIndividual[];
  teams: RankingRowTeam[];
  stats: {
    participants_count: number;
    teams_count: number;
    transactions_count: number;
    scoring_mode: ScoringMode;
  };
}

export interface ScoreTransaction {
  id: string;
  event_id: string;
  participant_id: string | null;
  team_id: string | null;
  activity_id: string;
  round_id: string | null;
  points: number;
  reason: string;
  source_reference: string;
  idempotency_key: string;
  created_at: string;
}

export interface TriviaQuestion {
  id: string;
  activity_id: string;
  round_number: number;
  question_text: string;
  duration_seconds: number;
  points: number;
  speed_bonus_max: number;
  sort_order: number;
}

export interface TriviaOption {
  id: string;
  question_id?: string;
  option_text: string;
  sort_order: number;
  is_correct?: boolean | null;
}

export interface PhotoChallenge {
  id: string;
  activity_id: string;
  position_index: number;
  title: string;
  description: string;
  points: number;
  is_active: boolean;
}

export interface ChallengeSubmission {
  id: string;
  activity_id: string;
  challenge_id: string;
  participant_id: string;
  team_id: string | null;
  media_id: string;
  status: 'pending' | 'submitted' | 'approved' | 'rejected';
  reviewer_note: string;
  created_at: string;
}

export interface RafflePrize {
  id: string;
  activity_id: string;
  title: string;
  description: string;
  quantity: number;
  sort_order: number;
}

export interface RaffleResult {
  id: string;
  prize_id: string;
  prize_title?: string;
  winner_label: string;
  drawn_at: string;
}

export interface SongRequest {
  id: string;
  event_id: string;
  activity_id: string;
  participant_id: string;
  title: string;
  artist: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected' | 'played' | 'blocked';
  duel_group_id: string | null;
  merged_into_id: string | null;
  votes_count: number;
  created_at: string;
}

export interface BuzzerEntry {
  id: string;
  server_seq: number;
  status: 'queued' | 'selected' | 'dismissed';
  points_awarded: number;
  pressed_at: string;
  display_name: string;
  team_name: string | null;
}

export interface QrStation {
  id: string;
  activity_id: string;
  station_order: number;
  title: string;
  clue: string;
  points: number;
  station_token?: string;
  is_active: boolean;
}

export interface QrStationClaim {
  id: string;
  station_id: string;
  points_awarded: number;
  claimed_at: string;
}
