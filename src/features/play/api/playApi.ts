import { getSupabaseClient } from '@/lib/supabase';
import type {
  ActivityRound,
  ActivityStatus,
  BuzzerEntry,
  ChallengeSubmission,
  CreateActivityInput,
  EventRankingsPayload,
  GameTeam,
  PhotoChallenge,
  PlayActivity,
  PlayPortalContext,
  QrStation,
  QrStationClaim,
  RafflePrize,
  RaffleResult,
  ReactionType,
  ScoreTransaction,
  SongRequest,
  TriviaOption,
  TriviaQuestion,
} from '@/types/play.types';

async function ensureAnonymousOrAuthSession() {
  const supabase = getSupabaseClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
  }
  return supabase;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function untypedClient(supabase: ReturnType<typeof getSupabaseClient>): any {
  return supabase;
}

// -----------------------------------------------------------------------------
// PORTAL INVITADOS & GAME ENGINE
// -----------------------------------------------------------------------------

export async function joinPlayEvent(params: {
  slug: string;
  displayName?: string | null;
  guestToken?: string | null;
  tableNumber?: number | null;
}): Promise<PlayPortalContext> {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('join_play_event', {
    p_slug: params.slug,
    p_display_name: params.displayName ?? null,
    p_guest_token: params.guestToken ?? null,
    p_table_number: params.tableNumber ?? null,
  });
  if (error) throw error;
  return data as PlayPortalContext;
}

export async function fetchEventRankings(
  slug: string,
  activityId?: string | null,
): Promise<EventRankingsPayload> {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('get_event_rankings', {
    p_slug: slug,
    p_activity_id: activityId ?? null,
  });
  if (error) throw error;
  return data as EventRankingsPayload;
}

export async function sendLiveReaction(
  slug: string,
  reaction: ReactionType,
): Promise<{ reaction: ReactionType; count: number; reactions: Record<string, number> }> {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('send_live_reaction', {
    p_slug: slug,
    p_reaction_type: reaction,
  });
  if (error) throw error;
  return data;
}

// -----------------------------------------------------------------------------
// TRIVIA LIVE
// -----------------------------------------------------------------------------

export async function fetchTriviaRoundView(activityId: string, roundId?: string | null) {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('get_trivia_round_view', {
    p_activity_id: activityId,
    p_round_id: roundId ?? null,
  });
  if (error) throw error;
  return data as {
    round: ActivityRound | null;
    question: TriviaQuestion | null;
    options: TriviaOption[];
    my_response: {
      id: string;
      option_id: string;
      is_correct: boolean;
      response_ms: number;
      points_awarded: number;
    } | null;
    reveal_correct: boolean;
    server_now: string;
  };
}

export async function submitTriviaAnswer(
  roundId: string,
  questionId: string,
  optionId: string,
): Promise<{ submitted: boolean; response_id: string; response_ms: number }> {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('submit_trivia_answer', {
    p_round_id: roundId,
    p_question_id: questionId,
    p_option_id: optionId,
  });
  if (error) throw error;
  return data;
}

// -----------------------------------------------------------------------------
// BINGO FOTOGRÁFICO
// -----------------------------------------------------------------------------

export async function fetchBingoBoardView(activityId: string) {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('get_bingo_board_view', {
    p_activity_id: activityId,
  });
  if (error) throw error;
  return data as {
    challenges: PhotoChallenge[];
    submissions: ChallengeSubmission[];
    my_media: Array<{ id: string; thumb_path: string; caption: string; created_at: string }>;
  };
}

export async function submitBingoPhoto(
  activityId: string,
  challengeId: string,
  mediaId: string,
): Promise<ChallengeSubmission> {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('submit_bingo_photo', {
    p_activity_id: activityId,
    p_challenge_id: challengeId,
    p_media_id: mediaId,
  });
  if (error) throw error;
  return data as ChallengeSubmission;
}

// -----------------------------------------------------------------------------
// RULETA VIP
// -----------------------------------------------------------------------------

export async function fetchRaffleView(activityId: string) {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('get_raffle_view', {
    p_activity_id: activityId,
  });
  if (error) throw error;
  return data as {
    prizes: RafflePrize[];
    results: RaffleResult[];
  };
}

