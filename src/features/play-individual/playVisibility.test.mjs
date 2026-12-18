import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldShowPlay } from './playVisibility.mjs';

test('publicación sigue la habilitación oficial y no flags legacy', async (t) => {
  await t.test('apagado permanece oculto aunque Play V2 diga true', () => {
    assert.equal(shouldShowPlay({ surface: 'published', enabled: false, playV2: { enabled: true } }), false);
  });
  await t.test('estado nulo no habilita acceso público', () => {
    assert.equal(shouldShowPlay({ surface: 'published', enabled: null, games: true }), false);
  });
  await t.test('estado individual activo permite los tres estados del motor', () => {
    for (const state of ['scheduled', 'available', 'finished']) {
      assert.equal(shouldShowPlay({ surface: 'published', enabled: true, state, playV2: { enabled: false } }), true);
    }
  });
});

test('vista previa sigue la configuración guardada del motor individual', async (t) => {
  await t.test('borrador apagado no se reactiva por Play V2 antiguo', () => {
    assert.equal(shouldShowPlay({ surface: 'draft', enabled: false, playV2: { enabled: true } }), false);
  });
  await t.test('borrador activo se previsualiza aunque Play V2 esté apagado', () => {
    assert.equal(shouldShowPlay({ surface: 'draft', enabled: true, playV2: { enabled: false } }), true);
  });
});

test('sin una fuente explícita no se muestra Play', () => {
  assert.equal(shouldShowPlay({ surface: 'published', enabled: undefined }), false);
  assert.equal(shouldShowPlay({ surface: 'unknown', enabled: true }), false);
});
