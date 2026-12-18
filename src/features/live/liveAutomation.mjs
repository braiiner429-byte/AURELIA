export const DEFAULT_LIVE_AUTOMATION_CONFIG = {
  startsAt: null,
  endsAt: null,
  pace: 'equilibrado',
  content: { photos: true, dedications: true, qr: true, playResults: true },
};

export function normalizeLiveAutomationConfig(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return DEFAULT_LIVE_AUTOMATION_CONFIG;
  const content = value.content && typeof value.content === 'object' ? value.content : {};
  const pace = value.pace === 'tranquilo' || value.pace === 'dinamico' ? value.pace : 'equilibrado';
  const validTime = (time) => typeof time === 'string' && Number.isFinite(Date.parse(time)) ? time : null;
  return {
    startsAt: validTime(value.startsAt),
    endsAt: validTime(value.endsAt),
    pace,
    content: {
      photos: content.photos !== false,
      dedications: content.dedications !== false,
      qr: content.qr !== false,
      playResults: content.playResults !== false,
    },
  };
}

export function getLiveAutomationPhase(config, now = Date.now()) {
  if (config.startsAt && now < Date.parse(config.startsAt)) return 'scheduled';
  if (config.endsAt && now >= Date.parse(config.endsAt)) return 'finished';
  return 'running';
}

export function getLiveSceneIntervalMs(pace) {
  if (pace === 'tranquilo') return 14_000;
  if (pace === 'dinamico') return 6_000;
  return 9_000;
}

export function selectAutomaticLiveScenes(scenes, { liveEnabled, socialEnabled, playEnabled, phase, content }) {
  if (!liveEnabled) return [];
  if (phase === 'scheduled') {
    const welcome = scenes.find((scene) => scene.id === 'bienvenida');
    return welcome ? [welcome] : scenes.slice(0, 1);
  }
  if (phase === 'finished') {
    return scenes.filter((scene) => scene.id === 'gracias' || (playEnabled && content.playResults && scene.id === 'premiación'));
  }
  return scenes.filter((scene) => {
    if (scene.id === 'qr') return content.qr && playEnabled;
    if (scene.id === 'social-qr') return content.qr && socialEnabled;
    if (scene.photoIds) return content.photos && (!scene.requiresSocial || socialEnabled);
    if (scene.id.startsWith('mensaje-')) return content.dedications && socialEnabled;
    if (['estadísticas', 'ranking', 'premiación', 'próximamente'].includes(scene.id)) return content.playResults && playEnabled;
    return true;
  });
}

export function formatDateTimeInZone(value, timeZone) {
  if (!value) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}T${fields.hour}:${fields.minute}`;
}

export function parseDateTimeInZone(value, timeZone) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, y, m, d, h, min] = match.map(Number);
  const desiredUtc = Date.UTC(y, m - 1, d, h, min);
  let timestamp = desiredUtc;
  for (let pass = 0; pass < 3; pass += 1) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(timestamp));
    const fields = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
    const representedUtc = Date.UTC(fields.year, fields.month - 1, fields.day, fields.hour, fields.minute);
    timestamp += desiredUtc - representedUtc;
  }
  return new Date(timestamp).toISOString();
}
