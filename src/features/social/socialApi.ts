/**
 * Aurevia Social — Motor Unificado de Datos, Moderación, Reacciones y Comentarios.
 * - Reutiliza Aurevia Memories (`memoriesApi.ts`), Storage privado (`aurevia-memories`),
 *   URLs firmadas, `messages` (dedicatorias) y Supabase Realtime selectivo.
 * - En entorno local aislado (`localEventStore` / `vite dev`), valida reacciones únicas
 *   y permisos de autor/admin en el endpoint local `/__aurevia_local_sync/social/:slug/*`
 *   y sincroniza pestañas mediante `BroadcastChannel` sin polling agresivo.
 */
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import { BODA_VALERIA_PHOTOS } from '@/features/demo/bodaValeriaMedia';
import {
  listMyEvents,
  resolveSignedUrlsForPaths,
  validateGuestEventAccess,
} from '@/features/events/api/eventsApi';
import {
  getAdminMemoriesDashboard,
  getSignedOriginalUrl,
  listApprovedGalleryMedia,
  listApprovedGuestMessages,
  moderateMediaBatch,
  submitGuestMessage,
  uploadProcessedMemoryPhoto,
} from '@/features/memories/api/memoriesApi';
import { processMemoryPhoto } from '@/features/memories/utils/mediaProcessor';
import {
  getLocalEventByIdOrSlug,
  useLocalEventBySlugOrId,
} from '@/features/play-v2/localEventStore';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import type { EnabledModules } from '@/types/event.types';
import type { ModerationStatus } from '@/types/memories.types';
import { resolveInvitationConfig, type InvitationConfig } from '@/types/template.types';
import {
  createDefaultSocialConfig,
  isAureviaSocialEnabled,
  type AureviaSocialConfig,
  type SocialCommentItem,
  type SocialDedicationItem,
  type SocialPhotoItem,
} from './types';

export type SocialResolutionStatus =
  | 'loading'
  | 'ready'
  | 'social_disabled'
  | 'not_published'
  | 'not_found'
  | 'connection_error';

export interface ResolvedSocialEvent {
  id: string;
  slug: string;
  title: string;
  eventDate: string | null;
  source: 'local_isolated' | 'demo_catalog' | 'supabase_public' | 'supabase_owner_draft';
  enabledModules: EnabledModules;
  invitationConfig: InvitationConfig;
  socialConfig: AureviaSocialConfig;
  heroImageUrl?: string | null;
  signedFrameUrls: Record<string, string>;
}

export interface SocialEventResolution {
  status: SocialResolutionStatus;
  event: ResolvedSocialEvent | null;
  detailMessage?: string;
}

const LOCAL_SOCIAL_CACHE_PREFIX = 'aurevia_social_local_v2_';

interface LocalSocialCachePayload {
  photos: Array<Omit<SocialPhotoItem, 'reactionsCount' | 'likedByMe' | 'commentsCount' | 'comments'>>;
  dedications: SocialDedicationItem[];
  reactions: Record<string, string[]>;
  comments: SocialCommentItem[];
}

function cacheKey(slug: string): string {
  return `${LOCAL_SOCIAL_CACHE_PREFIX}${slug.trim().toLowerCase()}`;
}

function broadcastSocialUpdate(slug: string) {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(`aurevia-social-sync-${slug.trim().toLowerCase()}`);
    ch.postMessage({ updatedAtMs: Date.now() });
    ch.close();
  } catch {
    // ignore
  }
}

export function subscribeToSocialLocalChanges(slug: string, onUpdate: () => void): () => void {
  const clean = slug.trim().toLowerCase();
  let ch: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(`aurevia-social-sync-${clean}`);
    ch.onmessage = () => onUpdate();
  }
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === cacheKey(clean)) onUpdate();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('storage', onStorage);
    ch?.close();
  };
}

const DEMO_SOCIAL_SEED_CONFIGS: Record<
  string,
  {
    eventId: string;
    guestA: { key: string; name: string; table: string; caption1: string; caption2: string };
    guestB: { key: string; name: string; table: string; caption: string };
    dedication: { author: string; table: string; text: string };
    comment: { author: string; body: string };
    images: [string, string, string];
  }
