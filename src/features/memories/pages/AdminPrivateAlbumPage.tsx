import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Download, FileText, Heart } from 'lucide-react';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { getEventById } from '@/features/events/api/eventsApi';
import {
  getAdminMemoriesDashboard,
  getSignedOriginalUrl,
  listAdminMessages,
  toggleAlbumFavorite,
} from '@/features/memories/api/memoriesApi';
import { formatBytes } from '@/features/memories/utils/mediaProcessor';

const MAX_ZIP_BATCH = 20;

export function AdminPrivateAlbumPage() {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const queryClient = useQueryClient();

  const eventQuery = useQuery({
    queryKey: ['events', 'detail', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const dashQuery = useQuery({
    queryKey: ['admin-memories', eventId],
    queryFn: () => getAdminMemoriesDashboard(eventId),
    enabled: Boolean(eventId),
  });

  const messagesQuery = useQuery({
    queryKey: ['admin-messages', eventId],
    queryFn: () => listAdminMessages(eventId),
    enabled: Boolean(eventId),
  });

  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [zipStatus, setZipStatus] = useState<string | null>(null);
  const [zipBusy, setZipBusy] = useState(false);

  const favMutation = useMutation({
    mutationFn: (vars: { mediaId: string; currentlyFavorite: boolean }) =>
      toggleAlbumFavorite(eventId, vars.mediaId, vars.currentlyFavorite),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-memories', eventId] });
    },
  });

  const approvedPhotos = useMemo(
    () => (dashQuery.data?.media ?? []).filter((m) => m.moderation_status === 'approved'),
    [dashQuery.data?.media],
  );

  const visiblePhotos = useMemo(
    () => (onlyFavorites ? approvedPhotos.filter((m) => m.isFavorite) : approvedPhotos),
    [approvedPhotos, onlyFavorites],
  );

  const approvedMessages = useMemo(
    () => (messagesQuery.data ?? []).filter((m) => m.moderation_status === 'approved'),
    [messagesQuery.data],
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_ZIP_BATCH) {
        setZipStatus(`Por rendimiento de memoria, selecciona máximo ${MAX_ZIP_BATCH} fotos por lote ZIP.`);
        return prev;
      }
      setZipStatus(null);
      return [...prev, id];
    });
  };

  const downloadZipBatch = async () => {
    const targets = approvedPhotos.filter((m) => selectedIds.includes(m.id)).slice(0, MAX_ZIP_BATCH);
    if (targets.length === 0) return;

    setZipBusy(true);
    setZipStatus(`Empaquetando ${targets.length} fotografías en ZIP...`);
    try {
      const zip = new JSZip();
      for (let i = 0; i < targets.length; i++) {
        const photo = targets[i];
        if (!photo) continue;
        const url = await getSignedOriginalUrl(photo.original_path);
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const blob = await resp.blob();
        const ext = photo.mime_type === 'image/png' ? 'png' : photo.mime_type === 'image/webp' ? 'webp' : 'jpg';
        zip.file(`${String(i + 1).padStart(2, '0')}_${photo.participant_name.replace(/[^a-zA-Z0-9_-]/g, '_')}.${ext}`, blob);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const dlUrl = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `Album_${eventQuery.data?.slug ?? eventId}_lote.zip`;
      a.click();
      URL.revokeObjectURL(dlUrl);
      setZipStatus(`Lote ZIP con ${targets.length} fotografía(s) descargado.`);
    } catch (err) {
      setZipStatus(err instanceof Error ? err.message : 'Error al generar el ZIP.');
    } finally {
      setZipBusy(false);
    }
  };

  const exportGuestbookPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
    doc.setFont('times', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(20, 38, 31);
    doc.text(eventQuery.data?.title ?? 'Álbum de Recuerdos', 20, 24);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(120, 95, 45);
    doc.text(`Dedicatorias aprobadas: ${approvedMessages.length} · Fotos aprobadas: ${approvedPhotos.length}`, 20, 31);

    let y = 42;
    for (const msg of approvedMessages) {
      if (y > 240) {
        doc.addPage();
        y = 22;
      }
      doc.setFont('times', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(20, 38, 31);
      doc.text(msg.author_name, 20, y);
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(40, 44, 42);
      const lines = doc.splitTextToSize(msg.message_text, 170) as string[];
      doc.text(lines, 20, y);
      y += lines.length * 4.8 + 2;

      if (msg.signature_data_url.startsWith('data:image/png;base64,')) {
        try {
          doc.addImage(msg.signature_data_url, 'PNG', 20, y, 42, 13);
          y += 16;
        } catch {
          // Ignorar
        }
      }
      doc.setDrawColor(220, 205, 175);
      doc.line(20, y, 190, y);
      y += 7;
    }

    doc.save(`Recuerdos_Dedicatorias_${eventQuery.data?.slug ?? eventId}.pdf`);
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-emeraldDeep">
            {eventQuery.data ? `Álbum Privado · ${eventQuery.data.title}` : 'Álbum Privado'}
          </h1>
          <p className="text-xs text-graphite-muted">
            Selección de favoritas, estadísticas finales y descargas controladas
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/admin/events/${eventId}`}
            className="rounded-full border border-graphite/15 bg-white px-4 py-2 text-xs font-semibold text-graphite"
          >
            ← Director
          </Link>
          <button
            type="button"
            disabled={approvedMessages.length === 0}
            onClick={exportGuestbookPdf}
            className="inline-flex items-center gap-1.5 rounded-full border border-emeraldDeep/25 bg-white px-4 py-2 text-xs font-semibold text-emeraldDeep disabled:opacity-40"
          >
            <FileText className="h-3.5 w-3.5" />
            Dedicatorias PDF
          </button>
          <button
            type="button"
            disabled={zipBusy || selectedIds.length === 0}
            onClick={() => void downloadZipBatch()}
            className="inline-flex items-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
          >
            <Archive className="h-3.5 w-3.5" />
            {zipBusy ? 'Generando ZIP...' : `Descargar ZIP (${selectedIds.length}/${MAX_ZIP_BATCH})`}
          </button>
        </div>
      </div>
      <div className="space-y-6">
        {/* Resumen estadístico final */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-graphite/55">Fotos aprobadas</p>
            <p className="mt-1 font-serif text-2xl text-emeraldDeep">{approvedPhotos.length}</p>
          </div>
          <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-graphite/55">Favoritas</p>
            <p className="mt-1 font-serif text-2xl text-champagne-dark">
              {approvedPhotos.filter((m) => m.isFavorite).length}
            </p>
          </div>
          <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-graphite/55">Dedicatorias</p>
            <p className="mt-1 font-serif text-2xl text-emerald-700">{approvedMessages.length}</p>
          </div>
          <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-graphite/55">Almacenamiento</p>
            <p className="mt-1 font-serif text-2xl text-graphite">
              {formatBytes(dashQuery.data?.usage.used_bytes ?? 0)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-graphite/10 bg-white px-4 py-3 text-xs">
          <div className="flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-graphite">
              <input
                type="checkbox"
                checked={onlyFavorites}
                onChange={(e) => setOnlyFavorites(e.target.checked)}
                className="accent-emeraldDeep"
              />
              Mostrar solo favoritas
            </label>
            <button
              type="button"
              onClick={() =>
                setSelectedIds(
                  selectedIds.length > 0
                    ? []
                    : visiblePhotos.slice(0, MAX_ZIP_BATCH).map((m) => m.id),
                )
              }
              className="rounded-full border border-graphite/15 px-3 py-1 font-medium"
            >
              {selectedIds.length > 0
                ? 'Limpiar selección'
                : `Seleccionar lote (máx. ${MAX_ZIP_BATCH})`}
            </button>
          </div>
          <span className="text-graphite/60">
            Descarga por lotes limitada a {MAX_ZIP_BATCH} fotos por ZIP para estabilidad del navegador.
          </span>
        </div>

        {zipStatus && (
          <div className="rounded-2xl border border-champagne/40 bg-ivory-soft px-4 py-2.5 text-xs font-medium text-emeraldDeep">
            {zipStatus}
          </div>
        )}

        {visiblePhotos.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-graphite/20 bg-white p-10 text-center text-xs text-graphite/60">
            No hay fotografías aprobadas para mostrar en este filtro.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {visiblePhotos.map((photo) => {
              const checked = selectedIds.includes(photo.id);
              return (
                <div
                  key={photo.id}
                  className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${
                    checked ? 'border-emeraldDeep ring-2 ring-emeraldDeep/20' : 'border-graphite/10'
                  }`}
                >
                  <div className="relative aspect-square bg-ivory-muted">
                    {photo.thumbUrl && (
                      <img
                        src={photo.thumbUrl}
                        alt={photo.participant_name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(photo.id)}
                      className="absolute left-2.5 top-2.5 h-4 w-4 accent-emeraldDeep"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        favMutation.mutate({
                          mediaId: photo.id,
                          currentlyFavorite: Boolean(photo.isFavorite),
                        })
                      }
                      className={`absolute right-2.5 top-2.5 rounded-full p-1.5 shadow ${
                        photo.isFavorite ? 'bg-champagne text-white' : 'bg-white/90 text-graphite/65'
                      }`}
                      title="Marcar favorita"
                    >
                      <Heart className="h-3.5 w-3.5" fill={photo.isFavorite ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 p-3 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-graphite">{photo.participant_name}</p>
                      <p className="truncate text-[11px] text-graphite/55">
                        {formatBytes(photo.file_size_bytes)}
                      </p>
                    </div>
                    {photo.originalUrl && (
                      <a
                        href={photo.originalUrl}
                        download={`aurevia-${photo.id.slice(0, 8)}.jpg`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-ivory-soft px-2.5 py-1 text-[11px] font-semibold text-emeraldDeep hover:bg-champagne-light/40"
                      >
                        <Download className="h-3 w-3" />
                        Original
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
