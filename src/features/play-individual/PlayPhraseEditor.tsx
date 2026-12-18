import { useEffect, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { getSupabaseClient } from '@/lib/supabase';

const phraseSettings = z.object({ phrase: z.string().nullable(), editable: z.boolean() });

export function PlayPhraseEditor({ slug }: { slug: string }) {
  const [settings, setSettings] = useState<z.infer<typeof phraseSettings> | null>(null);
  const [phrase, setPhrase] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let current = true;
    void getSupabaseClient().rpc('play_individual_phrase_editor', { p_slug: slug }).then(({ data }) => {
      const result = phraseSettings.safeParse(data);
      if (current && result.success) {
        setSettings(result.data);
        setPhrase(result.data.phrase ?? '');
      }
    });
    return () => { current = false; };
  }, [slug]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving || !settings?.editable) return;
    setSaving(true);
    const client = getSupabaseClient();
    try {
      const { error } = await client.rpc('set_play_individual_phrase', { p_slug: slug, p_phrase: phrase });
      if (error) throw error;
      const { data } = await client.rpc('play_individual_phrase_editor', { p_slug: slug });
      const result = phraseSettings.safeParse(data);
      if (result.success) setSettings(result.data);
      setNotice('Mensaje guardado.');
    } catch {
      setNotice('No se pudo guardar. Escribe una frase de 2 a 18 palabras o verifica si la partida ya empezó.');
    } finally { setSaving(false); }
  }

  if (!settings) return null;
  return (
    <form onSubmit={save} className="mx-auto mb-5 max-w-3xl space-y-3 rounded-2xl bg-white p-5 text-[#193B32]">
      <label htmlFor="individual-phrase" className="block font-semibold">Mensaje secreto de Play Individual</label>
      <textarea id="individual-phrase" value={phrase} onChange={(event) => setPhrase(event.target.value)}
        required maxLength={160} minLength={4} rows={3} disabled={!settings.editable || saving}
        className="w-full rounded-xl border p-3" />
      {settings.editable && <Button type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar mensaje'}</Button>}
      {notice && <p role="status" className="text-sm">{notice}</p>}
    </form>
  );
}
