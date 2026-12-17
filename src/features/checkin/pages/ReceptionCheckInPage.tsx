import { Link, useParams } from 'react-router-dom';
import { getEventDirectorReturnPath } from '@/features/events/pages/EventDirectorPage';
import { useQuery } from '@tanstack/react-query';
import { getEventById } from '@/features/events/api/eventsApi';
import { CheckInTab } from '@/features/checkin/components/CheckInTab';

export function ReceptionCheckInPage() {
  const { eventId } = useParams<{ eventId: string }>();

  const { data: event, isLoading, error } = useQuery({
    queryKey: ['events', 'detail', eventId],
    queryFn: () => getEventById(eventId!),
    enabled: Boolean(eventId),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory-soft text-sm text-graphite/60">
        Cargando consola de recepción...
      </div>
    );
  }

  if (error || !event || !eventId) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm text-red-700">No fue posible abrir la consola de recepción del evento.</p>
        <Link
          to="/admin"
          className="mt-4 inline-block rounded-full bg-emeraldDeep px-5 py-2 text-xs font-medium text-white"
        >
          Volver al dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory-soft text-graphite">
      <header className="border-b border-graphite/10 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-champagne-dark">
              AUREVIA · MODO RECEPCIÓN
            </p>
            <h1 className="font-serif text-2xl text-emeraldDeep">{event.title}</h1>
          </div>
          <Link
            to={eventId ? getEventDirectorReturnPath(eventId) : '/admin'}
            className="rounded-full border border-graphite/15 px-4 py-2 text-xs font-medium text-graphite hover:bg-ivory-muted"
          >
            ← Volver al Director del Evento
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <CheckInTab eventId={eventId} standalone />
      </main>
    </div>
  );
}
