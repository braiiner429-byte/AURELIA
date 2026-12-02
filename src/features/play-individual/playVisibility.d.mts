export type PlayVisibilitySurface = 'published' | 'draft' | 'demo';

export function shouldShowPlay(input: {
  surface: PlayVisibilitySurface;
  enabled: unknown;
}): boolean;