> = {
  'valeria-alejandro': {
    eventId: 'local-valeria-alejandro',
    guestA: {
      key: 'seed_camila',
      name: 'Camila & Andrés',
      table: 'Mesa 2',
      caption1: 'Brindando por el comienzo de toda una vida juntos.',
      caption2: 'Cada detalle floral de la recepción quedó inolvidable.',
    },
    guestB: {
      key: 'seed_restrepo',
      name: 'Familia Restrepo',
      table: 'Mesa Principal',
      caption: 'La luz del jardín antes de la ceremonia estuvo mágica.',
    },
    dedication: {
      author: 'Mariana & Familia',
      table: 'Mesa 4',
      text: 'Que cada año que venga conserve la misma complicidad, calma y alegría de esta noche tan especial.',
    },
    comment: { author: 'Mariana L.', body: '¡Qué fotografía tan hermosa de los dos!' },
    images: [
      '/images/editorial/demo-wedding-cover.jpg',
      '/images/steps/step-2-personalizamos.jpg',
      '/images/editorial/hero-celebration.jpg',
    ],
  },
  'boda-valeria-alejandro': {
    eventId: 'demo-boda-valeria-alejandro',
    guestA: {
      key: 'seed_camila',
      name: 'Camila & Andrés',
      table: 'Mesa 2',
      caption1: 'Brindando por el comienzo de toda una vida juntos.',
      caption2: 'Cada detalle de la velada refleja el cariño de los dos.',
    },
    guestB: {
      key: 'seed_restrepo',
      name: 'Familia Restrepo',
      table: 'Mesa Principal',
      caption: 'La luz del jardín antes de la ceremonia estuvo mágica.',
    },
    dedication: {
      author: 'Mariana & Familia',
      table: 'Mesa 4',
      text: 'Que cada año conserve la misma complicidad y alegría de esta noche.',
    },
    comment: { author: 'Mariana L.', body: '¡Un recuerdo inolvidable para siempre!' },
    images: [
      '/images/editorial/wedding-moment-1.jpg',
      '/images/editorial/wedding-moment-2.jpg',
      '/images/editorial/demo-wedding-cover.jpg',
    ],
  },
  'xv-isabella': {
    eventId: 'demo-xv-isabella',
    guestA: {
      key: 'seed_valentina_xv',
      name: 'Valentina & Sofía',
      table: 'Mesa 5',
      caption1: '¡Lista la corte para recibir a Isabella en su gran noche!',
      caption2: 'El vals iluminado dejó a todo el salón emocionado.',
    },
    guestB: {
      key: 'seed_tios_gomez',
      name: 'Familia Gómez',
      table: 'Mesa 1',
      caption: 'Verte crecer y brillar esta noche es nuestro mayor orgullo.',
    },
    dedication: {
      author: 'Tus Padrinos Julián & Paula',
      table: 'Mesa 1',
      text: 'Que nunca dejes de soñar en grande, Isa. Estamos felices de acompañarte hoy.',
    },
    comment: { author: 'Paula A.', body: '¡Espectacular entrada al salón!' },
    images: [
      '/images/editorial/demo-xv-cover.jpg',
      '/images/demo/xv-glam-gala.jpg',
      '/images/demo/xv-glam-closing.jpg',
    ],
  },
  'cumpleanos-golden-night': {
    eventId: 'demo-cumpleanos-golden-night',
    guestA: {
      key: 'seed_mateo_gn',
      name: 'Mateo & Amigos',
      table: 'Mesa Lounge 3',
      caption1: 'Celebrando una vuelta más al sol por todo lo alto.',
      caption2: 'La terraza dorada en su mejor momento de la noche.',
    },
    guestB: {
      key: 'seed_carolina_gn',
      name: 'Carolina Mejía',
      table: 'Mesa VIP 1',
      caption: 'Brindis especial con la gente que siempre está.',
    },
    dedication: {
      author: 'Nicolás & Juliana',
      table: 'Mesa Lounge 3',
      text: 'Por muchos años más de salud, proyectos cumplidos y grandes celebraciones juntos.',
    },
    comment: { author: 'Nicolás R.', body: '¡Qué gran noche armaste!' },
    images: [
      '/images/editorial/birthday-moment-1.jpg',
      '/images/editorial/birthday-moment-2.jpg',
      '/images/editorial/demo-birthday-cover.jpg',
    ],
  },
  'baby-shower-emma': {
    eventId: 'demo-baby-shower-emma',
    guestA: {
      key: 'seed_abuelos_emma',
      name: 'Abuelos Maternos',
      table: 'Mesa Jardín 1',
      caption1: 'Esperando con todo el amor del mundo la llegada de Emma.',
      caption2: 'Cada detalle de la mesa dulce quedó lleno de ternura.',
    },
    guestB: {
      key: 'seed_tia_laura',
      name: 'Tía Laura',
      table: 'Mesa Jardín 2',
      caption: 'Un día luminoso rodeados de familia para darle la bienvenida.',
    },
    dedication: {
      author: 'Familia Vega',
      table: 'Mesa Jardín 2',
      text: 'Emma: llegas a un hogar lleno de amor, dulzura y personas que ya te adoran.',
    },
    comment: { author: 'Laura V.', body: '¡Qué emoción tan grande compartir esta tarde!' },
    images: [
      '/images/editorial/baby-shower-moment-1.jpg',
      '/images/editorial/baby-shower-moment-2.jpg',
      '/images/editorial/baby-shower-cover.jpg',
    ],
  },
  'graduacion-valentina': {
    eventId: 'demo-graduacion-valentina',
    guestA: {
      key: 'seed_padres_val',
      name: 'Papás & Hermano',
      table: 'Mesa Honor',
      caption1: 'Cada noche de esfuerzo valió la pena. ¡Felicidades, graduada!',
      caption2: 'El brindis de honor por esta nueva etapa profesional.',
    },
    guestB: {
      key: 'seed_promo_val',
      name: 'Compañeros de Grado',
      table: 'Mesa 4',
      caption: 'De las aulas a celebrar juntos este gran logro.',
    },
    dedication: {
      author: 'Tus Padres',
      table: 'Mesa Honor',
      text: 'Hoy comienza un camino extraordinario. Siempre estaremos orgullosos de tu disciplina y nobleza.',
    },
    comment: { author: 'Santiago H.', body: '¡Merecidísimo triunfo, Vale!' },
    images: [
      '/images/editorial/graduation-cover.jpg',
      '/images/editorial/hero-celebration.jpg',
      '/images/steps/step-4-disfruta.jpg',
    ],
  },
  'aurevia-business-summit-2027': {
    eventId: 'demo-aurevia-business-summit-2027',
    guestA: {
      key: 'seed_comite_exec',
      name: 'Dirección Ejecutiva',
      table: 'Mesa Presidencial',
      caption1: 'Apertura oficial del encuentro anual junto a nuestros aliados estratégicos.',
      caption2: 'Networking y visión compartida para el nuevo año.',
    },
    guestB: {
      key: 'seed_delegacion_andina',
      name: 'Delegación Regional',
      table: 'Mesa 6',
      caption: 'Excelente jornada de conferencias e innovación corporativa.',
    },
    dedication: {
      author: 'Junta Directiva',
      table: 'Mesa Presidencial',
      text: 'Gracias a cada equipo y aliado por construir juntos un año de resultados extraordinarios.',
    },
    comment: { author: 'Andrés P.', body: 'Impecable organización y puesta en escena.' },
    images: [
      '/images/editorial/corporate-moment-1.jpg',
      '/images/editorial/corporate-moment-2.jpg',
      '/images/editorial/corporate-cover.jpg',
    ],
  },
};

