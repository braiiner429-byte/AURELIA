export type LivePhotoLayout = 'single' | 'duo' | 'triptych' | 'mosaic';
export type LivePhotoOrientation = 'landscape' | 'portrait' | 'mixed' | 'unknown';

export type LivePhotoItem = {
  id: string;
  url: string;
  createdAt?: string;
  featured?: boolean;
  width?: number | null;
  height?: number | null;
  source: 'social' | 'invitation';
};

export type LivePhotoScene = {
  id: string;
  layout: LivePhotoLayout;
  orientation: LivePhotoOrientation;
  photos: LivePhotoItem[];
};

export function createLivePhotoScenes(
  items: LivePhotoItem[],
  options?: { random?: () => number; now?: number; avoidIds?: string[] },
): LivePhotoScene[];
