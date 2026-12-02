import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Download, FileText, Mic, Sparkles, Trash2, X } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { getEventById } from '@/features/events/api/eventsApi';
import { listAdminMessages, moderateGuestMessage } from '@/features/memories/api/memoriesApi';
import { VoiceModerationPanel } from '@/features/voice-memories/components/VoiceModerationPanel';
import type { GuestMessageRecord, ModerationStatus } from '@/types/memories.types';

export function AdminMessagesModerationPage() {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const queryClient = useQueryClient();

  const eventQuery = useQuery({
    queryKey: ['events', 'detail', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const messagesQuery = useQuery({
    queryKey: ['admin-messages', eventId],
    queryFn: () => listAdminMessages(eventId),
    enabled: Boolean(eventId),
  });

  const [sectionMode, setSectionMode] = useState<'written' | 'voice'>('written');
  const [tab, setTab] = useState<'all' | ModerationStatus>('pending');

  const modMutation = useMutation({
    mutationFn: (vars: {
      id: string;
      action: 'approve' | 'reject' | 'feature' | 'unfeature' | 'delete';
    }) => moderateGuestMessage(eventId, vars.id, vars.action),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-messages', eventId] });
    },
  });

  const allMessages = messagesQuery.data ?? [];
  const filtered = useMemo(
    () => (tab === 'all' ? allMessages : allMessages.filter((m) => m.moderation_status === tab)),
    [allMessages, tab],
  );

  const approvedMessages = useMemo(
    () => allMessages.filter((m) => m.moderation_status === 'approved'),
    [allMessages],
  );

  const exportCsv = () => {
    const headers = ['Fecha', 'Autor', 'Mensaje', 'Destacada', 'Tiene Firma'];
    const rows = approvedMessages.map((m) => [
      new Date(m.created_at).toISOString(),
      `"${m.author_name.replace(/"/g, '""')}"`,
      `"${m.message_text.replace(/"/g, '""')}"`,
      m.is_featured ? 'Sí' : 'No',
      m.signature_data_url ? 'Sí' : 'No',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Dedicatorias_${eventQuery.data?.slug ?? eventId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
    doc.setFont('times', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(20, 38, 31);
    doc.text(eventQuery.data?.title ?? 'Aurevia Social', 20, 22);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(120, 95, 45);
    doc.text(`Libro Digital de Dedicatorias (${approvedMessages.length} mensajes aprobados)`, 20, 29);

    let y = 40;
    for (const msg of approvedMessages) {
      if (y > 240) {
        doc.addPage();
        y = 22;
      }
      doc.setFont('times', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(20, 38, 31);
      doc.text(`${msg.author_name}${msg.is_featured ? ' ★' : ''}`, 20, y);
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
          // Ignorar firma si no puede incrustarse
        }
      }

      doc.setDrawColor(215, 200, 165);
      doc.line(20, y, 190, y);
      y += 8;
    }

    doc.save(`Dedicatorias_${eventQuery.data?.slug ?? eventId}.pdf`);
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-emeraldDeep">
            {eventQuery.data ? `Dedicatorias · ${eventQuery.data.title}` : 'Dedicatorias'}
          </h1>
          <p className="text-xs text-graphite-muted">
            Moderación, destacados y exportación autorizada del libro de mensajes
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
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-emeraldDeep/25 bg-white px-4 py-2 text-xs font-semibold text-emeraldDeep disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </button>
          <button
            type="button"
            disabled={approvedMessages.length === 0}
            onClick={exportPdf}
            className="inline-flex items-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
          >
            <FileText className="h-3.5 w-3.5" />
            Exportar PDF
          </button>
        </div>
      </div>
      <div className="mb-5 flex gap-2 border-b border-graphite/10 pb-3">
        <button
          type="button"
          onClick={() => setSectionMode('written')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
            sectionMode === 'written'
              ? 'bg-emeraldDeep text-ivory'
              : 'border border-graphite/15 bg-white text-graphite'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          Dedicatorias Escritas ({allMessages.length})
        </button>
        <button
          type="button"
          onClick={() => setSectionMode('voice')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
            sectionMode === 'voice'
              ? 'bg-emeraldDeep text-ivory'
              : 'border border-graphite/15 bg-white text-graphite'
          }`}
        >
          <Mic className="h-3.5 w-3.5" />
          Mensajes de Voz (Voice Memories)
        </button>
      </div>

      {sectionMode === 'voice' ? (
        <VoiceModerationPanel eventId={eventId} eventSlug={eventQuery.data?.slug ?? eventId} />
      ) : (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'pending', label: 'Pendientes' },
              { id: 'approved', label: 'Aprobadas' },
              { id: 'rejected', label: 'Rechazadas' },
              { id: 'all', label: 'Todas' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                tab === t.id ? 'bg-emeraldDeep text-white' : 'bg-white text-graphite/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {messagesQuery.isLoading ? (
          <p className="text-xs text-graphite/60">Cargando dedicatorias...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-graphite/20 bg-white p-10 text-center text-xs text-graphite/60">
            No hay dedicatorias en este estado.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((msg: GuestMessageRecord) => (
              <div
                key={msg.id}
                className="flex flex-col justify-between rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-serif text-lg text-emeraldDeep">{msg.author_name}</h4>
                    <span className="rounded-full bg-ivory-soft px-2.5 py-0.5 text-[10px] font-semibold uppercase text-graphite/70">
                      {msg.moderation_status}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-graphite/85">
                    {msg.message_text}
                  </p>
                  {msg.signature_data_url && (
                    <div className="mt-3 rounded-xl border border-graphite/10 bg-ivory-soft p-2">
                      <img
                        src={msg.signature_data_url}
                        alt={`Firma de ${msg.author_name}`}
                        className="mx-auto max-h-16 object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-graphite/10 pt-3">
                  {msg.moderation_status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => modMutation.mutate({ id: msg.id, action: 'approve' })}
                      className="inline-flex items-center gap-1 rounded-full border border-[#B99A65] bg-[#EDE2D2] px-3 py-1 text-xs font-semibold text-[#342D27] hover:brightness-95"
                    >
                      <Check className="h-3 w-3" />
                      Aprobar
                    </button>
                  )}
                  {msg.moderation_status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => modMutation.mutate({ id: msg.id, action: 'reject' })}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1 text-xs font-medium text-white"
                    >
                      <X className="h-3 w-3" />
                      Rechazar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      modMutation.mutate({
                        id: msg.id,
                        action: msg.is_featured ? 'unfeature' : 'feature',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-champagne px-3 py-1 text-xs font-medium text-champagne-dark"
                  >
                    <Sparkles className="h-3 w-3" />
                    {msg.is_featured ? 'Quitar destacada' : 'Destacar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('¿Eliminar esta dedicatoria?')) {
                        modMutation.mutate({ id: msg.id, action: 'delete' });
                      }
                    }}
                    className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </AdminLayout>
  );
}