function buildBodaValeriaSeed(slug: string, cfg: (typeof DEMO_SOCIAL_SEED_CONFIGS)[string]): LocalSocialCachePayload {
  const now = Date.now();
  const p = (id: keyof typeof BODA_VALERIA_PHOTOS) => BODA_VALERIA_PHOTOS[id].src;
  const id = (n: number) => `soc-${slug}-${n}`;
  const amigosKey = `seed_amigos_${slug}`;

  return {
    photos: [
      // Priorizadas en historias: 10, 14 (Amigos de siempre) y 09 (Familia Restrepo)
      {
        id: id(7),
        eventId: cfg.eventId,
        participantName: 'Amigos de siempre',
        authorKey: amigosKey,
        tableLabel: 'Mesa 5',
        caption: '[Momento: Foto con los novios] ¡Alcanzamos a robarle una selfie a Vale!',
        thumbUrl: p('10'),
        originalUrl: p('10'),
        originalPath: p('10'),
        thumbPath: p('10'),
        width: 1200,
        height: 1500,
        isFeatured: true,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 2 * 60_000).toISOString(),
      },
      {
        id: id(9),
        eventId: cfg.eventId,
        participantName: cfg.guestB.name,
        authorKey: cfg.guestB.key,
        tableLabel: cfg.guestB.table,
        caption: '[Momento: Bienvenida] Desde la tercera fila se escuchó clarito ese “sí”.',
        thumbUrl: p('09'),
        originalUrl: p('09'),
        originalPath: p('09'),
        thumbPath: p('09'),
        width: 1200,
        height: 1500,
        isFeatured: true,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 3 * 60_000).toISOString(),
      },
      // Priorizadas en el muro: 11, 12 y 13
      {
        id: id(10),
        eventId: cfg.eventId,
        participantName: cfg.guestA.name,
        authorKey: cfg.guestA.key,
        tableLabel: cfg.guestA.table,
        caption: '[Momento: Fotografía de mi mesa] ¡Salud por ustedes dos desde la mesa 2!',
        thumbUrl: p('11'),
        originalUrl: p('11'),
        originalPath: p('11'),
        thumbPath: p('11'),
        width: 1400,
        height: 1050,
        isFeatured: true,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 4 * 60_000).toISOString(),
      },
      {
        id: id(8),
        eventId: cfg.eventId,
        participantName: 'Amigos de siempre',
        authorKey: amigosKey,
        tableLabel: 'Mesa 5',
        caption: '[Momento: Foto con los novios] ¡Por fin agarramos al novio para la foto!',
        thumbUrl: p('14'),
        originalUrl: p('14'),
        originalPath: p('14'),
        thumbPath: p('14'),
        width: 1200,
        height: 1500,
        isFeatured: false,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 5 * 60_000).toISOString(),
      },
      {
        id: id(11),
        eventId: cfg.eventId,
        participantName: cfg.guestB.name,
        authorKey: cfg.guestB.key,
        tableLabel: cfg.guestB.table,
        caption: '[Momento: Hora loca] La abuela dijo que solo iba a bailar una canción…',
        thumbUrl: p('12'),
        originalUrl: p('12'),
        originalPath: p('12'),
        thumbPath: p('12'),
        width: 1400,
        height: 1050,
        isFeatured: true,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 6 * 60_000).toISOString(),
      },
      {
        id: id(12),
        eventId: cfg.eventId,
        participantName: cfg.guestA.name,
        authorKey: cfg.guestA.key,
        tableLabel: cfg.guestA.table,
        caption: '[Momento: El momento más divertido] Nos tocó primera fila para la torta.',
        thumbUrl: p('13'),
        originalUrl: p('13'),
        originalPath: p('13'),
        thumbPath: p('13'),
        width: 1400,
        height: 1050,
        isFeatured: false,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 8 * 60_000).toISOString(),
      },
      // 6 publicaciones originales conservando autor, texto, reacciones, comentarios y estado destacado
      {
        id: id(6),
        eventId: cfg.eventId,
        participantName: 'Amigos de siempre',
        authorKey: amigosKey,
        tableLabel: 'Mesa 5',
        caption: '[Momento: Bienvenida] Un recuerdo que guardaremos toda la vida.',
        thumbUrl: p('01'),
        originalUrl: p('01'),
        originalPath: p('01'),
        thumbPath: p('01'),
        width: 1400,
        height: 950,
        isFeatured: false,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 11 * 60_000).toISOString(),
      },
      {
        id: id(5),
        eventId: cfg.eventId,
        participantName: 'Amigos de siempre',
        authorKey: amigosKey,
        tableLabel: 'Mesa 5',
        caption: '[Momento: Hora loca] ¡La energía del salón está increíble esta noche!',
        thumbUrl: p('06'),
        originalUrl: p('06'),
        originalPath: p('06'),
        thumbPath: p('06'),
        width: 1400,
        height: 950,
        isFeatured: true,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 14 * 60_000).toISOString(),
      },
      {
        id: id(4),
        eventId: cfg.eventId,
        participantName: cfg.guestB.name,
        authorKey: cfg.guestB.key,
        tableLabel: cfg.guestB.table,
        caption: '[Momento: Fotografía de mi mesa] Compartiendo risas y recuerdos inolvidables en nuestra mesa.',
        thumbUrl: p('03'),
        originalUrl: p('03'),
        originalPath: p('03'),
        thumbPath: p('03'),
        width: 1400,
        height: 950,
        isFeatured: false,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 18 * 60_000).toISOString(),
      },
      {
        id: id(3),
        eventId: cfg.eventId,
        participantName: cfg.guestB.name,
        authorKey: cfg.guestB.key,
        tableLabel: cfg.guestB.table,
        caption: `[Momento: Bienvenida] ${cfg.guestB.caption}`,
        thumbUrl: p('02'),
        originalUrl: p('02'),
        originalPath: p('02'),
        thumbPath: p('02'),
        width: 1400,
        height: 950,
        isFeatured: true,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 24 * 60_000).toISOString(),
      },
      {
        id: id(2),
        eventId: cfg.eventId,
        participantName: cfg.guestA.name,
        authorKey: cfg.guestA.key,
        tableLabel: cfg.guestA.table,
        caption: `[Momento: Bienvenida] ${cfg.guestA.caption2}`,
        thumbUrl: p('04'),
        originalUrl: p('04'),
        originalPath: p('04'),
        thumbPath: p('04'),
        width: 1400,
        height: 950,
        isFeatured: false,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 31 * 60_000).toISOString(),
      },
      {
        id: id(1),
        eventId: cfg.eventId,
        participantName: cfg.guestA.name,
        authorKey: cfg.guestA.key,
        tableLabel: cfg.guestA.table,
        caption: `[Momento: Fotografía de mi mesa] ${cfg.guestA.caption1}`,
        thumbUrl: p('05'),
        originalUrl: p('05'),
        originalPath: p('05'),
        thumbPath: p('05'),
        width: 1400,
        height: 950,
        isFeatured: true,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 42 * 60_000).toISOString(),
      },
    ],
    dedications: [
      {
        id: `ded-${slug}-1`,
        eventId: cfg.eventId,
        authorName: cfg.dedication.author,
        tableLabel: cfg.dedication.table,
        messageText: cfg.dedication.text,
        isFeatured: true,
        moderationStatus: 'approved',
        createdAt: new Date(now - 22 * 60_000).toISOString(),
      },
      {
        id: `ded-${slug}-2`,
        eventId: cfg.eventId,
        authorName: cfg.guestA.name,
        tableLabel: cfg.guestA.table,
        messageText:
          'Gracias por hacernos parte de un día tan lleno de alegría, cariño y detalles inolvidables.',
        isFeatured: true,
        moderationStatus: 'approved',
        createdAt: new Date(now - 11 * 60_000).toISOString(),
      },
    ],
    reactions: {
      [id(1)]: ['seed_1', 'seed_2', 'seed_3', 'seed_4'],
      [id(2)]: ['seed_1', 'seed_2'],
      [id(3)]: ['seed_1', 'seed_2', 'seed_3'],
      [id(4)]: ['seed_1'],
      [id(5)]: ['seed_1', 'seed_2'],
      [id(6)]: ['seed_1'],
      [id(7)]: ['seed_1', 'seed_2', 'seed_3'],
      [id(9)]: ['seed_1', 'seed_2'],
      [id(10)]: ['seed_1', 'seed_2', 'seed_3'],
      [id(11)]: ['seed_1', 'seed_2', 'seed_3', 'seed_4'],
    },
    comments: [
      {
        id: `cmt-${slug}-1`,
        eventId: cfg.eventId,
        mediaId: id(1),
        authorKey: 'seed_commenter',
        authorName: cfg.comment.author,
        body: cfg.comment.body,
        moderationStatus: 'approved',
        createdAt: new Date(now - 15 * 60_000).toISOString(),
      },
      {
        id: `cmt-${slug}-2`,
        eventId: cfg.eventId,
        mediaId: id(3),
        authorKey: 'seed_commenter_2',
        authorName: cfg.guestA.name,
        body: '¡Nos encanta cómo quedó este recuerdo!',
        moderationStatus: 'approved',
        createdAt: new Date(now - 8 * 60_000).toISOString(),
      },
    ],
  };
}

