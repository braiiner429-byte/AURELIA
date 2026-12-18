const DAY_MS = 86_400_000;
const LAYOUTS = [1, 2, 3, 4];

function weightFor(photo, now) {
  const created = Date.parse(photo.createdAt ?? '');
  const ageDays = Number.isFinite(created) ? Math.max(0, (now - created) / DAY_MS) : 3650;
  // Cada foto conserva un peso base; la recencia solo aumenta la probabilidad.
  return 1 + 2 * Math.exp(-ageDays / 30) + (photo.featured ? 0.25 : 0);
}

function weightedOrder(items, random, now) {
  const remaining = [...items];
  const ordered = [];
  while (remaining.length) {
    const total = remaining.reduce((sum, item) => sum + weightFor(item, now), 0);
    let target = Math.min(0.999999999, Math.max(0, random())) * total;
    let selected = remaining.length - 1;
    for (let index = 0; index < remaining.length; index += 1) {
      target -= weightFor(remaining[index], now);
      if (target < 0) {
        selected = index;
        break;
      }
    }
    ordered.push(remaining.splice(selected, 1)[0]);
  }
  return ordered;
}

export function createLivePhotoScenes(items, options = {}) {
  const { random = Math.random, now = Date.now(), avoidIds = [] } = options;
  const unique = [...new Map(items
    .filter((item) => item?.id && item?.url)
    .map((item) => [item.id, item])).values()];
  if (!unique.length) return [];

  const ordered = weightedOrder(unique, random, now);
  const scenes = [];
  let cursor = 0;
  let layoutIndex = 0;
  while (cursor < ordered.length) {
    const requested = LAYOUTS[layoutIndex % LAYOUTS.length];
    const count = Math.min(requested, ordered.length - cursor);
    const photos = ordered.slice(cursor, cursor + count);
    const layout = ['single', 'duo', 'triptych', 'mosaic'][count - 1];
    const orientations = photos
      .filter((photo) => photo.width && photo.height)
      .map((photo) => photo.width >= photo.height ? 'landscape' : 'portrait');
    const orientation = orientations.length === 0 ? 'unknown'
      : orientations.every((value) => value === orientations[0]) ? orientations[0] : 'mixed';
    scenes.push({
      id: `live-${layout}-${photos.map((photo) => photo.id).join('-')}`,
      layout,
      orientation,
      photos,
    });
    cursor += count;
    layoutIndex += 1;
  }

  const previous = new Set(avoidIds);
  if (previous.size && scenes.length > 1 && scenes[0].photos.some((photo) => previous.has(photo.id))) {
    const replacement = scenes.findIndex((scene) => scene.photos.every((photo) => !previous.has(photo.id)));
    if (replacement > 0) [scenes[0], scenes[replacement]] = [scenes[replacement], scenes[0]];
  }
  return scenes;
}
