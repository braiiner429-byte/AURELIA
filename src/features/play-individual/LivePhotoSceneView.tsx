import type { LivePhotoItem, LivePhotoScene } from './livePhotoSchedule.mjs';

export type LivePhotoSceneViewProps = {
  scene: LivePhotoScene;
  borderColor: string;
  mutedTextColor: string;
  onImageError: (photoId: string) => void;
};

function photoOrientation(photo: LivePhotoItem): 'landscape' | 'portrait' | 'unknown' {
  if (!photo.width || !photo.height) return 'unknown';
  return photo.width >= photo.height ? 'landscape' : 'portrait';
}

const SCENE_TITLES: Record<LivePhotoScene['layout'], string> = {
  single: 'Un instante para recordar',
  duo: 'Dos momentos en sintonía',
  triptych: 'Tríptico editorial',
  mosaic: 'Galería de momentos',
};

/** Presentación 16:9 sin acceso a red, datos personales ni permisos de moderación. */
export function LivePhotoSceneView({
  scene,
  borderColor,
  mutedTextColor,
  onImageError,
}: LivePhotoSceneViewProps) {
  const title = SCENE_TITLES[scene.layout] ?? 'Recuerdos de la celebración';

  const containerClass =
    scene.layout === 'single'
      ? 'flex max-w-5xl justify-center'
      : scene.layout === 'duo'
        ? 'grid max-w-6xl grid-cols-1 items-center gap-5 sm:grid-cols-2 sm:gap-7'
        : scene.layout === 'triptych'
          ? 'grid max-w-6xl grid-cols-1 items-center gap-4 sm:grid-cols-3 sm:gap-5'
          : 'grid max-w-6xl grid-cols-2 items-center gap-3.5 sm:grid-cols-12 sm:gap-5';

  return (
    <figure className="flex w-full flex-col items-center gap-5">
      <div
        data-layout={scene.layout}
        data-orientation={scene.orientation}
        className={`w-full ${containerClass}`}
      >
        {scene.photos.map((photo, idx) => {
          const orientation = photoOrientation(photo);
          const isPortrait = orientation === 'portrait';

          const mosaicSpan =
            scene.layout === 'mosaic'
              ? idx === 0
                ? 'sm:col-span-5'
                : idx === 1
                  ? 'sm:col-span-7'
                  : idx === 2
                    ? 'sm:col-span-7'
                    : 'sm:col-span-5'
              : '';

          const staggerClass =
            scene.layout === 'duo'
              ? idx === 0
                ? 'sm:-translate-y-2'
                : 'sm:translate-y-2'
              : scene.layout === 'triptych'
                ? idx === 1
                  ? 'sm:scale-[1.04] sm:z-10'
                  : 'sm:opacity-95'
                : '';

          const maxHeight =
            scene.layout === 'single'
              ? '68vh'
              : scene.layout === 'mosaic'
                ? '31vh'
                : '58vh';

          return (
            <div
              key={photo.id}
              className={`group relative flex min-h-0 items-center justify-center overflow-hidden rounded-[1.75rem] border p-2 shadow-2xl transition-transform duration-700 sm:p-2.5 ${mosaicSpan} ${staggerClass}`}
              style={{
                borderColor,
                backgroundColor: 'rgba(255, 255, 255, 0.03)',
              }}
            >
              <div className="relative flex w-full items-center justify-center overflow-hidden rounded-[1.25rem]">
                <img
                  src={photo.url}
                  alt={
                    photo.source === 'social'
                      ? 'Fotografía de Aurevia Social autorizada para pantalla'
                      : 'Fotografía original de la invitación'
                  }
                  data-orientation={orientation}
                  className="play-ken-burns mx-auto w-auto max-w-full rounded-[1.15rem] object-contain"
                  style={{
                    maxHeight,
                    maxWidth:
                      scene.layout === 'single' && isPortrait
                        ? '52vw'
                        : isPortrait && scene.layout !== 'mosaic'
                          ? '38vw'
                          : '100%',
                  }}
                  onError={() => onImageError(photo.id)}
                />
              </div>
            </div>
          );
        })}
      </div>

      <figcaption
        className="text-[11px] font-medium uppercase tracking-[0.28em]"
        style={{ color: mutedTextColor }}
      >
        {title}
      </figcaption>
    </figure>
  );
}