function buildDemoSeedForSlug(slug: string): LocalSocialCachePayload | null {
  const cfg = DEMO_SOCIAL_SEED_CONFIGS[slug];
  if (!cfg) return null;
  if (slug === 'boda-valeria-alejandro' || slug === 'valeria-alejandro') {
    return buildBodaValeriaSeed(slug, cfg);
  }
  const now = Date.now();
  const p1Id = `soc-${slug}-1`;
  const p2Id = `soc-${slug}-2`;
  const p3Id = `soc-${slug}-3`;
  const p4Id = `soc-${slug}-4`;
  const p5Id = `soc-${slug}-5`;
  const p6Id = `soc-${slug}-6`;
  const extraImages = [
    '/images/steps/step-3-comparte.jpg',
    '/images/steps/step-4-disfruta.jpg',
    '/images/steps/step-5-conserva.jpg',
  ];

  return {
    photos: [
      {
        id: p1Id,
        eventId: cfg.eventId,
        participantName: cfg.guestA.name,
        authorKey: cfg.guestA.key,
        tableLabel: cfg.guestA.table,
        caption: cfg.guestA.caption1,
        thumbUrl: cfg.images[0],
        originalUrl: cfg.images[0],
        originalPath: cfg.images[0],
        thumbPath: cfg.images[0],
        width: 1200,
        height: 1500,
        isFeatured: true,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 42 * 60_000).toISOString(),
      },
      {
        id: p2Id,
        eventId: cfg.eventId,
        participantName: cfg.guestA.name,
        authorKey: cfg.guestA.key,
        tableLabel: cfg.guestA.table,
        caption: cfg.guestA.caption2,
        thumbUrl: cfg.images[1],
        originalUrl: cfg.images[1],
        originalPath: cfg.images[1],
        thumbPath: cfg.images[1],
        width: 1200,
        height: 1500,
        isFeatured: false,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 28 * 60_000).toISOString(),
      },
      {
        id: p3Id,
        eventId: cfg.eventId,
        participantName: cfg.guestB.name,
        authorKey: cfg.guestB.key,
        tableLabel: cfg.guestB.table,
        caption: cfg.guestB.caption,
        thumbUrl: cfg.images[2],
        originalUrl: cfg.images[2],
        originalPath: cfg.images[2],
        thumbPath: cfg.images[2],
        width: 1400,
        height: 1050,
        isFeatured: true,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 19 * 60_000).toISOString(),
      },
      {
        id: p4Id,
        eventId: cfg.eventId,
        participantName: cfg.guestB.name,
        authorKey: cfg.guestB.key,
        tableLabel: cfg.guestB.table,
        caption: 'Compartiendo risas y recuerdos inolvidables en nuestra mesa.',
        thumbUrl: extraImages[0],
        originalUrl: extraImages[0],
        originalPath: extraImages[0],
        thumbPath: extraImages[0],
        width: 1200,
        height: 1500,
        isFeatured: false,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 12 * 60_000).toISOString(),
      },
      {
        id: p5Id,
        eventId: cfg.eventId,
        participantName: 'Amigos de siempre',
        authorKey: `seed_amigos_${slug}`,
        tableLabel: 'Mesa 5',
        caption: '¡La energía del salón está increíble esta noche!',
        thumbUrl: extraImages[1],
        originalUrl: extraImages[1],
        originalPath: extraImages[1],
        thumbPath: extraImages[1],
        width: 1200,
        height: 1500,
        isFeatured: true,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 7 * 60_000).toISOString(),
      },
      {
        id: p6Id,
        eventId: cfg.eventId,
        participantName: 'Amigos de siempre',
        authorKey: `seed_amigos_${slug}`,
        tableLabel: 'Mesa 5',
        caption: 'Un recuerdo que guardaremos toda la vida.',
        thumbUrl: extraImages[2],
        originalUrl: extraImages[2],
        originalPath: extraImages[2],
        thumbPath: extraImages[2],
        width: 1200,
        height: 1500,
        isFeatured: false,
        allowBigScreen: true,
        moderationStatus: 'approved',
        source: 'editorial_seed',
        createdAt: new Date(now - 4 * 60_000).toISOString(),
      },
    ],
    dedications: [
      {
        id: `ded-${slug}-1`,
        eventId: cfg.eventId,
        authorName: cfg.dedication.author,
        tableLabel: cfg.dedication.table,
        messageText: cfg.dedication.text,
        isFeatured: true,
        moderationStatus: 'approved',
        createdAt: new Date(now - 22 * 60_000).toISOString(),
      },
      {
        id: `ded-${slug}-2`,
        eventId: cfg.eventId,
        authorName: cfg.guestA.name,
        tableLabel: cfg.guestA.table,
        messageText:
          'Gracias por hacernos parte de un día tan lleno de alegría, cariño y detalles inolvidables.',
        isFeatured: true,
        moderationStatus: 'approved',
        createdAt: new Date(now - 11 * 60_000).toISOString(),
      },
    ],
    reactions: {
      [p1Id]: ['seed_1', 'seed_2', 'seed_3', 'seed_4'],
      [p2Id]: ['seed_1', 'seed_2'],
      [p3Id]: ['seed_1', 'seed_2', 'seed_3'],
      [p4Id]: ['seed_1'],
      [p5Id]: ['seed_1', 'seed_2'],
      [p6Id]: ['seed_1'],
    },
    comments: [
      {
        id: `cmt-${slug}-1`,
        eventId: cfg.eventId,
        mediaId: p1Id,
        authorKey: 'seed_commenter',
        authorName: cfg.comment.author,
        body: cfg.comment.body,
        moderationStatus: 'approved',
        createdAt: new Date(now - 15 * 60_000).toISOString(),
      },
      {
        id: `cmt-${slug}-2`,
        eventId: cfg.eventId,
        mediaId: p3Id,
        authorKey: 'seed_commenter_2',
        authorName: cfg.guestA.name,
        body: '¡Nos encanta cómo quedó este recuerdo!',
        moderationStatus: 'approved',
        createdAt: new Date(now - 8 * 60_000).toISOString(),
      },
    ],
  };
}

