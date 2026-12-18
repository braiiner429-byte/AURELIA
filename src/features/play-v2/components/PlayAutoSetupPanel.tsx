import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

type Timeline = { phase: 'unscheduled' | 'waiting' | 'trivia' | 'dilemma' | 'photos' | 'secret' | 'final'; server_now: string; next_at: string | null };
type TriviaPreview = { stage: 'intro' | 'question' | 'reveal' | 'complete' | 'invalid'; number?: number; total?: number; prompt?: string; options?: string[]; correct_index?: number | null; ends_at?: string };
type Info = { trivia_preview?: TriviaPreview | null; timeline?: Timeline | null; eligible: boolean; enabled: boolean; editable: boolean; reason: string | null; start_at: string | null; session_status: string | null };
const games = ['¿Cuánto me conoces?', 'El gran dilema', 'Cuatro momentos', 'El mensaje secreto', 'Gran final'];
const format = (date: Date) => date.toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'short', timeStyle: 'short' });
export function PlayAutoSetupPanel({ slug, isDirty }: { slug: string; isDirty: boolean }) {
  const { user, isAdminAuthorized, isLoading } = useAuth();
  const [start, setStart] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const q = useQuery({ queryKey: ['play-auto-setup', user?.id, slug], enabled: isSupabaseConfigured && !isLoading && isAdminAuthorized && !!slug, retry: false,
    queryFn: async (): Promise<Info> => {
      const { data, error } = await getSupabaseClient().rpc('get_admin_play_auto_setup', { p_slug: slug });
      if (error) throw new Error(error.message);
      if (!data || typeof data !== 'object') throw new Error('Estado no disponible');
      return data as Info;
    }, refetchOnWindowFocus: true, refetchInterval: showPreview ? 1000 : 5000 });
  const trivia = q.data?.trivia_preview;
  const remaining = trivia?.ends_at && q.data?.timeline ? Math.max(0, Math.ceil((Date.parse(trivia.ends_at)-Date.parse(q.data.timeline.server_now))/1000)) : null;
  const proposed = start ? new Date(`${start}:00-05:00`) : null;
  const valid = !!proposed && Number.isFinite(proposed.getTime()) && proposed.getTime() > Date.now();
  const stored = q.data?.start_at ? new Date(q.data.start_at) : null;
  const preview = proposed && Number.isFinite(proposed.getTime()) ? proposed : stored;
  async function save(enabled: boolean) {
    if (busy || q.isFetching || q.isError || !q.data || (enabled && (!q.data.eligible || isDirty || !valid || !proposed))) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await getSupabaseClient().rpc('set_admin_play_auto_setup', { p_slug: slug, p_enabled: enabled, p_start_at: enabled && proposed ? proposed.toISOString() : null });
      if (error) throw new Error(error.message);
      const result = await q.refetch();
      if (result.isError) throw new Error('Cambio enviado; no se pudo verificar el nuevo estado. Actualiza el panel.');
      setStart(''); setMessage(enabled ? 'Horario guardado. El cliente autorizado puede editar antes de la hora indicada.' : 'Permiso de edición retirado.');
    } catch (e) { setMessage(e instanceof Error ? e.message : 'No se pudo guardar.'); } finally { setBusy(false); }
  }
  if (!isAdminAuthorized || isLoading || !isSupabaseConfigured) return null;
  return <section className="space-y-4 rounded-3xl border border-[#D8C9AD] bg-[#FAF8F3] p-5 text-[#193B32] sm:p-7">
    <p className="text-xs font-semibold uppercase tracking-widest text-[#826735]">Aurevia Play Auto · Prueba privada</p>
    <h3 className="font-serif text-2xl font-semibold">Prepara los juegos</h3>
    <p className="text-sm text-[#4B514C]">Autoriza al cliente a editar preguntas y respuestas. El guardado se bloquea a la hora programada. Consulta el horario oficial y prueba la secuencia automática privada. La participación real aún no está disponible.</p>
    <button type="button" disabled={busy || q.isFetching} onClick={()=>void q.refetch()} className="rounded-full border border-[#B99A61] bg-white px-4 py-2 text-sm disabled:opacity-50">Actualizar estado</button>
    {q.isLoading && <p>Consultando permiso…</p>}
    {q.isError && <p role="alert" className="text-sm text-red-800">{q.error instanceof Error ? q.error.message : 'No se pudo consultar el permiso.'}</p>}
    {q.data && !q.isError && <>
      <p className="rounded-xl bg-white p-3 text-sm">Edición: <strong>{q.data.editable ? 'Permitida' : 'Bloqueada'}</strong>{stored && ` · Horario guardado: ${format(stored)}`}</p>
      {q.data.reason && <p className="text-sm text-[#725523]">{q.data.reason}</p>}
      {isDirty && <p className="text-sm text-[#725523]">Guarda primero el borrador de Studio.</p>}
      <label className="block text-sm font-semibold">Fecha y hora de inicio (Colombia, UTC−5)
        <input type="datetime-local" step={60} value={start} onChange={e=>setStart(e.target.value)} disabled={!q.data.eligible || busy || isDirty} className="mt-2 block w-full rounded-xl border border-[#D8C9AD] bg-white p-3 text-base disabled:opacity-50" />
      </label>
      {preview && <div className="space-y-2 rounded-xl bg-white p-4"><p className="text-sm font-semibold">Horario previsto · secuencia privada</p>{games.map((name,i)=><div key={name} className="flex flex-wrap justify-between gap-2 text-sm"><span>{name}</span><span>{format(new Date(preview.getTime()+i*45*60000))}</span></div>)}</div>}
      <div className="flex flex-wrap gap-3"><button type="button" disabled={!q.data.eligible || !valid || isDirty || busy || q.isFetching} onClick={()=>void save(true)} className="rounded-xl bg-[#193B32] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{q.data.enabled ? 'Actualizar horario' : 'Autorizar edición de prueba'}</button>
      {q.data.enabled && <button type="button" disabled={busy || q.isFetching} onClick={()=>void save(false)} className="rounded-xl border border-[#B99A61] bg-white px-4 py-3 text-sm disabled:opacity-50">Retirar permiso</button>}</div>
      {q.data.timeline && <div className="space-y-3 rounded-2xl border border-[#D8C9AD] bg-white p-4">
        <h4 className="font-semibold">Secuencia oficial de prueba</h4>
        <p className="text-sm">Hora del servidor: {format(new Date(q.data.timeline.server_now))}</p>
        <button type="button" onClick={()=>setShowPreview(v=>!v)} className="rounded-xl bg-[#193B32] px-4 py-3 text-sm font-semibold text-white">{showPreview ? 'Cerrar vista de pantalla' : 'Ver pantalla automática de prueba'}</button>
        {showPreview && <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-xl bg-[#193B32] p-5 text-center text-white" aria-live="polite">
          <p className="text-xs uppercase tracking-widest text-[#E1C58D]">Aurevia Play · vista privada</p>
          <h4 className="font-serif text-3xl">{({unscheduled:'Sin horario',waiting:'La diversión está por comenzar',trivia:games[0],dilemma:games[1],photos:games[2],secret:games[3],final:games[4]})[q.data.timeline.phase]}</h4>
          {q.data.timeline.next_at && <p className="text-sm">Próxima etapa: {format(new Date(q.data.timeline.next_at))}</p>}
          {q.data.timeline.phase === 'trivia' && trivia && <div key={`${trivia.stage}-${trivia.number ?? 0}`} className="w-full max-w-3xl space-y-3 motion-safe:animate-[fadeIn_300ms_ease-out]">
            {trivia.stage === 'intro' && <p className="font-serif text-xl">Capítulo I · Prepárate para responder</p>}
            {(trivia.stage === 'question' || trivia.stage === 'reveal') && <>
              <p className="text-xs uppercase tracking-widest text-[#E1C58D]">Pregunta {trivia.number} de {trivia.total}</p>
              <p className="font-serif text-xl sm:text-3xl">{trivia.prompt}</p>
              <div className="grid grid-cols-2 gap-2">{trivia.options?.map((option,i)=><div key={i} className={`rounded-xl border p-3 text-sm sm:text-lg ${trivia.stage === 'reveal' && trivia.correct_index === i ? 'border-[#E1C58D] bg-[#E1C58D] text-[#193B32] font-semibold' : 'border-white/30 bg-white/10'}`}>{String.fromCharCode(65+i)}. {option}{trivia.stage === 'reveal' && trivia.correct_index === i ? ' · Correcta' : ''}</div>)}</div>
            </>}
            {trivia.stage === 'complete' && <p className="font-serif text-xl">Trivia finalizada · Próximamente, el gran dilema</p>}
            {trivia.stage === 'invalid' && <p role="alert">Configura diez preguntas válidas antes de la prueba.</p>}
            {remaining !== null && trivia.stage !== 'complete' && <p className="text-2xl font-semibold tabular-nums text-[#E1C58D]">{remaining} s</p>}
          </div>}
          {q.data.timeline.phase === 'trivia' && !trivia && <p role="status" className="text-sm">El servidor no entregó la secuencia Trivia. Comprueba la instalación SQL de Fase 2C.</p>}
          <p className="text-xs text-[#E1C58D]">Ensayo privado · No acepta respuestas ni asigna puntos</p>
        </div>}
        <p className="text-xs">Actualización cada segundo durante la vista de prueba. No inicia sesiones ni acepta respuestas.</p>
      </div>}
      <p className="text-xs text-[#4B514C]">Solo eventos marcados como prueba, en borrador y nunca publicados. Autoriza también el correo del cliente en Entrega.</p>
    </>}
    <QuickRehearsal key={`${user?.id}-${slug}`} />
    {message && <p role="status" className="rounded-xl bg-white p-3 text-sm">{message}</p>}
  </section>;
}


