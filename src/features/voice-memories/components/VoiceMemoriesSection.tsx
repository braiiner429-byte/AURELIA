import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  Star,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  detectSupportedAudioMime,
  listPublicVoiceMessages,
  uploadAndCreateVoiceMessage,
} from '@/features/voice-memories/api/voiceMemoriesApi';
import type { HostWelcomeAudio, VoiceMessageRecord } from '@/types/memories.types';

interface VoiceMemoriesSectionProps {
  slug?: string;
  eventId?: string;
  honorees?: string;
  tableNumber?: number | null;
  maxDurationSeconds?: number;
  defaultAuthorName?: string;
  demoMode?: boolean;
  demoMessages?: VoiceMessageRecord[];
  onDemoMessageAdded?: (msg: VoiceMessageRecord) => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function VoiceMemoriesSection({
  slug,
  eventId,
  honorees = 'los anfitriones',
  tableNumber = null,
  maxDurationSeconds: propMaxDuration = 60,
  defaultAuthorName = '',
  demoMode = false,
  demoMessages = [],
  onDemoMessageAdded,
}: VoiceMemoriesSectionProps) {
  const [hostWelcome, setHostWelcome] = useState<HostWelcomeAudio | null>(null);
  const [messages, setMessages] = useState<VoiceMessageRecord[]>(demoMessages);
  const [maxDuration, setMaxDuration] = useState(propMaxDuration);
  const [moderationRequired, setModerationRequired] = useState(true);

  const [recordState, setRecordState] = useState<'idle' | 'recording' | 'paused' | 'preview'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordedMime, setRecordedMime] = useState<{ dbMime: string; ext: string }>({
    dbMime: 'audio/webm',
    ext: 'webm',
  });
  const [canPause, setCanPause] = useState(false);

  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const activeAudioElRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (demoMode) {
      setMessages(demoMessages);
      return;
    }
    if (!slug) return;
    void listPublicVoiceMessages(slug)
      .then((res) => {
        setHostWelcome(res.hostWelcome);
        setMessages(res.items);
        setMaxDuration(res.maxDurationSeconds || propMaxDuration);
        setModerationRequired(res.moderationRequired);
      })
      .catch(() => undefined);
  }, [slug, demoMode, demoMessages, propMaxDuration]);

  const stopResources = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (animFrameRef.current) {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopResources();
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      if (activeAudioElRef.current) activeAudioElRef.current.pause();
    };
  }, [recordedUrl]);

  const drawWaveform = (analyser: AnalyserNode) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const bars = 28;
      const step = Math.max(1, Math.floor(bufferLength / bars));
      const barWidth = (canvas.width - (bars - 1) * 3) / bars;

      for (let i = 0; i < bars; i++) {
        const val = dataArray[i * step] ?? 0;
        const barH = Math.max(4, (val / 255) * (canvas.height - 6));
        const x = i * (barWidth + 3);
        const y = (canvas.height - barH) / 2;
        ctx.fillStyle = '#D4AF37';
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, 3);
        ctx.fill();
      }
      animFrameRef.current = window.requestAnimationFrame(render);
    };

    render();
  };

  const handleStartRecording = async () => {
    setStatusMsg(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setStatusMsg({
        tone: 'err',
        text: 'Tu navegador no permite grabación de audio directa. Prueba abrir el enlace en Safari o Chrome.',
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeInfo = detectSupportedAudioMime();
      setRecordedMime({ dbMime: mimeInfo.dbMime, ext: mimeInfo.ext });

      const recorder = mimeInfo.recorderMime
        ? new MediaRecorder(stream, { mimeType: mimeInfo.recorderMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      setCanPause(typeof recorder.pause === 'function');

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeInfo.dbMime });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        const url = URL.createObjectURL(blob);
        setRecordedBlob(blob);
        setRecordedUrl(url);
        setRecordState('preview');
        stopResources();
      };

      // Visualizador de onda en vivo
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        drawWaveform(analyser);
      }

      recorder.start(250);
      setElapsedSec(0);
      setRecordState('recording');

      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          const next = prev + 1;
          if (next >= maxDuration) {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
              mediaRecorderRef.current.stop();
            }
            return maxDuration;
          }
          return next;
        });
      }, 1000);
    } catch {
      stopResources();
      setStatusMsg({
        tone: 'err',
        text: 'No se otorgó permiso de micrófono. Actívalo en tu navegador para grabar tu saludo.',
      });
    }
  };

  const handleTogglePause = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording' && typeof rec.pause === 'function') {
      rec.pause();
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setRecordState('paused');
    } else if (rec.state === 'paused' && typeof rec.resume === 'function') {
      rec.resume();
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          const next = prev + 1;
          if (next >= maxDuration) {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
              mediaRecorderRef.current.stop();
            }
            return maxDuration;
          }
          return next;
        });
      }, 1000);
      setRecordState('recording');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleCancelRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    stopResources();
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedBlob(null);
    setRecordedUrl(null);
    setElapsedSec(0);
    setRecordState('idle');
  };

  const handleSendVoice = async () => {
    if (!recordedBlob || !recordedUrl) return;
    if (authorName.trim().length < 2) {
      setStatusMsg({ tone: 'err', text: 'Escribe tu nombre (mínimo 2 caracteres) para firmar tu audio.' });
      return;
    }
    if (!consentAccepted) {
      setStatusMsg({ tone: 'err', text: 'Autoriza el uso de tu grabación antes de enviarla.' });
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    try {
      if (demoMode) {
        const newDemoMsg: VoiceMessageRecord = {
          id: `demo-voice-${Date.now()}`,
          author_name: authorName.trim(),
          storage_path: 'demo-local',
          mime_type: recordedMime.dbMime,
          duration_seconds: Math.max(1, elapsedSec),
          is_featured: false,
          created_at: new Date().toISOString(),
          signedUrl: recordedUrl,
        };
        setMessages((prev) => [newDemoMsg, ...prev]);
        onDemoMessageAdded?.(newDemoMsg);
        setRecordedBlob(null);
        setRecordedUrl(null);
        setElapsedSec(0);
        setRecordState('idle');
        setConsentAccepted(false);
        setStatusMsg({
          tone: 'ok',
          text: '¡Mensaje de voz guardado en tu sesión de prueba! Ya puedes escucharlo en la lista.',
        });
        return;
      }

      if (!slug || !eventId) throw new Error('Evento no disponible para guardar grabaciones.');

      await uploadAndCreateVoiceMessage({
        slug,
        eventId,
        authorName: authorName.trim(),
        blob: recordedBlob,
        dbMime: recordedMime.dbMime,
        ext: recordedMime.ext,
        durationSeconds: Math.max(1, elapsedSec),
        consentAccepted,
        tableNumber,
      });

      setRecordedBlob(null);
      setRecordedUrl(null);
      setElapsedSec(0);
      setRecordState('idle');
      setConsentAccepted(false);

      if (!moderationRequired) {
        const refreshed = await listPublicVoiceMessages(slug);
        setMessages(refreshed.items);
      }

      setStatusMsg({
        tone: 'ok',
        text: moderationRequired
          ? '¡Tu mensaje de voz fue enviado! Los anfitriones lo aprobarán antes de publicarlo.'
          : '¡Tu mensaje de voz ya quedó publicado en el libro de recuerdos!',
      });
    } catch (err) {
      setStatusMsg({
        tone: 'err',
        text: err instanceof Error ? err.message : 'No fue posible enviar el mensaje de voz.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const togglePlayItem = (id: string, url?: string | null) => {
    if (!url) return;
    if (playingId === id && activeAudioElRef.current) {
      activeAudioElRef.current.pause();
      setPlayingId(null);
      return;
    }
    if (activeAudioElRef.current) {
      activeAudioElRef.current.pause();
    }
    const el = new Audio(url);
    activeAudioElRef.current = el;
    el.onended = () => setPlayingId(null);
    el.onerror = () => setPlayingId(null);
    void el.play().then(() => setPlayingId(id)).catch(() => setPlayingId(null));
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[#C5A059]/35 bg-[#11201A] p-6 text-[#FAF7F2] shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              Voice Memories · Audio Guestbook
            </p>
            <h3 className="mt-1 font-serif text-2xl font-bold">
              Deja tu mensaje de voz para {honorees}
            </h3>
          </div>
          <span className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1 text-[11px] font-semibold text-[#F3DFA2]">
            Máx. {maxDuration}s
          </span>
        </div>

        {/* Saludo de bienvenida de los anfitriones */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <div className="flex items-center gap-3">
            <Volume2 className="h-5 w-5 shrink-0 text-[#D4AF37]" />
            <div>
              <p className="text-xs font-bold text-[#FAF7F2]">Saludo de {honorees}</p>
              <p className="text-[11px] text-[#FAF7F2]/65">
                {hostWelcome?.signedUrl
                  ? `Escucha su mensaje de bienvenida (${formatDuration(hostWelcome.duration_seconds)})`
                  : 'Los anfitriones pueden grabar o subir su saludo desde el panel de administración.'}
              </p>
            </div>
          </div>
          {hostWelcome?.signedUrl && (
            <button
              type="button"
              onClick={() => togglePlayItem('host-welcome', hostWelcome.signedUrl)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[#14261F] shadow-md transition hover:bg-[#F3DFA2]"
              aria-label="Reproducir saludo de bienvenida"
            >
              {playingId === 'host-welcome' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </button>
          )}
        </div>

        {/* Grabadora */}
        <div className="mt-5 rounded-2xl border border-[#D4AF37]/25 bg-black/25 p-5 text-center">
          <p className="font-mono text-2xl font-bold tracking-wider text-[#F3DFA2]">
            {formatDuration(elapsedSec)} <span className="text-xs font-normal text-white/50">/ {formatDuration(maxDuration)}</span>
          </p>

          <canvas
            ref={canvasRef}
            width={280}
            height={44}
            className="mx-auto my-3 h-11 w-full max-w-[280px] rounded-xl bg-white/5"
          />

          {recordState === 'idle' && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => void handleStartRecording()}
                className="mx-auto inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-sm font-bold text-[#14261F] shadow-lg transition hover:bg-[#F3DFA2]"
              >
                <Mic className="h-4 w-4" />
                Presionar para grabar
              </button>
              <p className="text-[11px] text-white/60">
                Solo solicitaremos permiso de micrófono al iniciar la grabación.
              </p>
            </div>
          )}

          {(recordState === 'recording' || recordState === 'paused') && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              {canPause && (
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  {recordState === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  {recordState === 'paused' ? 'Reanudar' : 'Pausar'}
                </button>
              )}
              <button
                type="button"
                onClick={handleStopRecording}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-400"
              >
                <Square className="h-3.5 w-3.5" />
                Terminar
              </button>
              <button
                type="button"
                onClick={handleCancelRecording}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Cancelar
              </button>
            </div>
          )}

          {recordState === 'preview' && recordedUrl && (
            <div className="space-y-4 text-left">
              <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                <p className="mb-2 text-xs font-semibold text-[#F3DFA2]">Escucha tu mensaje antes de enviarlo:</p>
                <audio controls src={recordedUrl} className="w-full h-9" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-white/80">Tu nombre o familia *</label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Ej. Padrinos Luis y María"
                    maxLength={80}
                    className="mt-1 w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-white/40"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-white/15 bg-white/5 p-2.5 text-[11px] text-white/85">
                    <input
                      type="checkbox"
                      checked={consentAccepted}
                      onChange={(e) => setConsentAccepted(e.target.checked)}
                      className="mt-0.5 rounded border-white/30"
                    />
                    <span>Autorizo guardar y reproducir este mensaje en el recuerdo del evento.</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCancelRecording}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold text-white/80 hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Repetir grabación
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSendVoice()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-xs font-bold text-[#14261F] hover:bg-[#F3DFA2] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? 'Enviando...' : 'Enviar mensaje de voz'}
                </button>
              </div>
            </div>
          )}

          {statusMsg && (
            <div
              className={`mt-4 flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold ${
                statusMsg.tone === 'ok'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                  : 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
              }`}
            >
              {statusMsg.tone === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{statusMsg.text}</span>
            </div>
          )}
        </div>
      </div>

      {/* Lista de mensajes aprobados */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-graphite/70">
          Mensajes de Voz Aprobados ({messages.length})
        </h4>
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-graphite/20 bg-white/70 p-6 text-center text-xs text-graphite/65">
            Aún no hay mensajes de voz publicados. ¡Sé el primero en dejar tu saludo!
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {messages.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#C5A059]/25 bg-white p-3.5 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-[#14261F]">{m.author_name}</p>
                    {m.is_featured && <Star className="h-3.5 w-3.5 shrink-0 fill-[#C5A059] text-[#C5A059]" />}
                  </div>
                  <p className="text-[11px] text-graphite/60">
                    {formatDuration(m.duration_seconds)} · {new Date(m.created_at).toLocaleDateString('es-CO')}
                  </p>
                </div>
                {m.signedUrl ? (
                  <button
                    type="button"
                    onClick={() => togglePlayItem(m.id, m.signedUrl)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14261F] text-[#F3DFA2] transition hover:bg-[#1F3A30]"
                    aria-label={`Reproducir mensaje de ${m.author_name}`}
                  >
                    {playingId === m.id ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                  </button>
                ) : (
                  <span className="rounded-full bg-ivory-dark px-2.5 py-1 text-[10px] font-semibold text-graphite/60">
                    Audio de muestra
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
