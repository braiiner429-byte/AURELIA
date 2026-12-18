/**
 * StoriesRow — Fila horizontal de historias generadas automáticamente desde fotografías autorizadas.
 * - Primer círculo: "Tu historia" (+) para abrir Photo Live.
 * - Un círculo único por invitado agrupando todas sus fotografías autorizadas.
 * - Anillo dorado luminoso si tiene fotografías sin visualizar; borde neutro si todas fueron vistas.
 * - Indicador real de nuevas publicaciones sin vistas.
 */
import { useMemo } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import type { SocialPhotoItem } from '../types';

export interface GuestStoryGroup {
  participantKey: string;
  participantName: string;
  photos: SocialPhotoItem[];
  latestPhoto: SocialPhotoItem;
  hasUnseen: boolean;
  unseenCount: number;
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
    const unseenCount = sorted.filter((p) => !seenIds.has(p.id)).length;
    groups.push({
      participantKey,
      participantName: latestPhoto.participantName || 'Invitado',
      photos: sorted,
      latestPhoto,
      hasUnseen: unseenCount > 0,
      unseenCount,
    });
  }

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
  const totalUnseen = useMemo(
    () => groups.reduce((acc, g) => acc + g.unseenCount, 0),
    [groups],
  );

  return (
    <section aria-label="Historias de los invitados" className="space-y-3">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <p
            className="text-[10px] font-bold uppercase tracking-[0.24em]"
            style={{ color: themeTokens.accent }}
          >
            Historias en vivo
          </p>
          {totalUnseen > 0 && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
              style={{
                backgroundColor: `${themeTokens.accent}24`,
                color: themeTokens.accent,
              }}
            >
              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
              {totalUnseen} {totalUnseen === 1 ? 'nueva' : 'nuevas'}
            </span>
          )}
        </div>

        {groups.length > 0 && (
          <span className="text-[11px]" style={{ color: themeTokens.mutedText }}>
            {groups.length} {groups.length === 1 ? 'invitado' : 'invitados'}
          </span>
        )}
      </div>

      <div className="play-no-scrollbar flex items-start gap-3.5 overflow-x-auto pb-1.5">
        {/* Primer círculo: Tu historia */}
        {canCapture && (
          <button
            type="button"
            onClick={onOpenCamera}
            className="group flex w-[76px] shrink-0 flex-col items-center gap-1.5 text-center transition active:scale-95"
          >
            <div
              className="relative flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-dashed p-1 transition group-hover:scale-[1.03]"
              style={{
                borderColor: themeTokens.accent,
                backgroundColor: themeTokens.surface,
              }}
            >
              <div
                className="flex h-full w-full items-center justify-center rounded-full"
                style={{
                  backgroundColor: `${themeTokens.accent}20`,
                  color: themeTokens.accent,
                }}
              >
                <Plus className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>
            <span className="w-full truncate text-[11px] font-semibold">Tu historia</span>
          </button>
        )}

        {/* Estado vacío elegante cuando aún no existen fotografías */}
        {groups.length === 0 ? (
          <div
            className="flex min-h-[72px] flex-1 items-center rounded-2xl border px-4 py-3 text-xs leading-relaxed"
            style={{
              backgroundColor: themeTokens.surface,
              borderColor: themeTokens.hairline,
              color: themeTokens.mutedText,
            }}
          >
            Sé la primera persona en compartir un instante desde tu celular.
          </div>
        ) : (
          groups.map((group, idx) => (
            <button
              key={group.participantKey}
              type="button"
              onClick={() => onOpenStory(groups, idx)}
              className="group flex w-[76px] shrink-0 flex-col items-center gap-1.5 text-center transition active:scale-95"
            >
              <div
                className="relative h-[72px] w-[72px] rounded-full p-[2.5px] transition-transform duration-300 group-hover:scale-[1.04]"
                style={{
                  background: group.hasUnseen
                    ? `linear-gradient(135deg, ${themeTokens.accent}, #E8CF9B, ${themeTokens.primary})`
                    : themeTokens.hairline,
                  boxShadow: group.hasUnseen
                    ? `0 8px 20px ${themeTokens.accent}2E`
                    : 'none',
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
                    className="absolute -bottom-0.5 right-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold shadow"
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
