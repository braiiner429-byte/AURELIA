import { useState } from 'react';
import { resetDemoRsvp, useDemoRsvp } from '../demoRsvp';

export function DemoRsvpHost({ scope }: { scope: string }) {
  const response = useDemoRsvp(scope);
  const [error, setError] = useState(false);
  const attending = response?.decision === 'confirmed';

  return (
    <details className="mx-auto my-3 w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-[#D9C8B3] bg-[#FFFDFA] px-4 py-3 text-[#342D27]">
      <summary className="cursor-pointer text-sm font-semibold">Vista del anfitrión · Simulación</summary>
      {response ? (
        <div className="mt-3 space-y-1 text-sm">
          <p className="font-semibold">{response.name} · {attending ? 'Sí asistirá' : 'No asistirá'}</p>
          {attending && response.companions.length > 0 && <p>Acompañantes: {response.companions.join(', ')}</p>}
          <p>Total de asistentes: {attending ? response.companions.length + 1 : 0}</p>
          <p>Fecha de respuesta: <time dateTime={response.submitted_at}>{new Date(response.submitted_at).toLocaleString('es-CO')}</time></p>
          <button type="button" className="min-h-11 font-semibold underline" onClick={() => {
            try {
              resetDemoRsvp(scope);
              setError(false);
            } catch {
              setError(true);
            }
          }}>Reiniciar demostración</button>
          {error && <p role="alert">El navegador no permitió reiniciar la simulación.</p>}
        </div>
      ) : <p className="mt-3 text-sm text-[#68574A]">Todavía no hay una respuesta simulada.</p>}
    </details>
  );
}
