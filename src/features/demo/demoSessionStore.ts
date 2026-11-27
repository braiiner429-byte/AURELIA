import { DEMO_EVENTS, type DemoGuestMessage, type DemoPhotoItem, type DemoSlug, type DemoSong } from './demoEventsData';

export type DemoLiveSceneKey =
  | 'welcome'
  | 'photo_mosaic'
  | 'audiovisual_mural'
  | 'guest_messages'
  | 'trivia'
  | 'leaderboard'
  | 'raffle'
  | 'dj_poll'
  | 'countdown'
  | 'qr_display';

export interface DemoSessionState {
  sessionId: string;
  createdAt: number;
  expiresAt: number;
  participantName: string;
  rsvpStatus: 'pending' | 'confirmed' | 'declined';
  attendingMembers: string[];
  dietaryNote: string;
  myPoints: number;
  triviaAnswers: Record<string, number>;
  bingoCompletedIds: string[];
  qrClaimedIds: string[];
  buzzerPressedAt: string | null;
  songs: DemoSong[];
  votedSongIds: string[];
  photos: DemoPhotoItem[];
  messages: DemoGuestMessage[];
  reactions: { heart: number; clap: number; party: number; star: number };
  lastRaffleWinner: { prize: string; winner: string } | null;
  liveScene: DemoLiveSceneKey;
  liveAnnouncement: string;
  countdownEndsAt: number | null;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 horas

function getSessionId(): string {
  const key = 'aurevia_demo_visitor_sid';
  let sid = sessionStorage.getItem(key);
  if (!sid) {
    sid = `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(key, sid);
  }
  return sid;
}

export function createInitialDemoSession(slug: DemoSlug): DemoSessionState {
  const def = DEMO_EVENTS[slug];
  const now = Date.now();
  return {
    sessionId: getSessionId(),
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
    participantName: def.exampleGuest.members[0] || 'Invitado Demo',
    rsvpStatus: 'pending',
    attendingMembers: [def.exampleGuest.members[0]],
    dietaryNote: '',
    myPoints: 120,
    triviaAnswers: {},
    bingoCompletedIds: [],
    qrClaimedIds: [],
    buzzerPressedAt: null,
    songs: def.songs.map((s) => ({ ...s })),
    votedSongIds: [],
    photos: def.initialPhotos.map((p) => ({ ...p })),
    messages: def.initialMessages.map((m) => ({ ...m })),
    reactions: { heart: 14, clap: 9, party: 18, star: 7 },
    lastRaffleWinner: null,
    liveScene: 'welcome',
    liveAnnouncement: def.headline,
    countdownEndsAt: null,
  };
}

function storageKey(slug: DemoSlug): string {
  return `aurevia_demo_state_${slug}_${getSessionId()}`;
}

export function loadDemoSession(slug: DemoSlug): DemoSessionState {
  try {
    const raw = localStorage.getItem(storageKey(slug));
    if (!raw) {
      const fresh = createInitialDemoSession(slug);
      saveDemoSession(slug, fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as DemoSessionState;
    if (!parsed.expiresAt || Date.now() > parsed.expiresAt) {
      const fresh = createInitialDemoSession(slug);
      saveDemoSession(slug, fresh);
      return fresh;
    }
    return parsed;
  } catch {
    return createInitialDemoSession(slug);
  }
}

export function saveDemoSession(slug: DemoSlug, state: DemoSessionState): void {
  localStorage.setItem(storageKey(slug), JSON.stringify(state));
  if (typeof BroadcastChannel !== 'undefined') {
    const ch = new BroadcastChannel(`aurevia-demo-${slug}-${state.sessionId}`);
    ch.postMessage(state);
    ch.close();
  }
}

export function resetDemoSession(slug: DemoSlug): DemoSessionState {
  const fresh = createInitialDemoSession(slug);
  saveDemoSession(slug, fresh);
  return fresh;
}
