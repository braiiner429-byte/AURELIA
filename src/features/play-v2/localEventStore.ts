/**
 * Almacén Local Aislado de Eventos para Aurevia Play V2 (Fase 6, 7, 9, 10 y 12).
 * - Permite probar el ecosistema completo (Studio, Mi celebración, Invitación,
 *   Aurevia Play, Play Control y Play TV) sobre el evento de prueba aislado
 *   "Valeria & Alejandro" (Romantic Ivory) y eventos independientes (Standalone)
 *   sin tocar Supabase de producción ni modificar eventos reales de clientes.
 * - Incluye proyección de seguridad `projectPublicPlayConfig` que oculta las
 *   respuestas oficiales al navegador público antes de su revelación.
 */
import { useEffect, useState } from 'react';
import { RESTRUCTURED_PLANS, type PlanCode } from '@/features/commercial/commercialCatalog';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import { UNIVERSAL_STYLE_PRESETS, type StylePresetId } from '@/lib/stylePresets';
import { createDefaultInvitationConfig, type InvitationConfig } from '@/types/template.types';
import type { EnabledModules } from '@/types/event.types';
import { createDefaultSocialConfig } from '@/features/social/types';
import { createDeterministicScramble } from './playV2LocalEngine';
import { pullLocalEventsFromLan, pushLocalEventsToLan } from './lanSyncClient';
import {
  createDefaultPlayV2Config,
  type PlayV2Config,
  type PlayV2EngineState,
} from './types';

export interface CommercialRehearsal {
  customer: string;
  partner: string;
  approval: 'diseno' | 'revision' | 'aprobada';
  privateFilm: boolean;
  closingProjection: boolean;
  promotionalConsent: boolean;
  partnerFilm: boolean;
}

export interface LocalManagedEvent {
  id: string;
  slug: string;
  title: string;
  eventType: InvitationConfig['eventType'];
  planCode: 'essential' | 'memories' | 'experience' | 'signature' | 'standalone_play';
  enabledModules: EnabledModules;
  config: InvitationConfig;
  updatedAtIso: string;
  rehearsal?: CommercialRehearsal;
}

const LOCAL_EVENTS_KEY = 'aurevia_local_managed_events_v2';

