import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import JSZip from 'jszip';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Download,
  ExternalLink,
  HardDrive,
  Trash2,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getSupabaseClient } from '@/lib/supabase';
import { updateEvent } from '@/features/events/api/eventsApi';

interface StorageOverviewRow {
  event_id: string;
  title: string;
  slug: string;
  status: string;
  used_bytes: number;
  media_count: number;
  voice_count: number;
  voice_bytes: number;
  approved_count: number;
  pending_count: number;
  rejected_count: number;
  storage_quota_bytes: number;
  album_expires_at: string | null;
}

interface MediaFileRow {
  id: string;
  event_id: string;
  participant_name: string;
  moderation_status: string;
  original_path: string;
  thumb_path: string;
  file_size_bytes: number;
  created_at: string;
  signedThumbUrl?: string;
}

function formatMb(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminStorageManagerPage() {
  const queryClient = useQueryClient();
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [busyMsg, setBusyMsg] = useState<string | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['admin', 'storage-manager', 'overview'],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sb = getSupabaseClient() as any;
      const [{ data: events }, { data: usage }, { data: settings }, { data: orphans }] =
        await Promise.all([
          sb.from('events').select('id, title, slug, status').order('created_at', { ascending: false }),
          sb.from('event_storage_usage').select('*'),
          sb.from('event_media_settings').select('event_id, storage_quota_bytes, album_expires_at'),
          sb.from('media_uploads').select('id, event_id, expected_bytes, status').in('status', ['initiated', 'expired']),
        ]);

      const rows: StorageOverviewRow[] = (events ?? []).map(
        (ev: { id: string; title: string; slug: string; status: string }) => {
          const u = (usage ?? []).find((x: { event_id: string }) => x.event_id === ev.id) ?? {};
          const s = (settings ?? []).find((x: { event_id: string }) => x.event_id === ev.id) ?? {};
          return {
            event_id: ev.id,
            title: ev.title,
            slug: ev.slug,
            status: ev.status,
            used_bytes: u.used_bytes ?? 0,
            media_count: u.media_count ?? 0,
            voice_count: u.voice_count ?? 0,
            voice_bytes: u.voice_bytes ?? 0,
            approved_count: u.approved_count ?? 0,
            pending_count: u.pending_count ?? 0,
            rejected_count: u.rejected_count ?? 0,
            storage_quota_bytes: s.storage_quota_bytes ?? 262144000,
            album_expires_at: s.album_expires_at ?? null,
          };
        },
      );

      return {
        rows,
        orphansCount: (orphans ?? []).length,
        totalBytes: rows.reduce((a, r) => a + r.used_bytes, 0),
        totalFiles: rows.reduce((a, r) => a + r.media_count, 0),
      };
    },
  });

  const filesQuery = useQuery({
    queryKey: ['admin', 'storage-manager', 'files', selectedEventId],
    enabled: Boolean(selectedEventId),
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sb = getSupabaseClient() as any;
      const { data, error } = await sb
        .from('media')
        .select('id, event_id, participant_name, moderation_status, original_path, thumb_path, file_size_bytes, created_at')
        .eq('event_id', selectedEventId)
        .order('created_at', { ascending: false })
        .limit(60);
      if (error) throw error;

      const list = (data ?? []) as MediaFileRow[];
      if (list.length > 0) {
        const { data: signed } = await getSupabaseClient()
          .storage.from('aurevia-memories')
          .createSignedUrls(
            list.map((m) => m.thumb_path || m.original_path),
            1800,
          );
        list.forEach((m, idx) => {
          m.signedThumbUrl = signed?.[idx]?.signedUrl ?? undefined;
        });
      }
      return list;
    },
  });

  const handleBatchZip = async () => {
    const files = filesQuery.data ?? [];
    if (files.length === 0) return;
    setBusyMsg('Generando archivo ZIP con fotografías originales...');
    try {
      const zip = new JSZip();
      const sb = getSupabaseClient();
      const { data: signed } = await sb.storage
        .from('aurevia-memories')
        .createSignedUrls(
          files.map((f) => f.original_path),
          600,
        );
      for (let i = 0; i < files.length; i++) {
        const url = signed?.[i]?.signedUrl;
        if (!url) continue;
        const resp = await fetch(url);
        const blob = await resp.blob();
        zip.file(`foto-${i + 1}-${files[i].id.slice(0, 8)}.jpg`, blob);
      }
      const out = await zip.generateAsync({ type: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(out);
      a.download = `aurevia-storage-${selectedEventId.slice(0, 8)}.zip`;
      a.click();
      setBusyMsg('Descarga por lotes completada.');
    } catch {
      setBusyMsg('Error generando ZIP de archivos.');
    }
  };

  const handleDeleteFile = async (file: MediaFileRow) => {
    const ok = window.confirm(
      `¿Eliminar definitivamente esta fotografía de ${file.participant_name}? Esta acción es irreversible.`,
    );
    if (!ok) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = getSupabaseClient() as any;
    await getSupabaseClient()
      .storage.from('aurevia-memories')
      .remove([file.original_path, file.thumb_path]);
    await sb.from('media').delete().eq('id', file.id);
    setBusyMsg('Fotografía eliminada de Storage y base de datos.');
    void queryClient.invalidateQueries({ queryKey: ['admin', 'storage-manager'] });
  };

  const data = overviewQuery.data;

  return (
    <AdminLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emeraldDeep hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al Dashboard
            </Link>
            <h1 className="mt-1 flex items-center gap-2 font-serif text-3xl font-bold text-emeraldDeep">
              <HardDrive className="h-6 w-6 text-champagne-dark" />
              Storage Manager · Control Real de Archivos
            </h1>
          </div>
        </div>

        {data && (
          <div className="grid gap-4 sm:grid-cols-4">
            <Card className="p-4">
              <p className="text-[11px] uppercase text-graphite-muted">Consumo Total Verificado</p>
              <p className="mt-1 font-serif text-2xl font-bold text-emeraldDeep">
                {formatMb(data.totalBytes)}
              </p>
              <p className="text-[11px] text-graphite-muted">Plan Supabase Free: 1,024 MB</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] uppercase text-graphite-muted">Fotografías Totales</p>
              <p className="mt-1 font-serif text-2xl font-bold text-emeraldDeep">{data.totalFiles}</p>
              <p className="text-[11px] text-graphite-muted">Bucket privado: aurevia-memories</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] uppercase text-graphite-muted">Eventos Monitoreados</p>
              <p className="mt-1 font-serif text-2xl font-bold text-emeraldDeep">{data.rows.length}</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] uppercase text-graphite-muted">Cargas Huérfanas / Expiradas</p>
              <p className="mt-1 font-serif text-2xl font-bold text-amber-700">{data.orphansCount}</p>
              <p className="text-[11px] text-graphite-muted">Registros media_uploads</p>
            </Card>
          </div>
        )}

        {busyMsg && (
          <div className="rounded-xl border border-[#B99A65]/55 bg-[#EDE2D2]/70 px-4 py-2.5 text-xs font-semibold text-[#342D27]">
            {busyMsg}
          </div>
        )}

        {/* Tabla real por evento */}
        <Card className="p-5">
          <h2 className="font-serif text-xl font-bold text-emeraldDeep">Consumo y Estado por Evento</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sand text-graphite-muted">
                <tr>
                  <th className="py-2 pr-3">Evento</th>
                  <th className="py-2 pr-3">Uso / Cuota</th>
                  <th className="py-2 pr-3">Aprobadas / Pend. / Rech.</th>
                  <th className="py-2 pr-3">Vencimiento</th>
                  <th className="py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {(data?.rows ?? []).map((row) => {
                  const pct = row.storage_quota_bytes
                    ? Math.round((row.used_bytes / row.storage_quota_bytes) * 100)
                    : 0;
                  return (
                    <tr key={row.event_id}>
                      <td className="py-3 pr-3">
                        <p className="font-bold text-emeraldDeep">{row.title}</p>
                        <p className="font-mono text-[11px] text-graphite-muted">{row.status}</p>
                      </td>
                      <td className="py-3 pr-3 font-mono">
                        {formatMb(row.used_bytes)} / {formatMb(row.storage_quota_bytes)} ({pct}%)
                        {pct >= 80 && (
                          <span className="ml-1 inline-flex items-center text-amber-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge tone="emerald">{row.approved_count} apr</Badge>{' '}
                        <Badge tone="amber">{row.pending_count} pend</Badge>{' '}
                        <Badge tone="rose">{row.rejected_count} rech</Badge>{' '}
                        {row.voice_count > 0 && (
                          <Badge tone="champagne">{row.voice_count} audios ({formatMb(row.voice_bytes)})</Badge>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-graphite-muted">
                        {row.album_expires_at
                          ? new Date(row.album_expires_at).toLocaleDateString()
                          : 'Sin fecha límite'}
                      </td>
                      <td className="py-3 text-right space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedEventId(row.event_id)}
                        >
                          Inspeccionar Archivos
                        </Button>
                        {row.status !== 'archived' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              await updateEvent(row.event_id, { status: 'archived' });
                              setBusyMsg(`Evento "${row.title}" archivado.`);
                              void queryClient.invalidateQueries({ queryKey: ['admin', 'storage-manager'] });
                            }}
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Inspector de archivos del evento seleccionado */}
        {selectedEventId && (
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold text-emeraldDeep">
                Archivos en Storage ({filesQuery.data?.length ?? 0})
              </h2>
              <div className="flex gap-2">
                <Button variant="champagne" size="sm" onClick={() => void handleBatchZip()}>
                  <Download className="h-3.5 w-3.5" />
                  Exportar Lote ZIP
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-4">
              {(filesQuery.data ?? []).map((f) => (
                <div key={f.id} className="rounded-xl border border-sand bg-ivory-soft p-2.5 text-xs">
                  {f.signedThumbUrl ? (
                    <img
                      src={f.signedThumbUrl}
                      alt={f.participant_name}
                      className="aspect-[4/3] w-full rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-sand/40 text-[11px]">
                      Sin vista previa
                    </div>
                  )}
                  <p className="mt-2 truncate font-bold text-emeraldDeep">{f.participant_name}</p>
                  <p className="text-[11px] text-graphite-muted">
                    {f.moderation_status} · {(f.file_size_bytes / 1024).toFixed(1)} KB
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    {f.signedThumbUrl && (
                      <a
                        href={f.signedThumbUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emeraldDeep hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" /> Ver
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteFile(f)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" /> Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
