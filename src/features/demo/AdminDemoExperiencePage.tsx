import { useQuery } from '@tanstack/react-query';
import { ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { getEventById } from '@/features/events/api/eventsApi';
import { getEventDashboardStats } from '@/features/guests/api/guestsApi';
import { getLiveProgramState } from '@/features/live/api/liveApi';
import { getSupabaseClient } from '@/lib/supabase';

const EVENT_ID = 'd30a0000-2026-4a30-8e30-000000000030';
const EVENT_SLUG = 'valeria-alejandro-demo-30';

type DemoMetrics = {
  guests: Awaited<ReturnType<typeof getEventDashboardStats>>;
  approvedPhotos: number;
  approvedDedications: number;
  play: { participants: number; completed: number; awardEnabled: boolean } | null;
  live: Awaited<ReturnType<typeof getLiveProgramState>>;
};

async function readMetrics(): Promise<DemoMetrics> {
  const client = getSupabaseClient();
  const [guests, photos, dedications, playResult, live] = await Promise.all([
    getEventDashboardStats(EVENT_ID),
    client.from('media').select('id', { count: 'exact', head: true })
      .eq('event_id', EVENT_ID).eq('moderation_status', 'approved')
      .eq('consent_accepted', true).eq('allow_big_screen', true),
    client.from('messages').select('id', { count: 'exact', head: true })
      .eq('event_id', EVENT_ID).eq('moderation_status', 'approved'),
    client.rpc('play_individual_public_summary', { p_event_id: EVENT_ID }),
    getLiveProgramState(EVENT_ID),
  ]);
  if (photos.error) throw photos.error;
  if (dedications.error) throw dedications.error;
  if (playResult.error) throw playResult.error;
  const summary = playResult.data as DemoMetrics['play'];
  return {
    guests, approvedPhotos: photos.count ?? 0, approvedDedications: dedications.count ?? 0,
    play: summary, live,
  };
}

const moduleLinks = [
  ['Invitación', `/e/${EVENT_SLUG}`],
  ['Guest · recepción', `/admin/events/${EVENT_ID}/checkin`],
  ['Social · galería', `/social/${EVENT_SLUG}`],
  ['Play · experiencia', `/play/${EVENT_SLUG}/individual`],
  ['Live · pantalla', `/live/${EVENT_SLUG}`],
  ['Studio · evento', `/admin/events/${EVENT_ID}`],
  ['Mi celebración', `/mi-celebracion/${EVENT_SLUG}`],
] as const;

export function AdminDemoExperiencePage() {
  const eventQuery = useQuery({
    queryKey: ['demo-experience-event', EVENT_ID],
    queryFn: () => getEventById(EVENT_ID),
    staleTime: 15_000,
  });
  const metricsQuery = useQuery({
    queryKey: ['demo-experience-metrics', EVENT_ID],
    queryFn: readMetrics,
    refetchInterval: 15_000,
    enabled: eventQuery.data?.is_test_data === true && eventQuery.data.slug === EVENT_SLUG,
  });

  const event = eventQuery.data;
  const validTest = event?.id === EVENT_ID && event.slug === EVENT_SLUG && event.is_test_data;
  const cards: Array<[string, string]> = [
    ['Invitados', metricsQuery.data ? `${metricsQuery.data.guests.totalRegisteredGuests} / 30` : '—'],
    ['Confirmados', metricsQuery.data ? String(metricsQuery.data.guests.confirmedPeople) : '—'],
    ['Llegadas', metricsQuery.data ? String(metricsQuery.data.guests.checkedInPeople) : '—'],
    ['Fotos autorizadas', metricsQuery.data ? String(metricsQuery.data.approvedPhotos) : '—'],
    ['Dedicatorias aprobadas', metricsQuery.data ? String(metricsQuery.data.approvedDedications) : '—'],
    ['Play · participantes', metricsQuery.data?.play ? String(metricsQuery.data.play.participants) : '—'],
    ['Play · completaron', metricsQuery.data?.play ? String(metricsQuery.data.play.completed) : '—'],
    ['Premio configurado', metricsQuery.data?.play ? (metricsQuery.data.play.awardEnabled ? 'Sí' : 'No') : '—'],
  ];

  return <AdminLayout>
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">Centro de demostración · TEST</p>
          <h1 className="mt-2 font-display text-3xl text-emeraldDeep">Valeria &amp; Alejandro</h1>
          <p className="mt-1 text-sm text-graphite/65">30 invitados · 5 mesas · los indicadores consultan registros reales de aurevia-dev.</p>
        </div>
        <button type="button" onClick={() => void metricsQuery.refetch()} className="inline-flex items-center gap-2 rounded-full border border-champagne/50 px-4 py-2 text-sm text-emeraldDeep">
          <RefreshCw size={15} className={metricsQuery.isFetching ? 'animate-spin' : ''} /> Actualizar datos
        </button>
      </div>

      {eventQuery.isLoading ? <p className="mt-8">Consultando celebración…</p> : !validTest ? <div role="alert" className="mt-8 rounded-2xl border border-red-300 bg-red-50 p-5 text-red-900">El evento TEST esperado no está disponible para esta cuenta en el entorno conectado. No se habilitaron acciones.</div> : <>
        <section className="mt-7 rounded-2xl border border-champagne/35 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">TEST</span>
            <span className="text-sm">Estado: <strong>{event.status}</strong></span>
            <span className="text-sm">Publicación: <strong>{event.published_config ? 'configuración publicada' : 'pendiente de publicar'}</strong></span>
            <span className="text-sm">Play: <strong>{event.enabled_modules.games ? 'activo' : 'inactivo'}</strong></span>
            <span className="text-sm">Social: <strong>{event.enabled_modules.gallery ? 'activo' : 'inactivo'}</strong></span>
            <span className="text-sm">Live: <strong>{event.enabled_modules.big_screen ? 'activo' : 'inactivo'}</strong></span>
          </div>
          {!event.published_config && <p className="mt-3 text-sm text-amber-900">Publica el borrador desde Studio con la acción oficial antes de probar las rutas públicas.</p>}
        </section>

        {metricsQuery.error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">No se pudieron leer todos los indicadores: {metricsQuery.error instanceof Error ? metricsQuery.error.message : 'error de consulta'}.</p>}
        <section aria-label="Actividad real" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {cards.map(([label, value]) => <article key={label} className="rounded-2xl border border-champagne/30 bg-white p-4"><p className="text-xs text-graphite/60">{label}</p><p className="mt-2 text-2xl font-semibold text-emeraldDeep">{value}</p></article>)}
        </section>

        <section className="mt-8">
          <h2 className="font-display text-2xl text-emeraldDeep">Accesos de la celebración</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {moduleLinks.map(([label, href]) => <Link key={href} to={href} className="flex items-center justify-between rounded-xl border border-champagne/35 bg-white px-4 py-4 text-sm font-medium text-emeraldDeep hover:border-champagne"><span>{label}</span><ExternalLink size={16} /></Link>)}
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-emeraldDeep/15 bg-emeraldDeep/[0.03] p-5">
          <div className="flex gap-3"><ShieldCheck className="mt-0.5 text-emeraldDeep" size={19} /><div><h2 className="font-semibold text-emeraldDeep">Simulación progresiva</h2><p className="mt-1 text-sm leading-6 text-graphite/75">El proyecto aún no tiene una función de servidor que cree identidades sintéticas, ejecute RSVP/check-in, ingrese medios moderables y avance respuestas por las RPC oficiales con una etiqueta de ejecución reiniciable. Por seguridad, esta pantalla no simula esas escrituras ni altera cifras. El recorrido manual y la proyección pueden abrirse desde los accesos anteriores; para habilitar el botón de simulación integral hace falta una migración TEST-only con limpieza por run_id y pruebas de reversión.</p></div></div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to={`/admin/events/${EVENT_ID}`} className="rounded-full bg-emeraldDeep px-4 py-2 text-sm font-semibold text-white">Abrir Studio</Link>
            <Link to={`/admin/events/${EVENT_ID}/live`} className="rounded-full border border-emeraldDeep/20 px-4 py-2 text-sm font-semibold text-emeraldDeep">Vista previa de Live</Link>
          </div>
        </section>
      </>}
    </main>
  </AdminLayout>;
}
