import { z } from 'zod';
import { getPlaySupabaseClient, getSupabaseClient } from '@/lib/supabase';

const question = z.object({
  question: z.number().int().positive(),
  prompt: z.string(),
  options: z.array(z.string()).min(2).max(4),
});

const progress = z.union([
  z.object({ status: z.literal('join') }),
  z.object({ status: z.literal('scheduled'), startsAt: z.string() }),
  z.object({
    status: z.enum(['open', 'closed']),
    game: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
    name: z.string(),
    photos: z.array(z.object({ slot: z.number(), path: z.string().nullable() })),
    words: z.array(z.object({ id: z.string(), text: z.string() })),
    revealed: z.string().nullable(),
    questions: z.array(question),
    answers: z.array(z.object({ game: z.number(), question: z.number(), choice: z.number() })),
  }),
]);

export type PlayProgress = z.infer<typeof progress>;
export type ActivePlayProgress = Extract<PlayProgress, { game: number }>;

export async function joinPlay(eventId: string, name: string) {
  const { error } = await getPlaySupabaseClient().rpc('play_individual_join', { p_event_id: eventId, p_name: name });
  if (error) throw error;
  return readPlayProgress(eventId);
}

export async function savePlayMoment(eventId: string, slot: number, mediaId: string) {
  const { data, error } = await getPlaySupabaseClient().rpc('play_individual_save_moment', {
    p_event_id: eventId, p_slot: slot, p_media_id: mediaId,
  });
  if (error) throw error;
  return progress.parse(data);
}

export async function solvePlayPhrase(eventId: string, words: string[]) {
  const { data, error } = await getPlaySupabaseClient().rpc('play_individual_solve', {
    p_event_id: eventId, p_words: words,
  });
  if (error) throw error;
  return progress.parse(data);
}

export function individualPlayPath(slug: string) {
  return `/play/${encodeURIComponent(slug)}/individual`;
}

const summary = z.object({
  participants: z.number(), completed: z.number(), awardEnabled: z.boolean(),
  ranking: z.array(z.object({ name: z.string(), score: z.number() })),
  award: z.object({ name: z.string().nullable(), score: z.number().nullable(), prize: z.string().nullable(), tied: z.number() }).nullable(),
});
export type PlaySummary = z.infer<typeof summary>;

const invitationStatus = z.object({
  enabled: z.literal(true),
  state: z.enum(['scheduled', 'available', 'finished']),
  startsAt: z.string(),
  closesAt: z.string().nullable(),
});
export type InvitationPlayStatus = z.infer<typeof invitationStatus>;

export async function readInvitationPlayStatus(eventId: string, supabase = getSupabaseClient()) {
  const { data, error } = await supabase.rpc('play_individual_invitation_status', { p_event_id: eventId });
  if (error) throw error;
  return data === null ? null : invitationStatus.parse(data);
}

export async function createPlayAccessHandoff(eventId: string, supabase = getSupabaseClient()) {
  const { data, error } = await supabase.rpc('play_individual_create_access_handoff', { p_event_id: eventId });
  if (error) throw error;
  if (typeof data !== 'string' || data.length !== 64) throw new Error('No se pudo autorizar el acceso a Play.');
  return data;
}

export async function consumePlayAccessHandoff(slug: string, token: string, supabase = getPlaySupabaseClient()) {
  const { data, error } = await supabase.rpc('play_individual_consume_access_handoff', {
    p_slug: slug, p_token: token,
  });
  if (error) throw error;
  return data === true;
}

export async function validatePlayRehearsalPass(slug: string, token: string, supabase = getPlaySupabaseClient()) {
  const { data, error } = await supabase.rpc('play_individual_validate_rehearsal_pass', {
    p_slug: slug, p_token: token,
  });
  if (error) throw error;
  return data === true;
}

export async function readPlaySummary(eventId: string, supabase = getPlaySupabaseClient()) {
  const { data, error } = await supabase.rpc('play_individual_public_summary', { p_event_id: eventId });
  if (error) throw error;
  return data ? summary.parse(data) : null;
}

export async function isIndividualPlayAvailable(eventId: string, supabase = getSupabaseClient()) {
  const { data, error } = await supabase.rpc('play_individual_available', {
    p_event_id: eventId,
  });
  if (error) throw error;
  return data === true;
}

export async function readPlayProgress(eventId: string) {
  const { data, error } = await getPlaySupabaseClient().rpc('play_individual_progress', {
    p_event_id: eventId,
  });
  if (error) throw error;
  return progress.parse(data);
}

export async function savePlayAnswer(eventId: string, game: number, question: number, choice: number) {
  const { data, error } = await getPlaySupabaseClient().rpc('play_individual_save_answer', {
    p_event_id: eventId, p_game: game, p_question: question, p_choice: choice,
  });
  if (error) throw error;
  return progress.parse(data);
}