// -----------------------------------------------------------------------------
// CABINA DJ INTERACTIVA
// -----------------------------------------------------------------------------

export async function listPublicSongRequests(activityId: string): Promise<SongRequest[]> {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db
    .from('song_requests')
    .select('*')
    .eq('activity_id', activityId)
    .in('status', ['pending', 'approved', 'played'])
    .order('votes_count', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as SongRequest[];
}

export async function submitSongRequest(
  activityId: string,
  title: string,
  artist: string,
  note = '',
): Promise<SongRequest> {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('submit_song_request', {
    p_activity_id: activityId,
    p_title: title,
    p_artist: artist,
    p_note: note,
  });
  if (error) throw error;
  return data as SongRequest;
}

export async function toggleSongVote(
  songRequestId: string,
): Promise<{ voted: boolean; votes_count: number }> {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('toggle_song_vote', {
    p_song_request_id: songRequestId,
  });
  if (error) throw error;
  return data;
}

// -----------------------------------------------------------------------------
// LIVE BUZZER
// -----------------------------------------------------------------------------

export async function fetchBuzzerRoundView(activityId: string, roundId?: string | null) {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('get_buzzer_round_view', {
    p_activity_id: activityId,
    p_round_id: roundId ?? null,
  });
  if (error) throw error;
  return data as {
    round: ActivityRound | null;
    entries: BuzzerEntry[];
    my_entry: BuzzerEntry | null;
  };
}

export async function pressLiveBuzzer(roundId: string) {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('press_live_buzzer', {
    p_round_id: roundId,
  });
  if (error) throw error;
  return data;
}

// -----------------------------------------------------------------------------
// QR HUNTER
// -----------------------------------------------------------------------------

export async function fetchQrHunterView(activityId: string) {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('get_qr_hunter_view', {
    p_activity_id: activityId,
  });
  if (error) throw error;
  return data as {
    stations: QrStation[];
    claims: QrStationClaim[];
    sequential: boolean;
  };
}

export async function claimQrStation(activityId: string, stationToken: string) {
  const supabase = await ensureAnonymousOrAuthSession();
  const db = untypedClient(supabase);
  const { data, error } = await db.rpc('claim_qr_station', {
    p_activity_id: activityId,
    p_station_token: stationToken,
  });
  if (error) throw error;
  return data as { claimed: boolean; station_title: string; points_awarded: number };
}

// -----------------------------------------------------------------------------
// PANEL ADMINISTRATIVO AUREVIA PLAY
// -----------------------------------------------------------------------------

export async function listAdminActivities(eventId: string): Promise<PlayActivity[]> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('activities')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as PlayActivity[];
}

export async function getAdminActivity(activityId: string): Promise<PlayActivity> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('activities')
    .select('*')
    .eq('id', activityId)
    .single();
  if (error) throw error;
  return data as PlayActivity;
}

export async function createAdminActivity(
  eventId: string,
  input: CreateActivityInput,
): Promise<PlayActivity> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('activities')
    .insert({ ...input, event_id: eventId })
    .select('*')
    .single();
  if (error) throw error;
  return data as PlayActivity;
}

export async function duplicateAdminActivity(activity: PlayActivity): Promise<PlayActivity> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('activities')
    .insert({
      event_id: activity.event_id,
      activity_type: activity.activity_type,
      title: `${activity.title} (Copia)`,
      description: activity.description,
      instructions: activity.instructions,
      status: 'draft',
      participation_mode: activity.participation_mode,
      scoring_mode: activity.scoring_mode,
      rounds_count: activity.rounds_count,
      duration_seconds: activity.duration_seconds,
      max_attempts: activity.max_attempts,
      base_points: activity.base_points,
      speed_bonus_max: activity.speed_bonus_max,
      is_enabled: activity.is_enabled,
      ranking_published: activity.ranking_published,
      config_json: activity.config_json,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as PlayActivity;
}

export async function updateAdminActivity(
  activityId: string,
  patch: Partial<PlayActivity>,
): Promise<PlayActivity> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('activities')
    .update(patch)
    .eq('id', activityId)
    .select('*')
    .single();
  if (error) throw error;
  return data as PlayActivity;
}

