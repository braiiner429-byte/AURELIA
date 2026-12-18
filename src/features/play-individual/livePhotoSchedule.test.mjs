import assert from 'node:assert/strict';
import test from 'node:test';
import { createLivePhotoScenes } from './livePhotoSchedule.mjs';
import { filterLiveDisplayableMedia } from '../memories/liveMediaPolicy.mjs';

function photo(id, days = 0) {
  return {
    id, url: `https://example.invalid/${id}`, source: 'social', width: 1600, height: 900,
    createdAt: new Date(Date.now() - days * 86_400_000).toISOString(),
  };
}

test('programa todas las fotos una vez y compone escenas editoriales', () => {
  const items = Array.from({ length: 10 }, (_, index) => photo(`p${index}`));
  const scenes = createLivePhotoScenes(items, { random: () => 0.41 });
  assert.deepEqual(scenes.flatMap((scene) => scene.photos.map((item) => item.id)).sort(),
    items.map((item) => item.id).sort());
  assert.deepEqual(scenes.slice(0, 4).map((scene) => scene.layout), ['single', 'duo', 'triptych', 'mosaic']);
  assert.equal(new Set(scenes.flatMap((scene) => scene.photos.map((item) => item.id))).size, items.length);
});

test('conserva fotos antiguas, evita duplicados y salta la escena anterior', () => {
  const items = [photo('old', 500), photo('recent', 0), photo('older', 100)];
  const scenes = createLivePhotoScenes(items, { random: () => 0, avoidIds: ['old'] });
  assert.equal(scenes.flatMap((scene) => scene.photos).length, 3);
  assert.equal(scenes[0].photos.some((item) => item.id === 'old'), false);
  assert.ok(scenes.flatMap((scene) => scene.photos).some((item) => item.id === 'old'));
});

test('no muestra items sin URL o ID y queda vacío si no hay recursos autorizados', () => {
  assert.deepEqual(createLivePhotoScenes([{ id: 'x', source: 'social', url: '' }]), []);
});

test('solo entrega al generador fotos aprobadas, consentidas y habilitadas para pantalla', () => {
  const base = { moderation_status: 'approved', consent_accepted: true, allow_big_screen: true };
  const selected = filterLiveDisplayableMedia([
    { id: 'ok', ...base },
    { id: 'pending', ...base, moderation_status: 'pending' },
    { id: 'hidden-on-tv', ...base, allow_big_screen: false },
    { id: 'no-consent', ...base, consent_accepted: false },
    { id: 'missing-flags' },
  ]);
  assert.deepEqual(selected.map((item) => item.id), ['ok']);
});