export function generateSecureAccessToken(prefix: 'cl' | 'dj' | 'tv'): string {
  const bytes = new Uint8Array(8);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${hex}`;
}

function buildSeededValeriaAlejandroEvent(): LocalManagedEvent {
  const baseWedding = DEMO_EVENTS['boda-valeria-alejandro'].config;
  const preset = UNIVERSAL_STYLE_PRESETS.romantic_ivory;
  const playCfg = createDefaultPlayV2Config('Valeria & Alejandro', 'Nuestra Boda');

  const weddingQuestions = [
    {
      id: 'va-tr-1',
      prompt: '¿Dónde se conocieron Valeria y Alejandro?',
      options: ['En la universidad', 'En una fiesta de amigos', 'En el trabajo', 'Durante un viaje'] as [string, string, string, string],
      correctIndex: 0 as const,
      correctConfirmed: true,
    },
    {
      id: 'va-tr-2',
      prompt: '¿Dónde fue su primera cita oficial?',
      options: ['En un café de El Poblado', 'En el cine', 'En un concierto acústico', 'En un mirador campestre'] as [string, string, string, string],
      correctIndex: 0 as const,
      correctConfirmed: true,
    },
    {
      id: 'va-tr-3',
      prompt: '¿Cuál fue el destino de su primer viaje juntos?',
      options: ['Cartagena de Indias', 'Villa de Leyva', 'Santa Marta', 'Eje Cafetero'] as [string, string, string, string],
      correctIndex: 0 as const,
      correctConfirmed: true,
    },
    {
      id: 'va-tr-4',
      prompt: '¿Cuál es su plan favorito de domingo?',
      options: ['Cocinar pasta y ver películas', 'Madrugar a montar bicicleta', 'Ir a centros comerciales', 'Dormir todo el día'] as [string, string, string, string],
      correctIndex: 0 as const,
      correctConfirmed: true,
    },
    {
      id: 'va-tr-5',
      prompt: '¿Cómo ocurrió la propuesta de matrimonio?',
      options: ['En una cena íntima frente al mar', 'En plena reunión familiar', 'Durante Año Nuevo', 'En la cumbre de una montaña'] as [string, string, string, string],
      correctIndex: 0 as const,
      correctConfirmed: true,
    },
    {
      id: 'va-tr-6',
      prompt: '¿Cuál es la canción que siempre cantan juntos en el carro?',
      options: ['Un clásico romántico en español', 'Heavy metal', 'Música instrumental', 'Tecno europeo'] as [string, string, string, string],
      correctIndex: 0 as const,
      correctConfirmed: true,
    },
    {
      id: 'va-tr-7',
      prompt: '¿Qué comida elegirían sin dudar para celebrar una buena noticia?',
      options: ['Cena italiana con vino tinto', 'Comida rápida de medianoche', 'Ensalada ligera', 'Cereal con leche'] as [string, string, string, string],
      correctIndex: 0 as const,
      correctConfirmed: true,
    },
    {
      id: 'va-tr-8',
      prompt: '¿Cuánto tiempo llevan escribiendo esta historia juntos?',
      options: ['Cinco años inolvidables', 'Seis meses', 'Dieciocho años', 'Un año exacto'] as [string, string, string, string],
      correctIndex: 0 as const,
      correctConfirmed: true,
    },
    {
      id: 'va-tr-9',
      prompt: '¿Qué destino eligieron para su luna de miel?',
      options: ['Italia y la Costa Amalfitana', 'Alaska en invierno', 'Un retiro sin conexión', 'Quedarse en casa'] as [string, string, string, string],
      correctIndex: 0 as const,
      correctConfirmed: true,
    },
    {
      id: 'va-tr-10',
      prompt: 'Pregunta Final (×2): ¿Cuál es el mayor sueño que comienzan a construir hoy?',
      options: [
        'Mudarse cada mes',
        'Un hogar lleno de calma, viajes y familia unida',
        'Vivir sin música',
        'No volver a hacer fiestas',
      ] as [string, string, string, string],
      correctIndex: 1 as const,
      correctConfirmed: true,
    },
  ];

  const weddingDilemmas = [
    {
      id: 'va-dl-1',
      prompt: '¿Quién es más romántico y detallista?',
      optionALabel: 'Valeria',
      optionAPhotoUrl: '/images/editorial/demo-wedding-cover.jpg',
      optionBLabel: 'Alejandro',
      optionBPhotoUrl: '/images/editorial/hero-celebration.jpg',
      officialIndex: 1 as const,
      officialConfirmed: true,
      explanation: 'Alejandro guarda cada nota y siempre prepara las sorpresas de aniversario.',
    },
    {
      id: 'va-dl-2',
      prompt: '¿Quién tarda más tiempo en arreglarse antes de salir?',
      optionALabel: 'Valeria',
      optionBLabel: 'Alejandro',
      officialIndex: 1 as const,
      officialConfirmed: true,
      explanation: '¡Sorpresa! Alejandro revisa tres veces cada detalle antes de salir.',
    },
    {
      id: 'va-dl-3',
      prompt: '¿Quién dio el primer paso para comenzar esta historia?',
      optionALabel: 'Valeria',
      optionBLabel: 'Alejandro',
      officialIndex: 0 as const,
      officialConfirmed: true,
      explanation: 'Valeria fue quien escribió el primer mensaje que lo cambió todo.',
    },
    {
      id: 'va-dl-4',
      prompt: '¿Quién tiene más paciencia en los viajes largos?',
      optionALabel: 'Valeria',
      optionBLabel: 'Alejandro',
      officialIndex: 0 as const,
      officialConfirmed: true,
      explanation: 'Siempre lleva la ruta y la música lista con total serenidad.',
    },
    {
      id: 'va-dl-5',
      prompt: '¿Quién se emocionará primero durante el brindis nupcial?',
      optionALabel: 'Valeria',
      optionBLabel: 'Alejandro',
      officialIndex: 1 as const,
      officialConfirmed: true,
      explanation: 'Desde el ensayo general confesó que no podría contener la emoción.',
    },
  ];

  const fullPlay: PlayV2Config = {
    ...playCfg,
    enabled: true,
    standaloneMode: false,
    preparationStatus: 'ready',
    scheduledStartIso: '2027-12-19T20:00',
    scheduledCloseIso: '2027-12-20T01:30',
    animationsEnabled: true,
    trivia: {
      ...playCfg.trivia,
      autoAdvance: true,
      questions: weddingQuestions,
    },
    dilemma: {
      ...playCfg.dilemma,
      autoAdvance: true,
      items: weddingDilemmas,
    },
    fourMoments: {
      ...playCfg.fourMoments,
      hasHoraLoca: true,
      collageSettings: {
        defaultFormat: 'story_1080_1920',
        showEventTitle: true,
        showDate: true,
        showMonogram: true,
      },
      missions: [
        {
          key: 'protagonist',
          title: 'Con los novios',
          description: 'Captura un recuerdo inolvidable junto a Valeria & Alejandro.',
          guestInstructions: 'Acércate en un momento libre y sonríe para el álbum oficial.',
          iconKey: 'crown',
          frameStyleId: 'signature_gold',
          lockedUntilHoraLoca: false,
        },
        {
          key: 'my_people',
          title: 'Mi gente',
          description: 'Una fotografía con tu familia, pareja o compañeros de mesa.',
          guestInstructions: 'Reúne a tu mesa antes del brindis.',
          iconKey: 'users',
          frameStyleId: 'botanical_ivory',
          lockedUntilHoraLoca: false,
        },
        {
          key: 'new_connection',
          title: 'Una nueva conexión',
          description: 'Tómate una fotografía espontánea con invitados de otra mesa.',
          guestInstructions: 'Ideal para conocer a la otra familia de la boda.',
          iconKey: 'sparkles',
          frameStyleId: 'editorial_minimal',
          lockedUntilHoraLoca: false,
        },
        {
          key: 'hora_loca',
          title: 'La hora loca',
          description: 'La energía de la pista cuando comience la celebración nocturna.',
          guestInstructions: 'Se activará en vivo al sonar la señal de Hora Loca.',
          iconKey: 'party',
          frameStyleId: 'golden_party',
          lockedUntilHoraLoca: true,
        },
      ],
    },
    secretMessage: {
      phrase: 'Gracias por ser parte de nuestra felicidad',
      signature: 'Valeria & Alejandro',
      durationSeconds: 45,
      cinematicStyle: 'wax_envelope',
      monogramOverride: 'V & A',
      soundEnabled: true,
    },
    podiumPrizesCount: 3,
    prizes: [
      {
        rank: 1,
        label: '1° Puesto · Gran Campeón',
        prizeTitle: 'Cena Romántica o Gourmet para Dos',
        claimInstructions: 'Acércate al maestro de ceremonias mostrando tu código de pase.',
      },
      {
        rank: 2,
        label: '2° Puesto · Segundo Lugar',
        prizeTitle: 'Botella Reserva Especial de los Novios',
        claimInstructions: 'Entrega directa en la mesa principal al finalizar el podio.',
      },
      {
        rank: 3,
        label: '3° Puesto · Tercer Lugar',
        prizeTitle: 'Obsequio Artesanal Edición Boda',
        claimInstructions: 'Reclámalo junto a la estación de recuerdos.',
      },
    ],
    accessControl: {
      clientToken: 'cl_valeria_alejandro_2027',
      djToken: 'dj_valeria_alejandro_2027',
      tvToken: 'tv_valeria_alejandro_2027',
      clientEditingAllowed: true,
      lastApprovedAtIso: new Date().toISOString(),
      versionHistory: [
        {
          version: 1,
          savedAtIso: new Date().toISOString(),
          actor: 'studio',
          summary: 'Preparación inicial verificada con plantilla Romantic Ivory.',
        },
      ],
    },
    visualOverride: {
      useInvitationTheme: true,
      stylePresetId: 'romantic_ivory',
    },
  };

  const fullInvitation: InvitationConfig = {
    ...baseWedding,
    title: 'Nuestra Boda',
    subtitle: 'Nos casamos para celebrar una vida juntos',
    honorees: 'Valeria & Alejandro',
    monogram: 'V & A',
    stylePresetId: 'romantic_ivory',
    templateCategory: 'wedding',
    theme: { ...preset.theme },
    identity: { ...preset.identity },
    playV2: fullPlay,
    social: createDefaultSocialConfig({ enabled: true }),
  };

  return {
    id: 'local-valeria-alejandro',
    slug: 'valeria-alejandro',
    title: 'Valeria & Alejandro',
    eventType: 'wedding',
    planCode: 'signature',
    enabledModules: {
      rsvp: true,
      tables: true,
      gallery: true,
      guestbook: true,
      big_screen: true,
      games: true,
    },
    config: fullInvitation,
    updatedAtIso: new Date().toISOString(),
  };
}

export function listLocalManagedEvents(): LocalManagedEvent[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_EVENTS_KEY);
    if (!raw) {
      const seeded = [buildSeededValeriaAlejandroEvent()];
      window.localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as LocalManagedEvent[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = [buildSeededValeriaAlejandroEvent()];
      window.localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed.map((ev) => {
      if (ev.planCode === 'standalone_play' && !ev.config.playV2?.standaloneMode) {
        const repairedPlay =
          ev.config.playV2 ?? createDefaultPlayV2Config(ev.config.honorees, ev.title);
        return {
          ...ev,
          config: {
            ...ev.config,
            playV2: {
              ...repairedPlay,
              standaloneMode: true,
            },
          },
        };
      }
      return ev;
    });
  } catch {
    return [buildSeededValeriaAlejandroEvent()];
  }
}

export function getLocalEventByIdOrSlug(idOrSlug: string): LocalManagedEvent | null {
  const all = listLocalManagedEvents();
  return all.find((e) => e.id === idOrSlug || e.slug === idOrSlug) ?? null;
}

export function saveLocalManagedEvent(updated: LocalManagedEvent): LocalManagedEvent {
  const all = listLocalManagedEvents();
  const permissions = updated.rehearsal && updated.planCode !== 'standalone_play' ? RESTRUCTURED_PLANS[updated.planCode].permissions : null;
  const playActive = Boolean(updated.config.playV2?.enabled && (permissions?.games ?? true));
  const socialActive = Boolean((updated.config.social?.enabled ?? updated.enabledModules.gallery) && (permissions?.liveGallery ?? true));
  const nextItem: LocalManagedEvent = {
    ...updated,
    config: permissions ? {
      ...updated.config,
      playV2: updated.config.playV2 && { ...updated.config.playV2, enabled: playActive },
      social: updated.config.social && { ...updated.config.social, enabled: socialActive, liveProjectionEnabled: false },
      photoLive: updated.config.photoLive && { ...updated.config.photoLive, enabled: socialActive },
    } : updated.config,
    enabledModules: {
      ...updated.enabledModules,
      games: playActive,
      gallery: socialActive,
      guestbook: socialActive,
    },
    updatedAtIso: new Date().toISOString(),
  };
  const exists = all.some((e) => e.id === nextItem.id);
  const nextList = exists
    ? all.map((e) => (e.id === nextItem.id ? nextItem : e))
    : [nextItem, ...all];

  try {
    window.localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(nextList));
  } catch {
    // ignore storage errors
  }

  // Sincronización LAN en entorno local para que iPad y celular reciban cambios de Studio
  void pushLocalEventsToLan(nextList);

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel('aurevia-local-events-sync');
      ch.postMessage({ eventId: nextItem.id, slug: nextItem.slug });
      ch.close();
    } catch {
      // ignore
    }
  }
  return nextItem;
}

export function resetValeriaAlejandroDemoEvent(): LocalManagedEvent {
  const seeded = buildSeededValeriaAlejandroEvent();
  return saveLocalManagedEvent(seeded);
}

/**
 * Crea un nuevo evento local aislado (con invitación integrada o Aurevia Play Independiente — Sección 19).
 */
export function createLocalPlayEvent(params: {
  title: string;
  honorees: string;
  slug: string;
  presetId: StylePresetId;
  standaloneMode: boolean;
  eventDateIso: string;
  commercial?: { plan: Exclude<PlanCode, 'signature'>; customer: string; partner: string };
}): LocalManagedEvent {
  const preset = UNIVERSAL_STYLE_PRESETS[params.presetId] ?? UNIVERSAL_STYLE_PRESETS.romantic_ivory;
  const monogram = params.honorees
    .split(/[&\s]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join(' · ') || 'A · P';

  // Regla comercial oficial (Sección 5): en toda nueva invitación creada en Studio,
  // Aurevia Play inicia DESACTIVADO por defecto. Solo inicia activo en Modalidad Independiente.
  const commercial = params.standaloneMode ? undefined : params.commercial;
  const permissions = commercial ? RESTRUCTURED_PLANS[commercial.plan].permissions : null;
  const initialPlayEnabled = Boolean(params.standaloneMode);
  const playCfg = createDefaultPlayV2Config(params.honorees, params.title, {
    enabled: initialPlayEnabled,
  });
  playCfg.standaloneMode = params.standaloneMode;
  playCfg.preparationStatus = 'draft';
  playCfg.scheduledStartIso = `${params.eventDateIso.slice(0, 10)}T20:00`;
  playCfg.accessControl = {
    clientToken: generateSecureAccessToken('cl'),
    djToken: generateSecureAccessToken('dj'),
    tvToken: generateSecureAccessToken('tv'),
    clientEditingAllowed: true,
    versionHistory: [
      {
        version: 1,
        savedAtIso: new Date().toISOString(),
        actor: 'studio',
        summary: params.standaloneMode
          ? 'Creación en modalidad Aurevia Play Independiente.'
          : 'Creación de invitación digital (Aurevia Play desactivado por defecto).',
      },
    ],
  };
  playCfg.visualOverride = {
    useInvitationTheme: !params.standaloneMode,
    stylePresetId: params.presetId,
    monogram,
  };

  const baseInv = createDefaultInvitationConfig(preset.baseTemplateId, {
    title: params.title,
    honorees: params.honorees,
    monogram,
    eventType: preset.suggestedDbEventType,
    eventDate: new Date(params.eventDateIso).toISOString(),
    stylePresetId: params.presetId,
    templateCategory: params.presetId ? preset.templateCategory : undefined,
    theme: { ...preset.theme },
    identity: { ...preset.identity },
    playV2: playCfg,
    // Sección 2: Aurevia Social desactivado por defecto en nuevas invitaciones
    social: createDefaultSocialConfig({ enabled: Boolean(permissions?.liveGallery) }),
  });
  const invCfg: InvitationConfig = {
    ...baseInv,
    sections: baseInv.sections.map((s) =>
      s.id === 'rsvp' ? { ...s, enabled: !params.standaloneMode } : s,
    ),
  };

  const created: LocalManagedEvent = {
    id: `local-${Date.now()}`,
    slug: params.slug,
    title: params.title,
    eventType: preset.suggestedDbEventType,
    planCode: params.standaloneMode ? 'standalone_play' : commercial?.plan ?? 'signature',
    rehearsal: commercial ? {
      customer: commercial.customer, partner: commercial.partner, approval: 'diseno',
      privateFilm: false, closingProjection: false, promotionalConsent: false, partnerFilm: false,
    } : undefined,
    enabledModules: {
      rsvp: !params.standaloneMode,
      tables: !params.standaloneMode && (permissions?.tables ?? true),
      gallery: Boolean(permissions?.liveGallery),
      guestbook: Boolean(permissions?.guestbook),
      big_screen: !commercial,
      games: initialPlayEnabled,
    },
    config: invCfg,
    updatedAtIso: new Date().toISOString(),
  };

  return saveLocalManagedEvent(created);
}

/**
 * Protección de respuestas y frase secreta (Sección 28):
 * Construye una proyección segura para vistas públicas (Invitado y Pantalla Gigante)
 * ocultando las respuestas correctas hasta que la ronda correspondiente sea revelada.
 */
export function projectPublicPlayConfig(
  authoritativeConfig: PlayV2Config,
  state: PlayV2EngineState,
): PlayV2Config {
  const triviaRevealedIdx =
    state.triviaCursor.phase === 'reveal' || state.triviaCursor.phase === 'finished'
      ? state.triviaCursor.questionIndex
      : state.triviaCursor.questionIndex - 1;

  const dilemmaRevealedIdx =
    state.dilemmaCursor.phase === 'reveal' || state.dilemmaCursor.phase === 'finished'
      ? state.dilemmaCursor.dilemmaIndex
      : state.dilemmaCursor.dilemmaIndex - 1;

  const secretRevealed = state.secretMessagePhase === 'revealed';

  return {
    ...authoritativeConfig,
    // No exponer tokens privados de administración/cliente/DJ al estado público
    accessControl: undefined,
    trivia: {
      ...authoritativeConfig.trivia,
      questions: authoritativeConfig.trivia.questions.map((q, idx) => ({
        ...q,
        // Antes de revelar la pregunta, el navegador público no recibe el índice real
        correctIndex: idx <= triviaRevealedIdx ? q.correctIndex : 0,
      })),
    },
    dilemma: {
      ...authoritativeConfig.dilemma,
      items: authoritativeConfig.dilemma.items.map((d, idx) => ({
        ...d,
        officialIndex: idx <= dilemmaRevealedIdx ? d.officialIndex : 0,
        explanation: idx <= dilemmaRevealedIdx ? d.explanation : undefined,
      })),
    },
    secretMessage: {
      ...authoritativeConfig.secretMessage,
      scrambledTokens: createDeterministicScramble(
        authoritativeConfig.secretMessage.phrase,
        23,
      ),
      // El banco desordenado se entrega en scrambledTokens; la frase ordenada solo se expone al revelarse
      phrase: secretRevealed ? authoritativeConfig.secretMessage.phrase : '',
    },
  };
}

export function useLocalManagedEvents(): LocalManagedEvent[] {
  const [events, setEvents] = useState<LocalManagedEvent[]>(() => listLocalManagedEvents());

  useEffect(() => {
    const refresh = () => setEvents(listLocalManagedEvents());
    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel('aurevia-local-events-sync');
      ch.onmessage = refresh;
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_EVENTS_KEY) refresh();
    };
    window.addEventListener('storage', onStorage);

    // En desarrollo local (`vite dev`), sincronizar también con el puente LAN (PC <-> iPad/Celular)
    let lanTimer: number | null = null;
    if (import.meta.env.DEV) {
      const syncFromLan = async () => {
        const remote = await pullLocalEventsFromLan();
        if (!remote || remote.length === 0) {
          void pushLocalEventsToLan(listLocalManagedEvents());
          return;
        }
        const local = listLocalManagedEvents();
        const mergedMap = new Map<string, LocalManagedEvent>();
        local.forEach((ev) => mergedMap.set(ev.id, ev));
        let changed = false;
        remote.forEach((rem) => {
          const cur = mergedMap.get(rem.id);
          if (!cur || new Date(rem.updatedAtIso).getTime() > new Date(cur.updatedAtIso).getTime()) {
            mergedMap.set(rem.id, rem);
            changed = true;
          }
        });
        if (changed) {
          const nextArr = Array.from(mergedMap.values());
          try {
            window.localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(nextArr));
          } catch {
            // ignore
          }
          setEvents(nextArr);
        }
      };
      void syncFromLan();
      lanTimer = window.setInterval(() => void syncFromLan(), 2000);
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      ch?.close();
      if (lanTimer !== null) window.clearInterval(lanTimer);
    };
  }, []);

  return events;
}

export function useLocalEventBySlugOrId(idOrSlug?: string): LocalManagedEvent | null {
  const events = useLocalManagedEvents();
  if (!idOrSlug) return null;
  return events.find((e) => e.id === idOrSlug || e.slug === idOrSlug) ?? null;
}