export async function transitionActivityStatus(
  activityId: string,
  nextStatus: ActivityStatus,
): Promise<PlayActivity> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db.rpc('transition_activity_status', {
    p_activity_id: activityId,
    p_next_status: nextStatus,
  });
  if (error) throw error;
  return data as PlayActivity;
}

export async function startActivityRound(params: {
  activityId: string;
  roundNumber: number;
  title?: string;
  durationSeconds?: number;
  metadata?: Record<string, unknown>;
}): Promise<ActivityRound> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db.rpc('start_activity_round', {
    p_activity_id: params.activityId,
    p_round_number: params.roundNumber,
    p_title: params.title ?? '',
    p_duration_seconds: params.durationSeconds ?? null,
    p_metadata: params.metadata ?? {},
  });
  if (error) throw error;
  return data as ActivityRound;
}

export async function closeActivityRound(roundId: string): Promise<ActivityRound> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db.rpc('close_activity_round', {
    p_round_id: roundId,
  });
  if (error) throw error;
  return data as ActivityRound;
}

export async function syncGameTeamsFromTables(eventId: string): Promise<number> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db.rpc('sync_game_teams_from_tables', {
    p_event_id: eventId,
  });
  if (error) throw error;
  return (data ?? 0) as number;
}

export async function listGameTeams(eventId: string): Promise<GameTeam[]> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('game_teams')
    .select('*')
    .eq('event_id', eventId)
    .order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []) as GameTeam[];
}

export async function adminAdjustScore(params: {
  eventId: string;
  participantId?: string | null;
  teamId?: string | null;
  activityId: string;
  points: number;
  reason: string;
}): Promise<ScoreTransaction> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db.rpc('admin_adjust_score', {
    p_event_id: params.eventId,
    p_participant_id: params.participantId ?? null,
    p_team_id: params.teamId ?? null,
    p_activity_id: params.activityId,
    p_points: params.points,
    p_reason: params.reason,
  });
  if (error) throw error;
  return data as ScoreTransaction;
}

export async function listScoreTransactions(eventId: string): Promise<ScoreTransaction[]> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('score_transactions')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as ScoreTransaction[];
}

// Admin Trivia CRUD
export async function listAdminQuestions(activityId: string) {
  const db = untypedClient(getSupabaseClient());
  const { data: questions, error: qErr } = await db
    .from('activity_questions')
    .select('*')
    .eq('activity_id', activityId)
    .order('sort_order', { ascending: true });
  if (qErr) throw qErr;

  const { data: options, error: oErr } = await db
    .from('activity_options')
    .select('*')
    .in(
      'question_id',
      (questions ?? []).map((q: TriviaQuestion) => q.id),
    )
    .order('sort_order', { ascending: true });
  if (oErr && (questions ?? []).length > 0) throw oErr;

  return {
    questions: (questions ?? []) as TriviaQuestion[],
    options: (options ?? []) as TriviaOption[],
  };
}

export async function createTriviaQuestionWithOptions(params: {
  eventId: string;
  activityId: string;
  roundNumber: number;
  questionText: string;
  durationSeconds: number;
  points: number;
  speedBonusMax: number;
  options: Array<{ text: string; isCorrect: boolean }>;
}) {
  const db = untypedClient(getSupabaseClient());
  const { data: q, error: qErr } = await db
    .from('activity_questions')
    .insert({
      event_id: params.eventId,
      activity_id: params.activityId,
      round_number: params.roundNumber,
      question_text: params.questionText,
      duration_seconds: params.durationSeconds,
      points: params.points,
      speed_bonus_max: params.speedBonusMax,
      sort_order: params.roundNumber,
    })
    .select('*')
    .single();
  if (qErr) throw qErr;

  const rows = params.options.map((opt, idx) => ({
    event_id: params.eventId,
    question_id: q.id,
    option_text: opt.text,
    is_correct: opt.isCorrect,
    sort_order: idx,
  }));
  const { error: oErr } = await db.from('activity_options').insert(rows);
  if (oErr) throw oErr;

  return q as TriviaQuestion;
}

// Admin Bingo CRUD & Moderation
export async function listAdminPhotoChallenges(activityId: string): Promise<PhotoChallenge[]> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('photo_challenges')
    .select('*')
    .eq('activity_id', activityId)
    .order('position_index', { ascending: true });
  if (error) throw error;
  return (data ?? []) as PhotoChallenge[];
}

