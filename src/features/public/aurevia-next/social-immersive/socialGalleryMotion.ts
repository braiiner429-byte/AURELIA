export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export function readSocialTrack(top: number, trackHeight: number, stickyHeight: number, stickyInset: number, count: number) {
  const distance = Math.max(0, trackHeight - stickyHeight);
  const progress = distance === 0 ? 0 : clamp((stickyInset - top) / distance);
  const position = progress * Math.max(0, count - 1);
  return { distance, progress, position, active: Math.round(position) };
}

export function socialPhotoFrame(index: number, position: number) {
  const relative = index - position;
  const distance = Math.abs(relative);
  const travel = clamp(distance);
  const incoming = relative >= 0;
  const beyond = Math.max(0, distance - 1);
  const crossing = Math.sin(Math.PI * travel);
  const recede = clamp((travel - .42) / .58);
  return {
    x: incoming ? .50 * travel + beyond * 1.35 : -.48 * Math.sin(travel * Math.PI / 2) - beyond * .95,
    y: incoming ? -.045 * travel : -.13 * recede,
    scale: incoming ? 1 - .50 * travel ** 1.55 : 1 + .15 * crossing - .63 * recede,
    yaw: incoming ? -.79 * travel : 1.06 * crossing + .59 * travel,
    bend: .48 + (incoming ? .30 : .63) * crossing,
    shade: incoming ? 1 - .32 * travel : 1 - .53 * recede,
    distortion: crossing * (incoming ? .17 : .43),
    depth: incoming ? travel * .82 : recede * .95 - crossing * .19,
    visible: distance < 1.20,
  };
}

export const socialRestCenter = .475;

