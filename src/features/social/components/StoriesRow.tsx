/**
 * StoriesRow — Fila horizontal de historias generadas automáticamente desde fotografías autorizadas.
 * - Primer círculo: "Tu historia" (+) para abrir Photo Live.
 * - Un círculo único por invitado agrupando todas sus fotografías autorizadas.
 * - Borde dorado si tiene fotografías sin visualizar; borde neutro si todas fueron vistas.
 * - Sin categorías estáticas ni participantes ficticios.
 */
import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import type { SocialPhotoItem } from '../types';

export interface GuestStoryGroup {
  participantKey: string;
  participantName: string;
  photos: SocialPhotoItem[]; // ordenadas de más antigua a más reciente para reproducción
  latestPhoto: SocialPhotoItem;
  hasUnseen: boolean;
}

interface StoriesRowProps {
  photos: SocialPhotoItem[];
  seenIds: Set<string>;
  canCapture: boolean;
  onOpenCamera: () => void;
  onOpenStory: (groups: GuestStoryGroup[], groupIndex: number) => void;
  themeTokens: {
    surface: string;
    text: string;
    primary: string;
    accent: string;
    mutedText: string;
    hairline: string;
    fontHeading: string;
  };
}

export function groupPhotosIntoStories(
  photos: SocialPhotoItem[],
  seenIds: Set<string>,
): GuestStoryGroup[] {
  const map = new Map<string, SocialPhotoItem[]>();

  for (const photo of photos) {
    if (photo.moderationStatus !== 'approved') continue;
    const key =
      photo.authorKey?.trim() ||
      `name_${photo.participantName.trim().toLowerCase() || 'invitado'}`;
    const bucket = map.get(key);
    if (bucket) bucket.push(photo);
    else map.set(key, [photo]);
  }

  const groups: GuestStoryGroup[] = [];
  for (const [participantKey, list] of map.entries()) {
    const sorted = [...list].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    const latestPhoto = sorted[sorted.length - 1];
    const hasUnseen = sorted.some((p) => !seenIds.has(p.id));
    groups.push({
      participantKey,
      participantName: latestPhoto.participantName || 'Invitado',
      photos: sorted,
      latestPhoto,
      hasUnseen,
    });
  }

  // Orden obligatorio: primero invitados con fotos nuevas sin visualizar, luego ya vistas; dentro de cada grupo, más reciente primero.
  groups.sort((a, b) => {
    if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
    return (
      new Date(b.latestPhoto.createdAt).getTime() -
      new Date(a.latestPhoto.createdAt).getTime()
    );
  });

  return groups;
}

export function StoriesRow({
  photos,
  seenIds,
  canCapture,
  onOpenCamera,
  onOpenStory,
  themeTokens,
}: StoriesRowProps) {
  const groups = useMemo(() => groupPhotosIntoStories(photos, seenIds), [photos, seenIds]);

  return (
    <section aria-label="Historias de los invitados" className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <p
          className="text-[10px] font-bold uppercase tracking-[0.24em]"
          style={{ color: themeTokens.accent }}
        >
          Historias de la celebración
        </p>
        {groups.length > 0 && (
          <span className="text-[11px]" style={{ color: themeTokens.mutedText }}>
            {groups.length} {groups.length === 1 ? 'participante' : 'participantes'}
          </span>
        )}
      </div>

      <div className="play-no-scrollbar flex items-start gap-3.5 overflow-x-auto pb-1">
        {/* Primer círculo: Tu historia */}
        {canCapture && (
          <button
            type="button"
            onClick={onOpenCamera}
            className="flex w-[72px] shrink-0 flex-col items-center gap-1.5 text-center transition active:scale-95"
          >
            <div
              className="relative flex h-[68px] w-[68px] items-center justify-center rounded-full border-2 border-dashed p-1"
              style={{
                borderColor: themeTokens.accent,
                backgroundColor: themeTokens.surface,
              }}
            >
              <div
                className="flex h-full w-full items-center justify-center rounded-full"
                style={{
                  backgroundColor: `${themeTokens.accent}1E`,
                  color: themeTokens.accent,
                }}
              >
                <Plus className="h-6 w-6" />
              </div>
            </div>
            <span className="w-full truncate text-[11px] font-semibold">Tu historia</span>
          </button>
        )}

        {/* Estado vacío elegante cuando aún no existen fotografías */}
        {groups.length === 0 ? (
          <div
            className="flex min-h-[68px] flex-1 items-center rounded-2xl border px-4 py-3 text-xs leading-relaxed"
            style={{
              backgroundColor: themeTokens.surface,
              borderColor: themeTokens.hairline,
              color: themeTokens.mutedText,
            }}
          >
            Sé la primera persona en compartir un recuerdo.
          </div>
        ) : (
          groups.map((group, idx) => (
            <button
              key={group.participantKey}
              type="button"
              onClick={() => onOpenStory(groups, idx)}
              className="flex w-[72px] shrink-0 flex-col items-center gap-1.5 text-center transition active:scale-95"
            >
              <div
                className="relative h-[68px] w-[68px] rounded-full p-[2.5px] transition-all"
                style={{
                  background: group.hasUnseen
                    ? `linear-gradient(135deg, ${themeTokens.accent}, #F2D58F)`
                    : themeTokens.hairline,
                }}
              >
                <div
                  className="h-full w-full overflow-hidden rounded-full p-[2px]"
                  style={{ backgroundColor: themeTokens.surface }}
                >
                  {group.latestPhoto.thumbUrl ? (
                    <img
                      src={group.latestPhoto.thumbUrl}
                      alt={group.participantName}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = '/images/editorial/hero-celebration.jpg';
                      }}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center rounded-full text-sm font-semibold"
                      style={{
                        backgroundColor: themeTokens.primary,
                        color: '#FAF8F3',
                      }}
                    >
                      {group.participantName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>

                {group.photos.length > 1 && (
                  <span
                    className="absolute -bottom-0.5 right-0 rounded-full px-1.5 py-0.2 text-[9px] font-bold shadow"
                    style={{
                      backgroundColor: themeTokens.primary,
                      color: '#FAF8F3',
                    }}
                  >
                    {group.photos.length}
                  </span>
                )}
              </div>

              <span className="w-full truncate text-[11px] font-medium">
                {group.participantName}
              </span>
            </button>
          ))
        )}
      </div>
    </section>
  );
}
