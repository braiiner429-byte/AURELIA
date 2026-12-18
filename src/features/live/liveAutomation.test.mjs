import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDateTimeInZone, getLiveAutomationPhase, getLiveSceneIntervalMs, normalizeLiveAutomationConfig, parseDateTimeInZone, selectAutomaticLiveScenes } from './liveAutomation.mjs';

test('programación automática respeta inicio y fin opcionales', () => {
  const config = normalizeLiveAutomationConfig({ startsAt: '2026-12-01T20:00:00Z', endsAt: '2026-12-01T23:00:00Z' });
  assert.equal(getLiveAutomationPhase(config, Date.parse('2026-12-01T19:59:00Z')), 'scheduled');
  assert.equal(getLiveAutomationPhase(config, Date.parse('2026-12-01T20:00:00Z')), 'running');
  assert.equal(getLiveAutomationPhase(config, Date.parse('2026-12-01T23:00:00Z')), 'finished');
});

test('inicio y cierre se convierten usando la zona horaria de la celebración', () => {
  const iso = parseDateTimeInZone('2026-12-01T20:30', 'America/Bogota');
  assert.equal(iso, '2026-12-02T01:30:00.000Z');
  assert.equal(formatDateTimeInZone(iso, 'America/Bogota'), '2026-12-01T20:30');
});

test('la programación solo incluye escenas de los módulos activos', () => {
  const scenes = [
    { id: 'bienvenida' }, { id: 'social-qr' }, { id: 'qr' }, { id: 'foto-social', photoIds: ['s1'], requiresSocial: true },
    { id: 'foto-invitacion', photoIds: ['i1'] }, { id: 'mensaje-1' }, { id: 'ranking' }, { id: 'gracias' },
  ];
  const content = { photos: true, dedications: true, qr: true, playResults: true };
  const select = (socialEnabled, playEnabled, liveEnabled = true) => selectAutomaticLiveScenes(scenes, {
    liveEnabled, socialEnabled, playEnabled, phase: 'running', content,
  }).map((scene) => scene.id);
  assert.deepEqual(select(false, false), ['bienvenida', 'foto-invitacion', 'gracias']);
  assert.deepEqual(select(true, false), ['bienvenida', 'social-qr', 'foto-social', 'foto-invitacion', 'mensaje-1', 'gracias']);
  assert.deepEqual(select(false, true), ['bienvenida', 'qr', 'foto-invitacion', 'ranking', 'gracias']);
  assert.deepEqual(select(true, true, false), []);
  assert.deepEqual(selectAutomaticLiveScenes([...scenes.slice(0, -1), { id: 'premiación' }, scenes.at(-1)], {
    liveEnabled: true, socialEnabled: false, playEnabled: true, phase: 'finished', content,
  }).map((scene) => scene.id), ['premiación', 'gracias']);
});

test('ritmos tienen intervalos definidos y configuración inválida cae en valores seguros', () => {
  assert.equal(getLiveSceneIntervalMs('tranquilo'), 14_000);
  assert.equal(getLiveSceneIntervalMs('equilibrado'), 9_000);
  assert.equal(getLiveSceneIntervalMs('dinamico'), 6_000);
  assert.equal(normalizeLiveAutomationConfig(null).content.photos, true);
  assert.equal(normalizeLiveAutomationConfig({ pace: 'unknown', content: { photos: false } }).pace, 'equilibrado');
});
