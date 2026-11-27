import { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import JSZip from 'jszip';
import {
  Check,
  Download,
  Mic,
  Pause,
  Play,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  detectSupportedAudioMime,
  listAdminVoiceMessages,
  moderateVoiceMessage,
  saveHostWelcomeAudio,
  updateVoiceSettings,
} from '@/features/voice-memories/api/voiceMemoriesApi';
import type { ModerationStatus, VoiceMessageRecord } from '@/types/memories.types';

interface VoiceModerationPanelProps {
  eventId: string;
  eventSlug: string;
}

export function VoiceModerationPanel({ eventId, eventSlug }: VoiceModerationPanelProps) {
  const queryClient = useQueryClient();
  const [statusTab, setStatusTab] = useState<'all' | ModerationStatus>('pending');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [exportingZip, setExportingZip] = useState(false);
  const [recordingWelcome, setRecordingWelcome] = useState(false);
  const [welcomeSeconds, setWelcomeSeconds] = useState(0);
  const [maxDurationInput, setMaxDurationInput] = useState<number>(60);
  const [feedback, setFeedback] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const voiceQuery = useQuery({
    queryKey: ['admin-voice-messages', eventId],
    queryFn: async () => {
      const res = await listAdminVoiceMessages(eventId);
      setMaxDurationInput(res.maxDurationSeconds || 60);
      return res;
    },
    enabled: Boolean(eventId),
  });

  const modMutation = useMutation({
    mutationFn: (vars: {
      msg: VoiceMessageRecord;
      action: 'approve' | 'reject' | 'feature' | 'unfeature' | 'delete';
    }) => moderateVoiceMessage(eventId, vars.msg.id, vars.action, vars.msg.storage_path),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-voice-messages', eventId] });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'storage-manager'] });
    },
  });

  const allItems = voiceQuery.data?.items ?? [];
  const filtered = useMemo(
    () => (statusTab === 'all' ? allItems : allItems.filter((m) => m.moderation_status === statusTab)),
    [allItems, statusTab],
  );
  const approvedItems = useMemo(
    () => allItems.filter((m) => m.moderation_status === 'approved'),
    [allItems],
  );

  const togglePlay = (id: string, url?: string | null) => {
    if (!url) return;
    if (playingId === id && audioRef.current) {
      audioRef.current.pause();
      setPlayingId(null);
      return;
    }
    if (audioRef.current) audioRef.current.pause();
    const el = new Audio(url);
    audioRef.current = el;
    el.onended = () => setPlayingId(null);
    void el.play().then(() => setPlayingId(id)).catch(() => setPlayingId(null));
  };

  const handleExportZip = async () => {
    const valid = approvedItems.filter((i) => i.signedUrl);
    if (valid.length === 0) return;
    setExportingZip(true);
    setFeedback(null);
    try {
      const zip = new JSZip();
      for (let i = 0; i < valid.length; i++) {
        const item = valid[i];
        const resp = await fetch(item.signedUrl!);
        const blob = await resp.blob();
        const ext = item.storage_path.split('.').pop() || 'webm';
        const safeAuthor = item.author_name.replace(/[^a-zA-Z0-9_-]/g, '_');
        zip.file(`${i + 1}-${safeAuthor}.${ext}`, blob);
      }
      const out = await zip.generateAsync({ type: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(out);
      a.download = `Voice_Memories_${eventSlug || eventId}.zip`;
      a.click();
      setFeedback(`Exportadas ${valid.length} grabaciones autorizadas.`);
    } catch {
      setFeedback('No fue posible generar el ZIP de grabaciones.');
    } finally {
      setExportingZip(false);
    }
  };

  const handleStartWelcomeRecording = async () => {
    setFeedback(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeInfo = detectSupportedAudioMime();
      const rec = mimeInfo.recorderMime
        ? new MediaRecorder(stream, { mimeType: mimeInfo.recorderMime })
        : new MediaRecorder(stream);
      recorderRef.current = rec;
      chunksRef.current = [];
      let sec = 0;
      setWelcomeSeconds(0);

      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        if (timerRef.current) window.clearInterval(timerRef.current);
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeInfo.dbMime });
        try {
          await saveHostWelcomeAudio({
            eventId,
            blob,
            dbMime: mimeInfo.dbMime,
            ext: mimeInfo.ext,
            durationSeconds: Math.max(1, sec),
          });
          await queryClient.invalidateQueries({ queryKey: ['admin-voice-messages', eventId] });
          setFeedback('Saludo de bienvenida guardado en almacenamiento privado.');
        } catch (err) {
          setFeedback(err instanceof Error ? err.message : 'Error guardando el saludo.');
        }
        setRecordingWelcome(false);
      };

      rec.start(250);
      setRecordingWelcome(true);
      timerRef.current = window.setInterval(() => {
        sec += 1;
        setWelcomeSeconds(sec);
        if (sec >= 60 && rec.state !== 'inactive') rec.stop();
      }, 1000);
    } catch {
      setFeedback('No se obtuvo acceso al micrófono.');
    }
  };

  const handleStopWelcomeRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleUploadWelcomeFile = async (file: File | null) => {
    if (!file) return;
    setFeedback(null);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'mp3';
    const dbMime = file.type || 'audio/mpeg';
    try {
      await saveHostWelcomeAudio({
        eventId,
        blob: file,
        dbMime,
        ext,
        durationSeconds: 30,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-voice-messages', eventId] });
      setFeedback('Saludo de bienvenida cargado correctamente.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Error subiendo audio.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Configuración y Saludo de Bienvenida */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-champagne-dark" />
            <h3 className="font-serif text-lg text-emeraldDeep">Saludo de Bienvenida de los Anfitriones</h3>
          </div>
          <p className="text-xs text-graphite/70">
            Graba o sube un audio breve para que los invitados lo escuchen antes de dejar su mensaje.
          </p>

          {voiceQuery.data?.hostWelcome?.signedUrl && (
            <div className="flex items-center justify-between rounded-2xl border border-champagne/30 bg-ivory-soft p-3">
              <span className="text-xs font-medium text-emeraldDeep">
                Saludo activo ({voiceQuery.data.hostWelcome.duration_seconds}s)
              </span>
              <button
                type="button"
                onClick={() => togglePlay('admin-host-welcome', voiceQuery.data?.hostWelcome?.signedUrl)}
                className="inline-flex items-center gap-1 rounded-full bg-emeraldDeep px-3 py-1 text-xs font-semibold text-ivory"
              >
                {playingId === 'admin-host-welcome' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{playingId === 'admin-host-welcome' ? 'Pausar' : 'Escuchar'}</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {!recordingWelcome ? (
              <button
                type="button"
                onClick={() => void handleStartWelcomeRecording()}
                className="inline-flex items-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-semibold text-ivory"
              >
                <Mic className="h-3.5 w-3.5" />
                Grabar saludo
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopWelcomeRecording}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Square className="h-3.5 w-3.5" />
                Detener ({welcomeSeconds}s)
              </button>
            )}

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-graphite/20 bg-ivory-soft px-4 py-2 text-xs font-semibold text-graphite hover:bg-ivory">
              <Upload className="h-3.5 w-3.5" />
              <span>Subir audio</span>
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => void handleUploadWelcomeFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </div>

        <div className="rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm space-y-3">
          <h3 className="font-serif text-lg text-emeraldDeep">Reglas de Grabación y Exportación</h3>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-graphite/75">
                Duración máxima por invitado (seg)
              </label>
              <input
                type="number"
                min={10}
                max={300}
                value={maxDurationInput}
                onChange={(e) => setMaxDurationInput(Number(e.target.value))}
                className="mt-1 w-32 rounded-xl border border-graphite/20 px-3 py-1.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                await updateVoiceSettings(eventId, maxDurationInput, true);
                setFeedback('Duración máxima actualizada.');
              }}
              className="rounded-full bg-champagne px-4 py-2 text-xs font-bold text-emeraldDeep"
            >
              Guardar límite
            </button>
            <button
              type="button"
              disabled={exportingZip || approvedItems.length === 0}
              onClick={() => void handleExportZip()}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-semibold text-ivory disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {exportingZip ? 'Empaquetando...' : `Exportar ZIP (${approvedItems.length})`}
            </button>
          </div>
          {feedback && (
            <p className="rounded-xl bg-ivory-soft px-3 py-2 text-xs font-semibold text-emeraldDeep">
              {feedback}
            </p>
          )}
        </div>
      </div>

      {/* Filtros de moderación */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['pending', 'Pendientes'],
            ['approved', 'Aprobados'],
            ['rejected', 'Rechazados'],
            ['all', 'Todos'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusTab(key)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              statusTab === key
                ? 'bg-emeraldDeep text-ivory'
                : 'border border-graphite/15 bg-white text-graphite/80'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Listado de mensajes */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-graphite/20 bg-white p-10 text-center text-sm text-graphite/70">
          No hay mensajes de voz en esta bandeja.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((msg) => (
            <div
              key={msg.id}
              className="flex flex-col justify-between rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h4 className="font-serif text-lg text-emeraldDeep">{msg.author_name}</h4>
                  <p className="text-xs text-graphite/60">
                    {msg.duration_seconds}s · {msg.mime_type} · {new Date(msg.created_at).toLocaleString('es-CO')}
                  </p>
                </div>
                <span className="rounded-full bg-ivory-soft px-2.5 py-0.5 text-[10px] font-semibold uppercase text-graphite/70">
                  {msg.moderation_status}
                </span>
              </div>

              {msg.signedUrl && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl bg-ivory-soft p-2.5">
                  <button
                    type="button"
                    onClick={() => togglePlay(msg.id, msg.signedUrl)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emeraldDeep text-ivory"
                  >
                    {playingId === msg.id ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                  </button>
                  <audio controls src={msg.signedUrl} className="h-8 w-full" />
                  <a
                    href={msg.signedUrl}
                    download={`voz-${msg.author_name}.${msg.storage_path.split('.').pop() || 'webm'}`}
                    className="rounded-full p-1.5 text-emeraldDeep hover:bg-white"
                    title="Descargar audio"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-graphite/10 pt-3">
                {msg.moderation_status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => modMutation.mutate({ msg, action: 'approve' })}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1 text-xs font-medium text-white"
                  >
                    <Check className="h-3 w-3" />
                    Aprobar
                  </button>
                )}
                {msg.moderation_status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => modMutation.mutate({ msg, action: 'reject' })}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1 text-xs font-medium text-white"
                  >
                    <X className="h-3 w-3" />
                    Rechazar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    modMutation.mutate({ msg, action: msg.is_featured ? 'unfeature' : 'feature' })
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-champagne px-3 py-1 text-xs font-medium text-champagne-dark"
                >
                  <Sparkles className="h-3 w-3" />
                  {msg.is_featured ? 'Quitar destacado' : 'Destacar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('¿Eliminar permanentemente este mensaje de voz?')) {
                      modMutation.mutate({ msg, action: 'delete' });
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
  );
}
