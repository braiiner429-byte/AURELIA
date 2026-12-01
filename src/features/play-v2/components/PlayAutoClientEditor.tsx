import { useState, type ReactNode } from 'react';
import { Brain, Scale, Camera, Mail, Lock, Save } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';
import type { PlayV2Config } from '../types';

type Props = {
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
  isDirty: boolean;
  isSaving: boolean;
  locked: boolean;
  onSave: (next: InvitationConfig, summary?: string) => void | Promise<void>;
  isDemo: boolean;
};
const field = 'w-full rounded-xl border border-[#C9C4B9] bg-white px-3 py-3 text-base text-[#193B32] outline-none focus:ring-2 focus:ring-[#927342] disabled:bg-[#F5F3EE] disabled:opacity-100';
function Section({ title, detail, icon, children }: { title: string; detail: string; icon: ReactNode; children: ReactNode }) {
  return <details className="rounded-2xl border border-[#DFD4C1] bg-white shadow-sm">
    <summary className="cursor-pointer px-5 py-5 text-[#193B32] marker:text-[#927342]">
      <span className="inline-flex items-center gap-2 font-semibold">{icon}{title}</span>
      <span className="mt-1 block text-sm text-[#525B52]">{detail}</span>
    </summary>
    <div className="space-y-4 border-t border-[#E8E0D2] p-4 sm:p-6">{children}</div>
  </details>;
}
export function PlayAutoClientEditor({ config, onChange, isDirty, isSaving, locked, onSave, isDemo }: Props) {
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const play = config.playV2;
  if (!play?.enabled) return <p role="status" className="rounded-2xl bg-white p-6 text-[#193B32]">Los juegos aún no están disponibles para esta celebración.</p>;
  const disabled = locked || isSaving;
  function update(next: PlayV2Config) {
    if (disabled) return;
    setMessage(null);
    onChange({ ...config, playV2: next });
  }
  const validText = (value: string, min: number, max: number) => value.trim().length >= min && value.trim().length <= max;
  const unique = (values: string[]) => new Set(values.map(v => v.trim().toLowerCase())).size === values.length;
  const phrase = play.secretMessage.phrase.trim().replace(/\s+/g, ' ');
  const words = phrase ? phrase.split(' ').length : 0;
  const ready = play.trivia.questions.length > 0 && play.trivia.questions.length <= 10 && play.dilemma.items.length > 0 && play.dilemma.items.length <= 8 &&
    play.trivia.questions.every(q => validText(q.prompt,3,220) && q.options.every(o=>validText(o,1,120)) && unique(q.options) && q.correctConfirmed === true) &&
    play.dilemma.items.every(d => validText(d.prompt,3,220) && validText(d.optionALabel,1,90) && validText(d.optionBLabel,1,90) && unique([d.optionALabel,d.optionBLabel]) && d.officialConfirmed === true) && validText(phrase,4,160) && words>=2 && words<=18 && validText(play.secretMessage.signature,1,90);
  async function save() {
    if (disabled || !isDirty || !ready) return;
    setMessage(null);
    try {
      await onSave(config, 'Personalización de juegos desde Mi celebración');
      setMessage({text: isDemo ? 'Juegos guardados en la demostración.' : 'Cambios guardados para revisión de Aurevia.', error: false});
    } catch (err) {
      setMessage({text: err instanceof Error ? err.message : 'No se pudieron guardar los cambios. Intenta nuevamente.', error: true});
    }
  }
  return <div className="mx-auto max-w-3xl space-y-4 text-[#193B32]">
    <header className="rounded-3xl border border-[#DFD4C1] bg-white p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#826735]">Aurevia Play</p>
      <h2 className="mt-2 font-serif text-3xl font-semibold">Personaliza tus juegos</h2>
      <p className="mt-2 text-sm leading-relaxed text-[#525B52]">Escribe tus preguntas y elige las respuestas correctas. Los desafíos fotográficos ya están preparados.</p>
      {isDemo && <p className="mt-2 text-sm text-[#525B52]">Demostración local: los cambios no se publican.</p>}
      {locked && <p role="status" className="mt-4 flex items-start gap-2 rounded-xl bg-[#F4F0E7] p-3 text-sm"><Lock size={18} className="shrink-0"/> Puedes consultar tus juegos. Aurevia aún no ha habilitado su edición o la celebración ya ha comenzado.</p>}
    </header>
    <Section title="¿Cuánto me conoces?" detail={`${play.trivia.questions.length} preguntas · cuatro opciones`} icon={<Brain size={21}/> }>
      {play.trivia.questions.map((q,i) => <fieldset key={`${q.id}-${i}`} disabled={disabled} className="space-y-3 rounded-xl border border-[#E8E0D2] p-4">
        <legend className="px-2 text-sm font-semibold">Pregunta {i+1}</legend>
        <label className="block space-y-1 text-sm font-medium">Pregunta<input className={field} maxLength={220} value={q.prompt} onChange={e=>update({...play,trivia:{...play.trivia,questions:play.trivia.questions.map((x,j)=>j===i?{...x,prompt:e.target.value,correctConfirmed:false}:x)}})}/></label>
        <p className="text-sm text-[#525B52]">Marca el círculo de la respuesta correcta.</p>
        {q.options.map((option,j)=><div key={j} className="flex items-center gap-3">
          <input type="radio" aria-label={`Respuesta correcta ${j+1} de pregunta ${i+1}`} name={`trivia-${i}`} checked={q.correctConfirmed===true && q.correctIndex===j} className="h-5 w-5 shrink-0 accent-[#193B32]" onChange={()=>update({...play,trivia:{...play.trivia,questions:play.trivia.questions.map((x,k)=>k===i?{...x,correctIndex:j as 0|1|2|3,correctConfirmed:true}:x)}})}/>
          <input aria-label={`Opción ${j+1} de pregunta ${i+1}`} className={field} maxLength={120} value={option} onChange={e=>{const options=[...q.options] as typeof q.options; options[j]=e.target.value; update({...play,trivia:{...play.trivia,questions:play.trivia.questions.map((x,k)=>k===i?{...x,options,correctConfirmed:false}:x)}});}}/>
        </div>)}
      </fieldset>)}
    </Section>
    <Section title="El gran dilema" detail={`${play.dilemma.items.length} preguntas · dos opciones`} icon={<Scale size={21}/> }>
      {play.dilemma.items.map((d,i)=> <fieldset key={`${d.id}-${i}`} disabled={disabled} className="space-y-3 rounded-xl border border-[#E8E0D2] p-4">
        <legend className="px-2 text-sm font-semibold">Dilema {i+1}</legend>
        <label className="block space-y-1 text-sm font-medium">Pregunta<input className={field} maxLength={220} value={d.prompt} onChange={e=>update({...play,dilemma:{...play.dilemma,items:play.dilemma.items.map((x,j)=>j===i?{...x,prompt:e.target.value,officialConfirmed:false}:x)}})}/></label>
        <p className="text-sm text-[#525B52]">Marca tu respuesta oficial.</p>
        {(['optionALabel','optionBLabel'] as const).map((key,j)=><div key={key} className="flex items-center gap-3">
          <input type="radio" aria-label={`Respuesta oficial ${j+1} de dilema ${i+1}`} name={`dilema-${i}`} className="h-5 w-5 shrink-0 accent-[#193B32]" checked={d.officialConfirmed===true && d.officialIndex===j} onChange={()=>update({...play,dilemma:{...play.dilemma,items:play.dilemma.items.map((x,k)=>k===i?{...x,officialIndex:j as 0|1,officialConfirmed:true}:x)}})}/>
          <input aria-label={`Opción ${j+1} de dilema ${i+1}`} className={field} maxLength={90} value={d[key]} onChange={e=>update({...play,dilemma:{...play.dilemma,items:play.dilemma.items.map((x,k)=>k===i?{...x,[key]:e.target.value,officialConfirmed:false}:x)}})}/>
        </div>)}
      </fieldset>)}
    </Section>
    <Section title="Cuatro momentos" detail="Desafíos fotográficos preparados por Aurevia" icon={<Camera size={21}/> }>
      {play.fourMoments.missions.map(m=><div key={m.key} className="rounded-xl bg-[#F7F4ED] p-4"><h3 className="font-semibold">{m.title}</h3><p className="mt-1 text-sm text-[#525B52]">{m.description}</p></div>)}
    </Section>
    <Section title="El mensaje secreto" detail="Una frase especial para tus invitados" icon={<Mail size={21}/> }>
      <fieldset disabled={disabled} className="space-y-3">
        <label className="block space-y-1 text-sm font-medium">Tu mensaje<textarea rows={3} maxLength={160} className={field} value={play.secretMessage.phrase} onChange={e=>update({...play,secretMessage:{...play.secretMessage,phrase:e.target.value,scrambledTokens:undefined}})}/></label>
        <label className="block space-y-1 text-sm font-medium">Firma<input className={field} maxLength={90} value={play.secretMessage.signature} onChange={e=>update({...play,secretMessage:{...play.secretMessage,signature:e.target.value}})}/></label>
      </fieldset>
    </Section>
    {!locked && <div className="rounded-2xl border border-[#DFD4C1] bg-white p-4">
      {!ready && <p className="mb-3 text-sm text-[#725523]">Completa las preguntas y dilemas, marca sus respuestas correctas y escribe un mensaje de 2 a 18 palabras con su firma. Evita opciones repetidas.</p>}
      <button type="button" disabled={disabled || !isDirty || !ready} onClick={()=>void save()} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#193B32] px-4 py-4 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"><Save size={18}/>{isSaving?'Guardando…':'Guardar mis juegos'}</button>
      {message && <p role={message.error?'alert':'status'} className={`mt-3 text-sm ${message.error?'text-red-800':'text-[#193B32]'}`}>{message.text}</p>}
    </div>}
  </div>;
}