function readLocalCache(slug: string): LocalSocialCachePayload {
  const clean = slug.trim().toLowerCase();
  const isBodaValeria = clean === 'boda-valeria-alejandro' || clean === 'valeria-alejandro';
  try {
    const raw = window.localStorage.getItem(cacheKey(clean));
    if (raw) {
      const parsed = JSON.parse(raw) as LocalSocialCachePayload;
      if (parsed && Array.isArray(parsed.photos) && parsed.photos.length > 0) {
        if (isBodaValeria) {
          const hasAllWeddingSeeds = parsed.photos.some((p) =>
            p.originalPath?.includes('/images/demo/boda-valeria-alejandro/14-selfie-con-alejandro.webp'),
          );
          if (!hasAllWeddingSeeds) {
            const seeded = buildDemoSeedForSlug(clean)!;
            const userPhotos = parsed.photos.filter((p) => p.source !== 'editorial_seed');
            const merged: LocalSocialCachePayload = {
              photos: [...userPhotos, ...seeded.photos],
              dedications: parsed.dedications?.length ? parsed.dedications : seeded.dedications,
              reactions: { ...seeded.reactions, ...(parsed.reactions ?? {}) },
              comments: parsed.comments?.length ? parsed.comments : seeded.comments,
            };
            writeLocalCache(clean, merged);
            return merged;
          }
        }
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  const seeded = buildDemoSeedForSlug(clean);
  if (seeded) {
    writeLocalCache(clean, seeded);
    return seeded;
  }
  return { photos: [], dedications: [], reactions: {}, comments: [] };
}

function writeLocalCache(slug: string, payload: LocalSocialCachePayload) {
  try {
    window.localStorage.setItem(cacheKey(slug), JSON.stringify(payload));
  } catch {
    // ignore
  }
}

async function fetchViteDevSocialState(slug: string, actorKey: string) {
  if (!import.meta.env.DEV) return null;
  try {
    const res = await fetch(
      `/__aurevia_local_sync/social/${encodeURIComponent(slug)}/state?actorKey=${encodeURIComponent(actorKey)}`,
    );
    if (!res.ok) return null;
    return (await res.json()) as {
      ok: boolean;
      photos: Array<Omit<SocialPhotoItem, 'reactionsCount' | 'likedByMe' | 'commentsCount' | 'comments'>>;
      dedications: SocialDedicationItem[];
      reactions: Record<string, { count: number; likedByMe: boolean }>;
      comments: SocialCommentItem[];
    };
  } catch {
    return null;
  }
}

/**
 * Resolvedor unificado de Aurevia Social (respeta activación opcional y aislamiento por evento).
 */
export function useResolvedSocialEvent(slug?: string): SocialEventResolution {
  const { isAdminAuthorized } = useAuth();
  const effectiveSlug = slug?.trim() || 'valeria-alejandro';
  const localMatch = useLocalEventBySlugOrId(effectiveSlug);
  const [remoteState, setRemoteState] = useState<SocialEventResolution | null>(null);

  useEffect(() => {
    let active = true;
    const clean = effectiveSlug;

    if (localMatch || getLocalEventByIdOrSlug(clean)) {
      setRemoteState(null);
      return;
    }

    // Catálogo de demostración comercial (ej. /demo/social o /social/boda-valeria-alejandro)
    const demoEntry = (
      DEMO_EVENTS as Record<string, (typeof DEMO_EVENTS)[keyof typeof DEMO_EVENTS] | undefined>
    )[clean];
    if (demoEntry) {
      const socialCfg = demoEntry.config.social ?? createDefaultSocialConfig({ enabled: true });
      setRemoteState({
        status: 'ready',
        event: {
          id: `demo-${clean}`,
          slug: clean,
          title: demoEntry.config.title,
          eventDate: demoEntry.config.eventDate,
          source: 'demo_catalog',
          enabledModules: {
            rsvp: true,
            tables: true,
            gallery: true,
            guestbook: true,
            big_screen: true,
            games: Boolean(demoEntry.config.playV2?.enabled),
          },
          invitationConfig: demoEntry.config,
          socialConfig: { ...socialCfg, enabled: true },
          heroImageUrl: demoEntry.coverPhotoUrl,
          signedFrameUrls: {},
        },
      });
      return;
    }

    if (!isSupabaseConfigured) {
      setRemoteState({
        status: 'not_found',
        event: null,
        detailMessage: `No existe ninguna celebración registrada con el enlace "${clean}".`,
      });
      return;
    }

    setRemoteState({ status: 'loading', event: null });

    const run = async () => {
      try {
        const payload = await validateGuestEventAccess(clean);
        if (!active) return;

        // Permitir vista previa del organizador sobre borradores propios
        if ((!payload || !payload.published_config || payload.status === 'draft') && isAdminAuthorized) {
          try {
            const mine = await listMyEvents();
            if (!active) return;
            const found = mine.find((e) => e.slug === clean || e.id === clean);
            if (found) {
              const inv = resolveInvitationConfig(found, found.draft_config ?? found.published_config);
              const socialActive = isAureviaSocialEnabled(inv, found.enabled_modules);
              if (!socialActive) {
                setRemoteState({
                  status: 'social_disabled',
                  event: null,
                  detailMessage: 'Aurevia Social está deshabilitado en la configuración de este evento.',
                });
                return;
              }
              const paths = [
                inv.heroPhotoPath,
                ...(inv.photoLive?.frames?.map((f) => f.storagePath) ?? []),
              ];
              const signed = await resolveSignedUrlsForPaths(paths);
              if (!active) return;
              setRemoteState({
                status: 'ready',
                event: {
                  id: found.id,
                  slug: found.slug,
                  title: found.title,
                  eventDate: found.event_date,
                  source: 'supabase_owner_draft',
                  enabledModules: found.enabled_modules,
                  invitationConfig: inv,
                  socialConfig: inv.social ?? createDefaultSocialConfig({ enabled: true }),
                  heroImageUrl: inv.heroPhotoPath ? signed[inv.heroPhotoPath] : null,
                  signedFrameUrls: signed,
                },
              });
              return;
            }
          } catch {
            // seguir flujo estándar
          }
        }

        if (!payload) {
          setRemoteState({
            status: 'not_found',
            event: null,
            detailMessage: `No encontramos ninguna celebración activa con el enlace "${clean}".`,
          });
          return;
        }

        if (!payload.published_config || payload.status === 'draft') {
          setRemoteState({
            status: 'not_published',
            event: null,
            detailMessage: 'Esta celebración aún se encuentra en preparación.',
          });
          return;
        }

        const inv = resolveInvitationConfig(payload, payload.published_config);
        // Compatibilidad con eventos históricos publicados: si ya tenían gallery habilitada y aún no
        // tenían el objeto `social` definido, preservar su galería activa; si `social` existe, respetar `social.enabled`.
        const legacyCompatEnabled =
          inv.social === undefined && payload.enabled_modules?.gallery === true;
        const effectiveSocialCfg =
          inv.social ?? createDefaultSocialConfig({ enabled: legacyCompatEnabled });
        const socialActive =
          Boolean(effectiveSocialCfg.enabled) && payload.enabled_modules?.gallery !== false;

        if (!socialActive) {
          setRemoteState({
            status: 'social_disabled',
            event: null,
            detailMessage: 'Aurevia Social no está habilitado actualmente para esta celebración.',
          });
          return;
        }

        const paths = [
          inv.heroPhotoPath,
          ...(inv.photoLive?.frames?.map((f) => f.storagePath) ?? []),
        ];
        const signed = await resolveSignedUrlsForPaths(paths);
        if (!active) return;

        setRemoteState({
          status: 'ready',
          event: {
            id: payload.event_id,
            slug: payload.slug,
            title: payload.title,
            eventDate: payload.event_date,
            source: 'supabase_public',
            enabledModules: payload.enabled_modules,
            invitationConfig: { ...inv, social: effectiveSocialCfg },
            socialConfig: effectiveSocialCfg,
            heroImageUrl: inv.heroPhotoPath ? signed[inv.heroPhotoPath] : null,
            signedFrameUrls: signed,
          },
        });
      } catch (err) {
        if (!active) return;
        setRemoteState({
          status: 'connection_error',
          event: null,
          detailMessage: err instanceof Error ? err.message : 'Error de conexión.',
        });
      }
    };

    void run();
    return () => {
      active = false;
    };
  }, [effectiveSlug, isAdminAuthorized, localMatch]);

  return useMemo<SocialEventResolution>(() => {
    if (localMatch) {
      const socialCfg =
        localMatch.config.social ??
        createDefaultSocialConfig({
          enabled: localMatch.id === 'local-valeria-alejandro',
        });
      const active = Boolean(socialCfg.enabled) && localMatch.enabledModules.gallery !== false;
      if (!active) {
        return {
          status: 'social_disabled',
          event: null,
          detailMessage: 'Aurevia Social no está habilitado en la configuración de esta celebración.',
        };
      }
      return {
        status: 'ready',
        event: {
          id: localMatch.id,
          slug: localMatch.slug,
          title: localMatch.title,
          eventDate: localMatch.config.eventDate,
          source: 'local_isolated',
          enabledModules: localMatch.enabledModules,
          invitationConfig: { ...localMatch.config, social: socialCfg },
          socialConfig: socialCfg,
          heroImageUrl:
            localMatch.slug === 'valeria-alejandro'
              ? '/images/editorial/demo-wedding-cover.jpg'
              : null,
          signedFrameUrls: {},
        },
      };
    }

    return remoteState ?? { status: 'loading', event: null };
  }, [localMatch, remoteState]);
}

/**
 * Lista publicaciones fotográficas autorizadas con reacciones y comentarios asociados.
 */
export async function listSocialFeed(params: {
  event: ResolvedSocialEvent;
  actorKey: string;
  actorName?: string;
  filter?: 'recent' | 'popular' | 'featured' | 'mine';
  limit?: number;
  offset?: number;
  includeUnapprovedForAdmin?: boolean;
}): Promise<{ items: SocialPhotoItem[]; total: number }> {
  const {
    event,
    actorKey,
    actorName = '',
    filter = 'recent',
    limit = 18,
    offset = 0,
    includeUnapprovedForAdmin = false,
  } = params;

  const isLocal = event.source === 'local_isolated' || event.source === 'demo_catalog';

  if (isLocal) {
    const localCache = readLocalCache(event.slug);
    const serverState = await fetchViteDevSocialState(event.slug, actorKey);

    // Combinar fotos semilla/locales con el servidor dev LAN por ID sin duplicar
    const photoMap = new Map<
      string,
      Omit<SocialPhotoItem, 'reactionsCount' | 'likedByMe' | 'commentsCount' | 'comments'>
    >();
    localCache.photos.forEach((p) => photoMap.set(p.id, p));
    (serverState?.photos ?? []).forEach((p) => photoMap.set(p.id, p));

    const commentMap = new Map<string, SocialCommentItem>();
    localCache.comments.forEach((c) => commentMap.set(c.id, c));
    (serverState?.comments ?? []).forEach((c) => commentMap.set(c.id, c));
    const allComments = Array.from(commentMap.values());

    let enriched: SocialPhotoItem[] = Array.from(photoMap.values()).map((p) => {
      const srvReaction = serverState?.reactions?.[p.id];
      const fallbackActors = localCache.reactions[p.id] ?? [];
      const reactionsCount = srvReaction
        ? Math.max(srvReaction.count, fallbackActors.length)
        : fallbackActors.length;
      const likedByMe = srvReaction ? srvReaction.likedByMe : fallbackActors.includes(actorKey);
      const photoComments = allComments
        .filter(
          (c) =>
            c.mediaId === p.id &&
            (includeUnapprovedForAdmin || c.moderationStatus === 'approved'),
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

      return {
        ...p,
        reactionsCount,
        likedByMe,
        commentsCount: photoComments.length,
        comments: photoComments,
      };
    });

    if (!includeUnapprovedForAdmin) {
      enriched = enriched.filter((p) => p.moderationStatus === 'approved');
    }

    if (filter === 'featured') {
      enriched = enriched.filter((p) => p.isFeatured);
    } else if (filter === 'mine') {
      const normName = actorName.trim().toLowerCase();
      enriched = enriched.filter(
        (p) =>
          (p.authorKey && p.authorKey === actorKey) ||
          (normName.length >= 2 && p.participantName.trim().toLowerCase() === normName),
      );
    }

    if (filter === 'popular') {
      enriched.sort(
        (a, b) =>
          b.reactionsCount - a.reactionsCount || b.createdAt.localeCompare(a.createdAt),
      );
    } else {
      enriched.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    return {
      total: enriched.length,
      items: enriched.slice(offset, offset + limit),
    };
  }

  // Evento Supabase: reutiliza `getAdminMemoriesDashboard` (admin) o `listApprovedGalleryMedia` (público paginado)
  if (includeUnapprovedForAdmin) {
    const dash = await getAdminMemoriesDashboard(event.id);
    const items: SocialPhotoItem[] = dash.media.map((m) => ({
      id: m.id,
      eventId: m.event_id,
      participantName: m.participant_name,
      tableLabel: m.table_number ? `Mesa ${m.table_number}` : null,
      caption: m.caption,
      thumbUrl: m.thumbUrl,
      originalUrl: m.originalUrl,
      originalPath: m.original_path,
      thumbPath: m.thumb_path,
      width: m.width,
      height: m.height,
      isFeatured: m.is_featured,
      allowBigScreen: m.allow_big_screen !== false,
      moderationStatus: m.moderation_status,
      createdAt: m.created_at,
      reactionsCount: 0,
      likedByMe: false,
      commentsCount: 0,
      comments: [],
    }));
    return { total: items.length, items: items.slice(offset, offset + limit) };
  }

  const gallery = await listApprovedGalleryMedia({
    slug: event.slug,
    featuredOnly: filter === 'featured',
    limit,
    offset,
  });

  // Consultar reacciones y comentarios en lote si la tabla 019 está disponible; degradar limpiamente si no
  const mediaIds = gallery.items.map((i) => i.id);
  const reactionsByMedia = new Map<string, { count: number; likedByMe: boolean }>();
  const commentsByMedia = new Map<string, SocialCommentItem[]>();

  if (mediaIds.length > 0) {
    try {
      const supabase = getSupabaseClient();
      const [rxRes, cmRes] = await Promise.all([
        supabase
          .from('media_reactions')
          .select('media_id, actor_key')
          .eq('event_id', event.id)
          .in('media_id', mediaIds),
        supabase
          .from('media_comments')
          .select('*')
          .eq('event_id', event.id)
          .eq('moderation_status', 'approved')
          .in('media_id', mediaIds)
          .order('created_at', { ascending: true }),
      ]);

      if (!rxRes.error && rxRes.data) {
        for (const row of rxRes.data as Array<{ media_id: string; actor_key: string }>) {
          const cur = reactionsByMedia.get(row.media_id) ?? { count: 0, likedByMe: false };
          cur.count += 1;
          if (row.actor_key === actorKey) cur.likedByMe = true;
          reactionsByMedia.set(row.media_id, cur);
        }
      }
      if (!cmRes.error && cmRes.data) {
        for (const row of cmRes.data as Array<{
          id: string;
          event_id: string;
          media_id: string;
          author_key: string;
          author_name: string;
          body: string;
          moderation_status: ModerationStatus;
          created_at: string;
        }>) {
          const arr = commentsByMedia.get(row.media_id) ?? [];
          arr.push({
            id: row.id,
            eventId: row.event_id,
            mediaId: row.media_id,
            authorKey: row.author_key,
            authorName: row.author_name,
            body: row.body,
            moderationStatus: row.moderation_status,
            createdAt: row.created_at,
          });
          commentsByMedia.set(row.media_id, arr);
        }
      }
    } catch {
      // Compatibilidad limpia si la migración 019 aún no se ha ejecutado en remoto
    }
  }

  let items: SocialPhotoItem[] = gallery.items.map((g) => {
    const rx = reactionsByMedia.get(g.id) ?? { count: 0, likedByMe: false };
    const cms = commentsByMedia.get(g.id) ?? [];
    return {
      id: g.id,
      eventId: event.id,
      participantName: g.participant_name,
      tableLabel: g.table_number ? `Mesa ${g.table_number}` : null,
      caption: g.caption,
      thumbUrl: g.thumbUrl,
      originalUrl: g.originalUrl,
      originalPath: g.original_path,
      thumbPath: g.thumb_path,
      width: g.width,
      height: g.height,
      isFeatured: g.is_featured,
      allowBigScreen: g.allow_big_screen !== false,
      moderationStatus: 'approved',
      createdAt: g.created_at,
      reactionsCount: rx.count,
      likedByMe: rx.likedByMe,
      commentsCount: cms.length,
      comments: cms,
    };
  });

  if (filter === 'mine' && actorName.trim().length >= 2) {
    const norm = actorName.trim().toLowerCase();
    items = items.filter((i) => i.participantName.trim().toLowerCase() === norm);
  } else if (filter === 'popular') {
    items.sort((a, b) => b.reactionsCount - a.reactionsCount);
  }

  return {
    total: filter === 'mine' ? items.length : gallery.total,
    items,
  };
}

/**
 * Publica una fotografía en Aurevia Social reutilizando el procesador y Storage de Memories.
 */
export async function publishSocialPhoto(params: {
  event: ResolvedSocialEvent;
  file: File;
  caption: string;
  participantName: string;
  actorKey: string;
  tableLabel?: string;
  frameId?: string | null;
  source?: 'camera' | 'upload' | 'play_four_moments';
  missionTitle?: string;
  onProgress?: (pct: number) => void;
}): Promise<{ id: string; moderationStatus: ModerationStatus }> {
  const {
    event,
    file,
    caption,
    participantName,
    actorKey,
    tableLabel,
    frameId,
    source = 'camera',
    missionTitle,
    onProgress,
  } = params;

  const isLocal = event.source === 'local_isolated' || event.source === 'demo_catalog';
  const processed = await processMemoryPhoto(file, 1600);
  onProgress?.(40);

  if (isLocal) {
    const [thumbDataUrl, origDataUrl] = await Promise.all([
      blobToDataUrl(processed.thumbFile),
      blobToDataUrl(processed.originalFile),
    ]);
    onProgress?.(85);
    const modStatus: ModerationStatus = event.socialConfig.moderationRequired
      ? 'pending'
      : 'approved';

    const newPhoto: Omit<
      SocialPhotoItem,
      'reactionsCount' | 'likedByMe' | 'commentsCount' | 'comments'
    > = {
      id: `soc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      eventId: event.id,
      participantName: participantName.trim() || 'Invitado',
      authorKey: actorKey,
      tableLabel: tableLabel?.trim() || null,
      caption: caption.trim(),
      thumbUrl: thumbDataUrl,
      originalUrl: origDataUrl,
      originalPath: origDataUrl,
      thumbPath: thumbDataUrl,
      width: processed.width,
      height: processed.height,
      isFeatured: false,
      allowBigScreen: true,
      moderationStatus: modStatus,
      source,
      missionTitle,
      createdAt: new Date().toISOString(),
    };

    const cache = readLocalCache(event.slug);
    cache.photos.unshift(newPhoto);
    writeLocalCache(event.slug, cache);

    if (import.meta.env.DEV) {
      await fetch(`/__aurevia_local_sync/social/${encodeURIComponent(event.slug)}/photo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photo: newPhoto }),
      }).catch(() => undefined);
    }

    onProgress?.(100);
    broadcastSocialUpdate(event.slug);
    return { id: newPhoto.id, moderationStatus: modStatus };
  }

  const res = await uploadProcessedMemoryPhoto({
    slug: event.slug,
    processed,
    participantName: participantName.trim() || 'Invitado',
    caption: caption.trim(),
    consentAccepted: true,
    frameId: frameId ?? null,
    onProgress,
  });

  broadcastSocialUpdate(event.slug);
  return {
    id: res.media_id,
    moderationStatus: (res.moderation_status as ModerationStatus) || 'pending',
  };
}

/**
 * Reutiliza la misma fotografía capturada en "Cuatro momentos" (Play V2) dentro de Aurevia Social
 * cuando el invitado da autorización explícita, sin volver a subir ni duplicar archivos en Storage (Sección 7).
 */
export async function sharePlayMomentReferenceToSocial(params: {
  slug: string;
  eventId: string;
  photoIdHint: string;
  dataUrlOrPath: string;
  participantName: string;
  actorKey: string;
  tableLabel?: string;
  missionTitle: string;
  moderationRequired?: boolean;
}): Promise<void> {
  const modStatus: ModerationStatus = params.moderationRequired ? 'pending' : 'approved';
  const sharedItem: Omit<
    SocialPhotoItem,
    'reactionsCount' | 'likedByMe' | 'commentsCount' | 'comments'
  > = {
    id: `play_ref_${params.photoIdHint}`,
    eventId: params.eventId,
    participantName: params.participantName,
    authorKey: params.actorKey,
    tableLabel: params.tableLabel || null,
    caption: `Cuatro momentos · ${params.missionTitle}`,
    thumbUrl: params.dataUrlOrPath,
    originalUrl: params.dataUrlOrPath,
    originalPath: params.dataUrlOrPath,
    thumbPath: params.dataUrlOrPath,
    width: 1080,
    height: 1350,
    isFeatured: false,
    allowBigScreen: true,
    moderationStatus: modStatus,
    source: 'play_four_moments',
    missionTitle: params.missionTitle,
    createdAt: new Date().toISOString(),
  };

  const cache = readLocalCache(params.slug);
  const existsIdx = cache.photos.findIndex((p) => p.id === sharedItem.id);
  if (existsIdx >= 0) {
    cache.photos[existsIdx] = sharedItem;
  } else {
    cache.photos.unshift(sharedItem);
  }
  writeLocalCache(params.slug, cache);

  if (import.meta.env.DEV) {
    await fetch(`/__aurevia_local_sync/social/${encodeURIComponent(params.slug)}/photo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo: sharedItem }),
    }).catch(() => undefined);
  }

  broadcastSocialUpdate(params.slug);
}

/**
 * Alterna reacción de corazón (1 por participante y fotografía) con validación en servidor.
 */
export async function toggleSocialReaction(params: {
  event: ResolvedSocialEvent;
  mediaId: string;
  actorKey: string;
  actorName: string;
}): Promise<{ liked: boolean; count: number }> {
  const { event, mediaId, actorKey, actorName } = params;
  const isLocal = event.source === 'local_isolated' || event.source === 'demo_catalog';

  if (!isLocal && isSupabaseConfigured) {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.rpc('toggle_media_reaction', {
        p_slug: event.slug,
        p_media_id: mediaId,
        p_actor_key: actorKey,
        p_actor_name: actorName || 'Invitado',
      });
      if (!error && data) {
        const res = data as { liked: boolean; count: number };
        broadcastSocialUpdate(event.slug);
        return res;
      }
    } catch {
      // Fallback local si la migración 019 aún no está en remoto
    }
  }

  if (import.meta.env.DEV) {
    const srv = await fetch(
      `/__aurevia_local_sync/social/${encodeURIComponent(event.slug)}/reaction`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaId, actorKey }),
      },
    ).catch(() => null);
    if (srv && srv.ok) {
      const json = (await srv.json()) as { liked: boolean; count: number };
      const cache = readLocalCache(event.slug);
      const set = new Set(cache.reactions[mediaId] ?? []);
      if (json.liked) set.add(actorKey);
      else set.delete(actorKey);
      cache.reactions[mediaId] = Array.from(set);
      writeLocalCache(event.slug, cache);
      broadcastSocialUpdate(event.slug);
      return { liked: json.liked, count: Math.max(json.count, set.size) };
    }
  }

  const cache = readLocalCache(event.slug);
  const current = new Set(cache.reactions[mediaId] ?? []);
  let liked = false;
  if (current.has(actorKey)) {
    current.delete(actorKey);
    liked = false;
  } else {
    current.add(actorKey);
    liked = true;
  }
  cache.reactions[mediaId] = Array.from(current);
  writeLocalCache(event.slug, cache);
  broadcastSocialUpdate(event.slug);
  return { liked, count: current.size };
}

export async function addSocialComment(params: {
  event: ResolvedSocialEvent;
  mediaId: string;
  authorKey: string;
  authorName: string;
  body: string;
}): Promise<SocialCommentItem> {
  const { event, mediaId, authorKey, authorName, body } = params;
  const cleanBody = body.trim();
  if (!cleanBody || cleanBody.length > 280) {
    throw new Error('Escribe un comentario de hasta 280 caracteres.');
  }
  if (authorName.trim().length < 2) {
    throw new Error('Indica tu nombre antes de comentar.');
  }

  const isLocal = event.source === 'local_isolated' || event.source === 'demo_catalog';
  if (!isLocal && isSupabaseConfigured) {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.rpc('add_media_comment', {
        p_slug: event.slug,
        p_media_id: mediaId,
        p_author_key: authorKey,
        p_author_name: authorName.trim(),
        p_body: cleanBody,
      });
      if (!error && data) {
        const r = data as {
          id: string;
          event_id: string;
          media_id: string;
          author_key: string;
          author_name: string;
          body: string;
          moderation_status: ModerationStatus;
          created_at: string;
        };
        broadcastSocialUpdate(event.slug);
        return {
          id: r.id,
          eventId: r.event_id,
          mediaId: r.media_id,
          authorKey: r.author_key,
          authorName: r.author_name,
          body: r.body,
          moderationStatus: r.moderation_status,
          createdAt: r.created_at,
        };
      }
    } catch {
      // Fallback local
    }
  }

  const modStatus: ModerationStatus = event.socialConfig.commentModerationRequired
    ? 'pending'
    : 'approved';

  if (import.meta.env.DEV) {
    const srv = await fetch(
      `/__aurevia_local_sync/social/${encodeURIComponent(event.slug)}/comment`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mediaId,
          eventId: event.id,
          authorKey,
          authorName: authorName.trim(),
          body: cleanBody,
          moderationStatus: modStatus,
        }),
      },
    ).catch(() => null);
    if (srv && srv.ok) {
      const json = (await srv.json()) as { comment: SocialCommentItem };
      const cache = readLocalCache(event.slug);
      cache.comments.push(json.comment);
      writeLocalCache(event.slug, cache);
      broadcastSocialUpdate(event.slug);
      return json.comment;
    }
  }

  const fallback: SocialCommentItem = {
    id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    eventId: event.id,
    mediaId,
    authorKey,
    authorName: authorName.trim(),
    body: cleanBody,
    moderationStatus: modStatus,
    createdAt: new Date().toISOString(),
  };
  const cache = readLocalCache(event.slug);
  cache.comments.push(fallback);
  writeLocalCache(event.slug, cache);
  broadcastSocialUpdate(event.slug);
  return fallback;
}

export async function deleteSocialComment(params: {
  event: ResolvedSocialEvent;
  commentId: string;
  actorKey: string;
  isAdmin?: boolean;
}): Promise<void> {
  const { event, commentId, actorKey, isAdmin = false } = params;
  const isLocal = event.source === 'local_isolated' || event.source === 'demo_catalog';

  if (!isLocal && isSupabaseConfigured) {
    try {
      const supabase = getSupabaseClient();
      await supabase.rpc('delete_own_media_comment', {
        p_comment_id: commentId,
        p_author_key: actorKey,
      });
    } catch {
      // fallback
    }
  }

  if (import.meta.env.DEV) {
    const res = await fetch(
      `/__aurevia_local_sync/social/${encodeURIComponent(event.slug)}/delete-comment`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commentId, actorKey, isAdmin }),
      },
    ).catch(() => null);
    if (res && res.status === 403) {
      throw new Error('Solo el autor o el administrador puede eliminar este comentario.');
    }
  }

  const cache = readLocalCache(event.slug);
  cache.comments = cache.comments.filter(
    (c) => !(c.id === commentId && (isAdmin || c.authorKey === actorKey)),
  );
  writeLocalCache(event.slug, cache);
  broadcastSocialUpdate(event.slug);
}

export async function listSocialDedications(
  event: ResolvedSocialEvent,
): Promise<SocialDedicationItem[]> {
  const isLocal = event.source === 'local_isolated' || event.source === 'demo_catalog';
  if (isLocal) {
    const cache = readLocalCache(event.slug);
    const srv = await fetchViteDevSocialState(event.slug, '');
    const map = new Map<string, SocialDedicationItem>();
    cache.dedications.forEach((d) => map.set(d.id, d));
    (srv?.dedications ?? []).forEach((d) => map.set(d.id, d));
    return Array.from(map.values())
      .filter((d) => d.moderationStatus === 'approved')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const rows = await listApprovedGuestMessages(event.id);
  return rows.map((r) => ({
    id: r.id,
    eventId: r.event_id,
    authorName: r.author_name,
    messageText: r.message_text,
    signatureDataUrl: r.signature_data_url || undefined,
    isFeatured: r.is_featured,
    moderationStatus: r.moderation_status,
    createdAt: r.created_at,
  }));
}

export async function publishSocialDedication(params: {
  event: ResolvedSocialEvent;
  authorKey: string;
  authorName: string;
  tableLabel?: string;
  messageText: string;
  signatureDataUrl?: string;
}): Promise<{ moderationStatus: ModerationStatus }> {
  const { event, authorKey, authorName, tableLabel, messageText, signatureDataUrl } = params;
  const isLocal = event.source === 'local_isolated' || event.source === 'demo_catalog';

  if (isLocal) {
    const modStatus: ModerationStatus = event.socialConfig.moderationRequired
      ? 'pending'
      : 'approved';
    const item: SocialDedicationItem = {
      id: `ded_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      eventId: event.id,
      authorKey,
      authorName: authorName.trim(),
      tableLabel: tableLabel?.trim() || null,
      messageText: messageText.trim(),
      signatureDataUrl,
      isFeatured: false,
      moderationStatus: modStatus,
      createdAt: new Date().toISOString(),
    };
    const cache = readLocalCache(event.slug);
    cache.dedications.unshift(item);
    writeLocalCache(event.slug, cache);

    if (import.meta.env.DEV) {
      await fetch(`/__aurevia_local_sync/social/${encodeURIComponent(event.slug)}/dedication`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dedication: item }),
      }).catch(() => undefined);
    }

    broadcastSocialUpdate(event.slug);
    return { moderationStatus: modStatus };
  }

  const res = await submitGuestMessage({
    slug: event.slug,
    authorName: authorName.trim(),
    messageText: messageText.trim(),
    signatureDataUrl,
    consentAccepted: true,
  });
  broadcastSocialUpdate(event.slug);
  return { moderationStatus: (res.moderation_status as ModerationStatus) || 'pending' };
}

