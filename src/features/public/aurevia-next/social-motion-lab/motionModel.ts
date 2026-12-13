export const stackDepth = 3;

export function stackFrame(index: number, scrollPosition: number) {
  const distance = index - scrollPosition;
  const arrival = Math.max(0, distance);
  const covered = Math.min(stackDepth, Math.max(0, -distance));

  return {
    travel: arrival > 1 ? 112 + (arrival - 1) * 12 : 112 * arrival,
    lift: 28 * covered,
    scale: 1 - covered * 0.055,
    rotation: 12 * Math.min(1, arrival) - 2.5 * covered,
    brightness: 1 - covered * 0.205,
    opacity: Math.max(0, Math.min(1, 3.05 + distance)),
  };
}

