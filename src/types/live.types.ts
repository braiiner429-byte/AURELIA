import { z } from 'zod';
import type { ActivityLiveState } from '@/types/play.types';

export type SceneType =
  | 'welcome'
  | 'photo_slideshow'
  | 'photo_mosaic'
  | 'audiovisual_mural'
  | 'trivia'
  | 'leaderboard'
  | 'raffle'
  | 'winner'
  | 'countdown'
  | 'guest_messages'
  | 'dj_poll'
  | 'qr_display'
  | 'announcement'
  | 'media'
  | 'black_screen'
  | 'closing';

export type AudiovisualMuralLayout =
  | 'split_mosaic_featured'
  | 'spotlight_dedications'
  | 'party_dashboard';

export type SceneTransition = 'fade' | 'slide' | 'zoom' | 'none';

export const SCENE_TYPE_META: Record<
  SceneType,
  { label: string; category: 'branding' | 'memories' | 'play' | 'moment' | 'utility'; description: string }
> = {
  welcome: { label: 'Bienvenida', category: 'branding', description: 'Portada institucional del evento.' },
  photo_slideshow: { label: 'Presentación de Fotos', category: 'memories', description: 'Carrusel automático de fotos aprobadas.' },
  photo_mosaic: { label: 'Mosaico Fotográfico', category: 'memories', description: 'Grilla dinámica de recuerdos aprobados.' },
  audiovisual_mural: { label: 'Mural Audiovisual', category: 'memories', description: 'Escena combinada: mosaico, foto destacada, dedicatorias, QR y ranking.' },
  guest_messages: { label: 'Libro de Dedicatorias', category: 'memories', description: 'Mensajes y firmas digitales aprobadas.' },
  trivia: { label: 'Trivia Live', category: 'play', description: 'Pregunta activa, opciones, reloj y respuesta al cierre.' },
  leaderboard: { label: 'Ranking & Batalla', category: 'play', description: 'Clasificación en vivo individual y por mesas.' },
  raffle: { label: 'Ruleta VIP', category: 'play', description: 'Sorteo en vivo y ganador oficial.' },
  winner: { label: 'Podio / Ganador', category: 'play', description: 'Destacado del ganador de una ronda o sorteo.' },
  dj_poll: { label: 'Cabina DJ · Votos', category: 'play', description: 'Top canciones solicitadas y votadas.' },
  countdown: { label: 'Hora Loca / Cuenta Regresiva', category: 'moment', description: 'Temporizador sincronizado con el servidor.' },
  qr_display: { label: 'Escena QR', category: 'utility', description: 'Código QR gigante con instrucciones claras.' },
  announcement: { label: 'Anuncio Personalizado', category: 'moment', description: 'Aviso de texto grande para el salón.' },
  media: { label: 'Recurso Multimedia', category: 'memories', description: 'Imagen destacada autorizada.' },
  closing: { label: 'Despedida', category: 'branding', description: 'Mensaje final de agradecimiento.' },
  black_screen: { label: 'Pantalla Negra', category: 'utility', description: 'Standby visual inmediato.' },
};

export const liveSceneSchema = z.object({
  scene_type: z.enum([
    'welcome',
    'photo_slideshow',
    'photo_mosaic',
    'audiovisual_mural',
    'trivia',
    'leaderboard',
    'raffle',
    'winner',
    'countdown',
    'guest_messages',
    'dj_poll',
    'qr_display',
    'announcement',
    'media',
    'black_screen',
    'closing',
  ]),
  title: z.string().trim().min(2).max(120),
  transition: z.enum(['fade', 'slide', 'zoom', 'none']).default('fade'),
  duration_seconds: z.number().int().min(3).max(7200).nullable().optional(),
  config_json: z.record(z.string(), z.unknown()).default({}),
});

export interface LiveScene {
  id: string;
  event_id: string;
  scene_type: SceneType;
  title: string;
  transition: SceneTransition;
  duration_seconds: number | null;
  sort_order: number;
  status: 'draft' | 'ready' | 'archived';
  config_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface LiveProgramState {
  event_id: string;
  revision: number;
  preview_scene_id: string | null;
  preview_payload: Record<string, unknown>;
  program_scene_id: string | null;
  program_payload: Record<string, unknown>;
  automation_config?: import('@/features/live/liveAutomation.mjs').LiveAutomationConfig;
  is_rehearsal_mode: boolean;
  is_black_screen: boolean;
  active_timer_ends_at: string | null;
  active_timer_paused_remaining: number | null;
  active_timer_label: string;
  active_timer_status: 'idle' | 'running' | 'paused' | 'cancelled';
  audio_muted: boolean;
  updated_at: string;
}

export interface DisplayDevice {
  id: string;
  event_id: string;
  device_name: string;
  status: 'paired' | 'revoked';
  last_seen_at: string;
  created_at: string;
}

export interface LiveTimeline {
  id: string;
  event_id: string;
  mode: 'manual' | 'automatic';
  status: 'idle' | 'running' | 'paused';
  current_item_id: string | null;
}

export interface LiveTimelineItem {
  id: string;
  event_id: string;
  timeline_id: string;
  sort_order: number;
  scheduled_time: string;
  duration_seconds: number;
  title: string;
  scene_id: string | null;
  activity_id: string | null;
  internal_notes: string;
  activation_mode: 'manual' | 'auto';
  status: 'pending' | 'active' | 'completed' | 'skipped';
  started_at: string | null;
}

export interface LiveCommand {
  id: string;
  event_id: string;
  command_type: 'request_scene' | 'dj_alert' | 'cue_ready';
  sender_role: 'dj' | 'animator' | 'operator';
  sender_label: string;
  payload_json: Record<string, unknown>;
  status: 'pending' | 'accepted' | 'dismissed';
  created_at: string;
}

export interface LiveAuditLog {
  id: string;
  event_id: string;
  action: string;
  details_json: Record<string, unknown>;
  created_at: string;
}

export interface BigScreenStatePayload {
  error?: string;
  revoked?: boolean;
  event?: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    template_id: string;
    published_config: Record<string, unknown> | null;
  };
  program_state: LiveProgramState | null;
  scene: LiveScene | null;
  approved_photos: Array<{
    id: string;
    original_path: string;
    thumb_path: string;
    participant_name: string;
    caption: string;
    is_featured: boolean;
  }>;
  approved_messages: Array<{
    id: string;
    author_name: string;
    message_text: string;
    signature_data_url: string;
    is_featured: boolean;
  }>;
  play_live_state: ActivityLiveState | null;
  device: { id: string; device_name: string } | null;
  server_now: string;
}