export async function resolveSocialOriginalUrl(
  event: ResolvedSocialEvent,
  item: SocialPhotoItem,
): Promise<string | null> {
  if (item.originalUrl) return item.originalUrl;
  if (
    item.originalPath.startsWith('data:') ||
    item.originalPath.startsWith('http') ||
    item.originalPath.startsWith('/')
  ) {
    return item.originalPath;
  }
  if (event.source === 'supabase_public' || event.source === 'supabase_owner_draft') {
    return getSignedOriginalUrl(item.originalPath);
  }
  return item.thumbUrl;
}

export async function moderateSocialPhotos(params: {
  slug: string;
  eventId: string;
  isLocal: boolean;
  ids: string[];
  action:
    | 'approve'
    | 'reject'
    | 'hide'
    | 'feature'
    | 'unfeature'
    | 'allow_screen'
    | 'disallow_screen'
    | 'delete';
}): Promise<void> {
  const { slug, eventId, isLocal, ids, action } = params;
  if (!isLocal && isSupabaseConfigured) {
    await moderateMediaBatch(eventId, ids, action);
    broadcastSocialUpdate(slug);
    return;
  }

  const cache = readLocalCache(slug);
  if (action === 'delete') {
    const del = new Set(ids);
    cache.photos = cache.photos.filter((p) => !del.has(p.id));
    if (import.meta.env.DEV) {
      await fetch(`/__aurevia_local_sync/social/${encodeURIComponent(slug)}/moderate-photo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deleteIds: ids }),
      }).catch(() => undefined);
    }
  } else {
    const patch: Record<string, unknown> =
      action === 'approve'
        ? { moderationStatus: 'approved' }
        : action === 'reject'
          ? { moderationStatus: 'rejected' }
          : action === 'hide'
            ? { moderationStatus: 'hidden' }
            : action === 'feature'
              ? { isFeatured: true }
              : action === 'unfeature'
                ? { isFeatured: false }
                : action === 'allow_screen'
                  ? { allowBigScreen: true }
                  : { allowBigScreen: false };

    const target = new Set(ids);
    cache.photos = cache.photos.map((p) => (target.has(p.id) ? { ...p, ...patch } : p));
    if (import.meta.env.DEV) {
      await fetch(`/__aurevia_local_sync/social/${encodeURIComponent(slug)}/moderate-photo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, patch }),
      }).catch(() => undefined);
    }
  }
  writeLocalCache(slug, cache);
  broadcastSocialUpdate(slug);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer la fotografía optimizada.'));
    reader.readAsDataURL(blob);
  });
}
