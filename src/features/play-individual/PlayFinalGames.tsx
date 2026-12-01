import { useEffect, useState } from 'react';
import { Camera, Check, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { signMemoriesPaths, uploadProcessedMemoryPhoto } from '@/features/memories/api/memoriesApi';
import { processMemoryPhoto } from '@/features/memories/utils/mediaProcessor';
import { generateFourMomentsCollage } from '@/features/play-v2/collageGenerator';
import { resolvePlayV2Theme } from '@/features/play-v2/themeAdapter';
import { getPlaySupabaseClient } from '@/lib/supabase';
import type { InvitationConfig } from '@/types/template.types';
import { savePlayMoment, solvePlayPhrase, type ActivePlayProgress, type PlayProgress } from './playIndividualApi';

const moments = [
  'Una sonrisa que quieras recordar',
  'Un detalle especial de la celebración',
  'Un momento compartido',
  'Tu recuerdo favorito de esta noche',
];

interface GameProps {
  eventId: string;
  state: ActivePlayProgress;
  onProgress: (state: PlayProgress) => void;
}

export function PlayMoments({ eventId, slug, state, config, onProgress }: GameProps & {
  slug: string;
  config?: InvitationConfig;
}) {
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [collage, setCollage] = useState('');
  const [pending, setPending] = useState<{ slot: number; id: string } | null>(null);
  const slot = moments.findIndex((_, index) => !state.photos.some((photo) => photo.slot === index + 1)) + 1;
  const open = state.game === 3 && state.status === 'open' && slot > 0;
  const hasCollage = state.photos.filter((photo) => photo.path).length === 4;

  async function capture(file?: File) {
    if (busy || !open || !consent || (!file && !pending)) return;
    setBusy(true);
    setNotice('');
    try {
      let saved = pending;
      if (!saved && file) {
        const processed = await processMemoryPhoto(file);
        try {
          const media = await uploadProcessedMemoryPhoto({
            slug, processed, participantName: state.name, consentAccepted: true,
            caption: moments[slot - 1], client: getPlaySupabaseClient(),
          });
          saved = { slot, id: media.media_id };
          setPending(saved);
        } finally { URL.revokeObjectURL(processed.previewUrl); }
      }
      if (saved) onProgress(await savePlayMoment(eventId, saved.slot, saved.id));
      setPending(null);
    } catch {
      setNotice('No pudimos guardar la foto. Vuelve a intentarlo.');
    } finally { setBusy(false); }
  }

  async function prepareCollage() {
    setBusy(true);
    setNotice('');
    try {
      const paths = state.photos.flatMap((photo) => photo.path ? [photo.path] : []);
      const urls = await signMemoriesPaths(paths, 1800, getPlaySupabaseClient());
      if (paths.length !== 4 || paths.some((path) => !urls.has(path))) throw new Error('Fotos no disponibles');
      setCollage(await generateFourMomentsCollage({
        format: 'story_1080_1920', theme: resolvePlayV2Theme(config),
        eventDateLabel: config?.title ?? 'Aurevia Play', participantLabel: state.name,
        photos: paths.map((path, index) => ({ title: moments[index], dataUrl: urls.get(path)! })),
      }));
    } catch { setNotice('El collage aún no está disponible. Inténtalo de nuevo.'); }
    finally { setBusy(false); }
  }

  return (
    <section className="play-surface space-y-4 p-5">
      <h2 className="play-heading text-2xl">Cuatro momentos</h2>
      <ol className="space-y-2 text-sm">
        {moments.map((moment, index) => (
          <li key={moment} className="flex items-center gap-2">
            {state.photos.some((photo) => photo.slot === index + 1) ? <Check size={17} /> : <Camera size={17} />}
            {moment}
          </li>
        ))}
      </ol>
      {open && <>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
          Acepto guardar esta foto y que pueda aparecer en la galería tras moderación.
        </label>
        {pending ? <Button disabled={busy || !consent} onClick={() => void capture()}>Reintentar guardado</Button>
          : <div className="flex flex-wrap items-center gap-3"><label className={`play-action relative inline-flex ${busy || !consent ? 'opacity-50' : ''}`}>
              <Camera size={18} /> {busy ? 'Guardando…' : 'Tomar foto'}
              <input type="file" accept="image/*" capture="environment" aria-label="Tomar foto"
                disabled={busy || !consent} className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; void capture(file); }} />
            </label>
            <label className={`play-chip relative inline-flex ${busy || !consent ? 'opacity-50' : ''}`}>
              Elegir de la galería
              <input type="file" accept="image/*" aria-label="Elegir de la galería"
                disabled={busy || !consent} className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; void capture(file); }} />
            </label>
          </div>}
      </>}
      {hasCollage && (collage ? <a href={collage} download="cuatro-momentos.png" className="play-action inline-flex">Descargar collage</a>
        : <Button disabled={busy} onClick={() => void prepareCollage()}>{busy ? 'Preparando…' : 'Crear mi collage'}</Button>)}
      {notice && <p role="alert" className="text-sm">{notice}</p>}
    </section>
  );
}

export function PlaySecret({ eventId, state, onProgress }: GameProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const words = state.words;
  useEffect(() => { setSelected([]); }, [eventId, state.game]);

  async function confirm() {
    if (busy || selected.length !== words.length || !words.length) return;
    setBusy(true);
    setNotice('');
    try { onProgress(await solvePlayPhrase(eventId, selected)); }
    catch { setNotice('No pudimos revelar el mensaje. Revisa el orden e inténtalo de nuevo.'); }
    finally { setBusy(false); }
  }

  if (state.revealed) return (
    <section className="play-surface play-reveal space-y-4 p-6 text-center" role="status">
      <Sparkles className="mx-auto" aria-hidden="true" />
      <h2 className="play-heading text-2xl">¡Completaste Aurevia Play!</h2>
      <blockquote className="play-heading text-xl">{state.revealed}</blockquote>
    </section>
  );
  if (state.status !== 'open') return null;
  if (!words.length) return <p>El mensaje aún está por llegar.</p>;
  return (
    <section className="play-surface space-y-4 p-5">
      <h2 className="play-heading text-2xl">El mensaje secreto</h2>
      <p>Escoge las palabras en el orden del mensaje.</p>
      <div aria-label="Tu frase" className="min-h-12 space-x-2 rounded-xl p-2">
        {selected.map((id) => <button type="button" key={id} disabled={busy}
          className="play-chip" onClick={() => setSelected((old) => old.filter((item) => item !== id))}>
          {words.find((word) => word.id === id)?.text}</button>)}
      </div>
      <div className="flex flex-wrap gap-2">
        {words.filter((word) => !selected.includes(word.id)).map((word) =>
          <button type="button" key={word.id} className="play-chip" disabled={busy}
            onClick={() => setSelected((old) => [...old, word.id])}>{word.text}</button>)}
      </div>
      <Button disabled={busy || selected.length !== words.length} onClick={() => void confirm()}>Revelar mensaje</Button>
      {notice && <p role="alert" className="text-sm">{notice}</p>}
    </section>
  );
}