// Ensayo visual aislado: no ejecuta RPC, no guarda respuestas ni altera la sesión.
const rehearsalStages = [
  { at: 0, title: 'La diversión está por comenzar', detail: 'Bienvenida a tu celebración' },
  { at: 15, title: '¿Cuánto me conoces?', detail: 'Capítulo I · Trivia' },
  { at: 75, title: 'El gran dilema', detail: 'Capítulo II · Dos opciones' },
  { at: 135, title: 'Cuatro momentos', detail: 'Capítulo III · Recuerdos' },
  { at: 195, title: 'El mensaje secreto', detail: 'Capítulo IV · Descubre la frase' },
  { at: 255, title: 'Gran final', detail: 'Premiación ilustrativa' },
  { at: 300, title: 'Gracias por celebrar', detail: 'Ensayo terminado' },
];
const demoQuestions = [
  { prompt: '¿Cuál es mi comida favorita?', options: ['Pizza', 'Pasta', 'Hamburguesa', 'Ensalada'], correct: 0 },
  { prompt: '¿Qué plan prefiero?', options: ['Cine', 'Viajar', 'Cocinar', 'Leer'], correct: 1 },
  { prompt: '¿Qué música disfruto más?', options: ['Jazz', 'Rock', 'Salsa', 'Pop'], correct: 2 },
];
function QuickRehearsal() {
  const [opened, setOpened] = useState(false);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (anchor === null || !opened) return;
    const update = () => {
      const value = Math.min(300, Math.max(0, Math.floor((performance.now()-anchor)/1000)));
      setElapsed(value);
      if (value === 300) setAnchor(null);
    };
    update();
    const timer = window.setInterval(update, 200);
    return () => window.clearInterval(timer);
  }, [anchor, opened]);
  const index = rehearsalStages.reduce((last, item, i) => elapsed >= item.at ? i : last, 0);
  const stage = rehearsalStages[index];
  const offset = elapsed-stage.at;
  const question = demoQuestions[Math.min(2, Math.floor(offset/20))];
  const reveal = offset%20 >= 15;
  const seek = (seconds: number) => { setElapsed(seconds); if (anchor !== null) setAnchor(performance.now()-seconds*1000); };
  const start = () => { setOpened(true); setElapsed(0); setAnchor(performance.now()); };
  const clock = (seconds: number) => `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  return <section className="space-y-4 rounded-2xl border border-[#D8C9AD] bg-white p-4">
    <h4 className="font-serif text-xl font-semibold">Ensayo rápido · 5 minutos</h4>
    <p className="text-sm">Simulación audiovisual local con ejemplos ficticios. No cambia el horario oficial, permisos, respuestas ni puntuaciones.</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={start} className="rounded-xl bg-[#193B32] px-4 py-3 text-sm font-semibold text-white">{opened?'Reiniciar ensayo':'Iniciar ensayo automático'}</button>
      {opened && <button type="button" onClick={()=>{setAnchor(null);setOpened(false);}} className="rounded-xl border px-4 py-3 text-sm">Cerrar ensayo</button>}
    </div>
    {opened && <>
      <div className="flex flex-wrap gap-2">
        {rehearsalStages.map((item,i)=><button type="button" key={item.at} onClick={()=>seek(item.at)} className={`rounded-full border px-3 py-2 text-xs ${index===i?'bg-[#193B32] text-white':'bg-white'}`}>{item.title}</button>)}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{clock(elapsed)} / 5:00</span><button type="button" className="rounded-lg border px-3 py-2" disabled={elapsed===300} onClick={()=>anchor===null?setAnchor(performance.now()-elapsed*1000):setAnchor(null)}>{anchor===null?'Continuar':'Pausar ensayo'}</button></div>
      <input type="range" min={0} max={300} value={elapsed} onChange={e=>seek(Number(e.target.value))} aria-label="Avanzar en el ensayo" className="w-full accent-[#193B32]" />
      <div className="relative flex min-h-[340px] flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl bg-[#193B32] p-6 text-center text-white sm:aspect-video">
        <p className="text-xs uppercase tracking-[.25em] text-[#E1C58D]">Aurevia Play · Ensayo visual</p>
        <div key={index} className="w-full space-y-4 motion-safe:animate-[aureviaRehearsal_600ms_ease-out]">
          <p className="text-xs uppercase tracking-widest text-[#E1C58D]">{stage.detail}</p>
          <h5 className="font-serif text-3xl sm:text-4xl">{stage.title}</h5>
          {index===1 && <><p className="font-serif text-xl">{question.prompt}</p><div className="grid grid-cols-2 gap-2">{question.options.map((option,i)=><div key={i} className={`rounded-xl border p-3 ${reveal&&i===question.correct?'bg-[#E1C58D] text-[#193B32]':'border-white/30 bg-white/10'}`}>{option}{reveal&&i===question.correct?' · Correcta':''}</div>)}</div><p className="text-[#E1C58D]">{reveal?'Revelación de respuesta':`${15-offset%20} s`}</p></>}
          {index===2 && <><p className="font-serif text-xl">¿Playa o montaña?</p><div className="grid grid-cols-2 gap-3">{['Playa','Montaña'].map((option,i)=><div key={option} className={`rounded-xl border p-5 ${offset>=30&&i===0?'bg-[#E1C58D] text-[#193B32]':'border-white/30'}`}>{option}</div>)}</div><p>{offset>=30?'Respuesta oficial de ejemplo: Playa':'Elige tu opción'}</p></>}
          {index===3 && <div className="grid grid-cols-2 gap-3">{['Bienvenida','Con los amigos','Recuerdo especial','Hora loca'].map((name,i)=><div key={name} className="rounded-xl border border-[#E1C58D]/50 p-4">{i+1}. {name}</div>)}</div>}
          {index===4 && <p className="font-serif text-2xl text-[#E1C58D]">{offset<30?'celebrar · por · Gracias · nosotros · con':'Gracias por celebrar con nosotros'}</p>}
          {index===5 && <div className="flex items-end justify-center gap-3">{[2,1,3].map(place=><div key={place} className={`flex w-24 flex-col justify-center rounded-t-xl bg-[#E1C58D] text-[#193B32] ${place===1?'h-28':place===2?'h-20':'h-16'}`}><strong className="text-2xl">{place}</strong><span className="text-xs">Ejemplo</span></div>)}</div>}
          {index===6 && <p>El recorrido de demostración ha finalizado.</p>}
        </div>
        <style>{'@keyframes aureviaRehearsal { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }'}</style>
        <p className="text-xs text-[#E1C58D]">Datos ficticios · Sin participación real</p>
      </div>
    </>}
  </section>;
}
