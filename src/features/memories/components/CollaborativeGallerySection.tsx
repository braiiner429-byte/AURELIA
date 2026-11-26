import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Sparkles, X } from 'lucide-react';
import { getSupabaseClient } from '@/lib/supabase';
import {
  getSignedOriginalUrl,
  listApprovedGalleryMedia,
} from '@/features/memories/api/memoriesApi';
import type { GalleryMediaItem } from '@/types/memories.types';

interface CollaborativeGallerySectionProps {
  eventId: string;
  slug: string;
  allowTableFilter: boolean;
  allowGuestDownloads: boolean;
  tables: Array<{ id: string; table_number: number; table_name: string }>;
}

const PAGE_SIZE = 24;

export function CollaborativeGallerySection({
  eventId,
  slug,
  allowTableFilter,
  allowGuestDownloads,
  tables,
}: CollaborativeGallerySectionProps) {
  const queryClient = useQueryClient();
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [page, setPage] = useState(0);

  const [lightboxItem, setLightboxItem] = useState<GalleryMediaItem | null>(null);
  const [lightboxOriginalUrl, setLightboxOriginalUrl] = useState<string | null>(null);
  const [loadingOriginal, setLoadingOriginal] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['memories-gallery', slug, selectedTableId, featuredOnly, page],
    queryFn: () =>
      listApprovedGalleryMedia({
        slug,
        tableId: selectedTableId || null,
        featuredOnly,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      }),
  });

  // Actualización automática vía Supabase Realtime cuando se aprueban nuevas fotografías
  useEffect(() => {
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel(`memories-gallery-${eventId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'media', filter: `event_id=eq.${eventId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['memories-gallery', slug] });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [eventId, slug, queryClient]);

  const openLightbox = async (item: GalleryMediaItem) => {
    setLightboxItem(item);
    setLightboxOriginalUrl(item.thumbUrl);
    setLoadingOriginal(true);
    try {
      const signed = await getSignedOriginalUrl(item.original_path);
      setLightboxOriginalUrl(signed);
    } catch {
      // Mantener miniatura si falla la firma del original
    } finally {
      setLoadingOriginal(false);
    }
  };

  const handleDownload = async (item: GalleryMediaItem) => {
    try {
      const url = await getSignedOriginalUrl(item.original_path);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aurevia-${slug}-${item.id.slice(0, 8)}.jpg`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    } catch {
      // Fallback silencioso
    }
  };

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-graphite/10 bg-white p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {allowTableFilter && tables.length > 0 && (
            <select
              value={selectedTableId}
              onChange={(e) => {
                setSelectedTableId(e.target.value);
                setPage(0);
              }}
              className="rounded-xl border border-graphite/15 bg-ivory-soft px-3 py-1.5 text-xs text-graphite focus:border-champagne focus:outline-none"
            >
              <option value="">Todas las mesas</option>
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  Mesa #{t.table_number} · {t.table_name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => {
              setFeaturedOnly((v) => !v);
              setPage(0);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              featuredOnly
                ? 'bg-champagne text-white'
                : 'border border-graphite/15 bg-white text-graphite/75 hover:bg-ivory-soft'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Destacadas
          </button>
        </div>

        <span className="text-xs text-graphite/60">{total} recuerdos aprobados</span>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="aspect-square animate-pulse rounded-2xl bg-ivory-muted" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          No fue posible cargar la galería: {error instanceof Error ? error.message : 'Error desconocido'}
        </div>
      ) : data?.expired ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-900">
          La vigencia pública de este álbum ha finalizado.
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-champagne/40 bg-white p-10 text-center">
          <p className="font-serif text-lg text-emeraldDeep">Aún no hay fotografías publicadas</p>
          <p className="mt-1 text-xs text-graphite/60">
            ¡Sé de los primeros en capturar un momento especial y compartirlo con los anfitriones!
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void openLightbox(item)}
                className="group relative aspect-square overflow-hidden rounded-2xl border border-graphite/10 bg-ivory-muted text-left shadow-sm"
              >
                {item.thumbUrl ? (
                  <img
                    src={item.thumbUrl}
                    alt={item.caption || `Recuerdo de ${item.participant_name}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-graphite/40">
                    Cargando...
                  </div>
                )}

                {item.is_featured && (
                  <span className="absolute left-2 top-2 rounded-full bg-champagne px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                    ★ Destacada
                  </span>
                )}

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-2.5 text-white">
                  <p className="truncate text-xs font-medium">{item.participant_name}</p>
                  {item.table_number && (
                    <p className="truncate text-[10px] text-white/80">Mesa #{item.table_number}</p>
                  )}
                </div>
              </button>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="rounded-full border border-graphite/15 bg-white px-4 py-1.5 text-xs font-medium text-graphite disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="text-xs text-graphite/65">
                Página {page + 1} de {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-full border border-graphite/15 bg-white px-4 py-1.5 text-xs font-medium text-graphite disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}

      {/* Lightbox Ampliado */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-graphite text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex max-h-[72vh] items-center justify-center bg-black">
              {lightboxOriginalUrl && (
                <img
                  src={lightboxOriginalUrl}
                  alt={lightboxItem.caption || lightboxItem.participant_name}
                  className="max-h-[72vh] w-auto object-contain"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-medium">{lightboxItem.participant_name}</p>
                {lightboxItem.caption && (
                  <p className="mt-0.5 text-xs text-white/75">{lightboxItem.caption}</p>
                )}
                <p className="mt-1 text-[11px] text-white/50">
                  {loadingOriginal ? 'Cargando alta resolución...' : new Date(lightboxItem.created_at).toLocaleString()}
                </p>
              </div>

              {allowGuestDownloads && !lightboxItem.is_minor_protected && (
                <button
                  type="button"
                  onClick={() => void handleDownload(lightboxItem)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-champagne px-4 py-2 text-xs font-semibold text-white hover:bg-champagne-dark"
                >
                  <Download className="h-3.5 w-3.5" />
                  Descargar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
