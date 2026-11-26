import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HeartHandshake, Send, Sparkles } from 'lucide-react';
import { getSupabaseClient } from '@/lib/supabase';
import {
  listApprovedGuestMessages,
  submitGuestMessage,
} from '@/features/memories/api/memoriesApi';
import { SignatureCanvas } from '@/features/memories/components/SignatureCanvas';
import { guestMessageSchema } from '@/types/memories.types';

interface GuestbookSectionProps {
  eventId: string;
  slug: string;
  defaultAuthorName?: string;
  tableId?: string | null;
  invitationGroupId?: string | null;
  privacyNotice: string;
  moderationRequired: boolean;
  isClosed: boolean;
}

export function GuestbookSection({
  eventId,
  slug,
  defaultAuthorName = '',
  tableId = null,
  invitationGroupId = null,
  privacyNotice,
  moderationRequired,
  isClosed,
}: GuestbookSectionProps) {
  const queryClient = useQueryClient();

  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [messageText, setMessageText] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['memories-messages', eventId],
    queryFn: () => listApprovedGuestMessages(eventId),
  });

  useEffect(() => {
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel(`memories-messages-${eventId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `event_id=eq.${eventId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['memories-messages', eventId] });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [eventId, queryClient]);

  const submitMutation = useMutation({
    mutationFn: async () => {
      const parsed = guestMessageSchema.safeParse({
        author_name: authorName,
        message_text: messageText,
        consent_accepted: consentAccepted,
      });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? 'Revisa los datos de tu dedicatoria.');
      }
      return submitGuestMessage({
        slug,
        authorName: parsed.data.author_name,
        messageText: parsed.data.message_text,
        signatureDataUrl,
        consentAccepted: true,
        tableId,
        invitationGroupId,
      });
    },
    onSuccess: async (res) => {
      setMessageText('');
      setSignatureDataUrl('');
      setFormKey((k) => k + 1);
      setFeedback({
        tone: 'ok',
        text:
          res.moderation_status === 'approved'
            ? '¡Dedicatoria publicada en el libro del evento!'
            : '¡Dedicatoria recibida! Quedó en espera de aprobación por los anfitriones.',
      });
      await queryClient.invalidateQueries({ queryKey: ['memories-messages', eventId] });
    },
    onError: (err: unknown) => {
      setFeedback({
        tone: 'err',
        text: err instanceof Error ? err.message : 'No fue posible guardar tu dedicatoria.',
      });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    submitMutation.mutate();
  };

  return (
    <div className="space-y-6">
      {/* Formulario de nueva dedicatoria */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-2">
          <HeartHandshake className="h-5 w-5 text-champagne-dark" />
          <div>
            <h3 className="font-serif text-xl text-emeraldDeep">Libro Digital de Dedicatorias</h3>
            <p className="text-xs text-graphite/60">
              Deja un mensaje y firma manuscrita para el recuerdo de los anfitriones.
            </p>
          </div>
        </div>

        {isClosed ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            El libro de dedicatorias no está recibiendo nuevos mensajes en este momento.
          </div>
        ) : (
          <>
            <div>
              <label className="block text-xs font-medium text-graphite/80">Tu nombre o alias *</label>
              <input
                type="text"
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Ej. Familia Gómez / Andrea R."
                className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-graphite/80">Dedicatoria *</label>
                <span className="text-[11px] text-graphite/50">{messageText.length}/600</span>
              </div>
              <textarea
                rows={4}
                maxLength={600}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Escribe tus mejores deseos para este gran día..."
                className="mt-1 w-full rounded-xl border border-graphite/15 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
              />
            </div>

            <SignatureCanvas key={formKey} onChange={setSignatureDataUrl} />

            <label className="flex items-start gap-2 rounded-2xl border border-champagne/30 bg-ivory-soft p-3 text-xs text-graphite/80">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-emeraldDeep"
              />
              <span>
                {privacyNotice}
                {moderationRequired ? ' (Sujeta a moderación previa)' : ''}
              </span>
            </label>

            {feedback && (
              <div
                className={`rounded-2xl px-4 py-2.5 text-xs font-medium ${
                  feedback.tone === 'ok'
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={submitMutation.isPending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emeraldDeep px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ivory shadow-sm hover:bg-emeraldDeep-soft disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {submitMutation.isPending ? 'Enviando dedicatoria...' : 'Enviar Dedicatoria'}
            </button>
          </>
        )}
      </form>

      {/* Lista de dedicatorias aprobadas */}
      <div className="space-y-3">
        <h4 className="font-serif text-lg text-emeraldDeep">
          Mensajes Publicados ({messages.length})
        </h4>

        {isLoading ? (
          <p className="text-xs text-graphite/60">Cargando dedicatorias...</p>
        ) : messages.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-champagne/40 bg-white p-8 text-center text-xs text-graphite/60">
            Aún no hay dedicatorias aprobadas. ¡Sé el primero en escribir!
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {messages.map((msg) => (
              <article
                key={msg.id}
                className={`rounded-3xl border bg-white p-5 shadow-sm ${
                  msg.is_featured ? 'border-champagne ring-1 ring-champagne/30' : 'border-graphite/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-serif text-lg text-emeraldDeep">{msg.author_name}</p>
                  {msg.is_featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-champagne-light px-2.5 py-0.5 text-[10px] font-semibold text-champagne-dark">
                      <Sparkles className="h-3 w-3" />
                      Destacada
                    </span>
                  )}
                </div>

                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-graphite/85">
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

                <p className="mt-3 text-[10px] text-graphite/45">
                  {new Date(msg.created_at).toLocaleDateString()}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
