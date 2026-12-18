import test from 'node:test';
import assert from 'node:assert/strict';
import { formatSafeEventDate, normalizeEventDate, toIsoEventDate } from './eventDate.mjs';

test('normaliza ausencia, fecha incompleta y offset PostgreSQL no ISO a null', () => {
  assert.equal(normalizeEventDate(null), null);
  assert.equal(normalizeEventDate(''), null);
  assert.equal(normalizeEventDate('2026-12'), null);
  assert.equal(normalizeEventDate('2026-12-01T17:00:00-05'), null);
  assert.equal(normalizeEventDate('2026-12-01T17:00:00-0500'), '2026-12-01T17:00:00-0500');
  assert.equal(normalizeEventDate('2026-02-30T17:00:00-05:00'), null);
});

test('conserva fecha completa válida y serializa el mismo instante a ISO UTC', () => {
  const value = '2026-12-01T17:00:00-05:00';
  assert.equal(normalizeEventDate(value), value);
  assert.equal(toIsoEventDate(value), '2026-12-01T22:00:00.000Z');
});

test('el render no lanza por fecha o zona horaria inválida', () => {
  assert.equal(formatSafeEventDate('2026-12-01T17:00:00-05', { dateStyle: 'full' }), 'Fecha por confirmar');
  assert.match(formatSafeEventDate('2026-12-01T17:00:00-05:00', { dateStyle: 'long' }, 'es-CO', 'Zona/NoExiste'), /2026/);
});

test('la escritura rechaza una fecha inválida en vez de inventar otra', () => {
  assert.throws(() => toIsoEventDate('2026-12'), /fecha del evento no es válida/i);
});