export async function upsertDefaultBingoBoard(eventId: string, activityId: string) {
  const db = untypedClient(getSupabaseClient());
  const defaults = [
    'Selfie de tu mesa',
    'Fotografía del pastel',
    'Foto grupal',
    'Decoración del evento',
    'Momento de baile',
    'Foto con el homenajeado',
    'Brindis',
    'Una sonrisa',
    'Mejor recuerdo de la noche',
  ];
  const rows = defaults.map((title, idx) => ({
    event_id: eventId,
    activity_id: activityId,
    position_index: idx,
    title,
    description: `Captura y sube una foto representando: ${title}.`,
    points: 50,
    is_active: true,
  }));
  const { error } = await db
    .from('photo_challenges')
    .upsert(rows, { onConflict: 'activity_id,position_index' });
  if (error) throw error;
}

export async function listAdminBingoSubmissions(activityId: string) {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('challenge_submissions')
    .select(
      '*, photo_challenges(title, position_index), activity_participants(display_name), media(thumb_path, original_path)',
    )
    .eq('activity_id', activityId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Array<
    ChallengeSubmission & {
      photo_challenges?: { title: string; position_index: number };
      activity_participants?: { display_name: string };
      media?: { thumb_path: string; original_path: string };
    }
  >;
}

export async function reviewBingoSubmission(
  submissionId: string,
  decision: 'approved' | 'rejected',
  note = '',
) {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db.rpc('review_bingo_submission', {
    p_submission_id: submissionId,
    p_decision: decision,
    p_note: note,
  });
  if (error) throw error;
  return data;
}

// Admin Ruleta VIP
export async function createRafflePrize(
  eventId: string,
  activityId: string,
  title: string,
  description = '',
): Promise<RafflePrize> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('raffle_prizes')
    .insert({ event_id: eventId, activity_id: activityId, title, description })
    .select('*')
    .single();
  if (error) throw error;
  return data as RafflePrize;
}

export async function drawRaffleWinner(params: {
  activityId: string;
  prizeId: string;
  mode: 'individual' | 'team';
  excludePrevious: boolean;
}): Promise<RaffleResult> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db.rpc('draw_raffle_winner', {
    p_activity_id: params.activityId,
    p_prize_id: params.prizeId,
    p_mode: params.mode,
    p_exclude_previous: params.excludePrevious,
  });
  if (error) throw error;
  return data as RaffleResult;
}

// Admin Cabina DJ
export async function listAdminSongRequests(activityId: string): Promise<SongRequest[]> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('song_requests')
    .select('*')
    .eq('activity_id', activityId)
    .order('votes_count', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as SongRequest[];
}

export async function adminUpdateSongStatus(
  songId: string,
  status: SongRequest['status'],
  duelGroupId?: string | null,
) {
  const db = untypedClient(getSupabaseClient());
  const { error } = await db
    .from('song_requests')
    .update({ status, duel_group_id: duelGroupId ?? null })
    .eq('id', songId);
  if (error) throw error;
}

// Admin Live Buzzer
export async function adminResolveBuzzer(
  entryId: string,
  decision: 'selected' | 'dismissed',
  points = 0,
) {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db.rpc('admin_resolve_buzzer', {
    p_entry_id: entryId,
    p_decision: decision,
    p_points: points,
  });
  if (error) throw error;
  return data;
}

// Admin QR Hunter
export async function listAdminQrStations(activityId: string): Promise<QrStation[]> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('qr_stations')
    .select('*')
    .eq('activity_id', activityId)
    .order('station_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as QrStation[];
}

export async function createAdminQrStation(params: {
  eventId: string;
  activityId: string;
  stationOrder: number;
  title: string;
  clue: string;
  points: number;
}): Promise<QrStation> {
  const db = untypedClient(getSupabaseClient());
  const { data, error } = await db
    .from('qr_stations')
    .insert({
      event_id: params.eventId,
      activity_id: params.activityId,
      station_order: params.stationOrder,
      title: params.title,
      clue: params.clue,
      points: params.points,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as QrStation;
}
