import { RESTRUCTURED_PLANS } from '@/features/commercial/commercialCatalog';
import type { CommercialRehearsal, LocalManagedEvent } from '@/features/play-v2/localEventStore';

export function CommercialRehearsalPanel({ event, onSave, onCreate }: {
  event: LocalManagedEvent; onSave: (rehearsal: CommercialRehearsal) => void; onCreate: () => void;
}) {
  const rehearsal = event.rehearsal;
  return <section className="space-y-4 rounded-2xl border border-champagne/40 bg-[#FBF6ED] p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-emeraldDeep">Ensayo comercial</h2>
        <p className="text-sm text-graphite-muted">Usa datos ficticios. Los cambios se guardan en este navegador.</p>
      </div>
      <button type="button" className="min-h-10 rounded-full bg-emeraldDeep px-4 text-xs font-bold text-white" onClick={onCreate}>Nuevo ensayo</button>
    </div>
    {rehearsal && <>
      <dl className="grid gap-3 rounded-lg border border-champagne/30 bg-white p-3 text-sm sm:grid-cols-3">
        <div><dt className="font-semibold">Cliente ficticio</dt><dd>{rehearsal.customer}</dd></div>
        <div><dt className="font-semibold">Aliado ficticio</dt><dd>{rehearsal.partner || 'Venta directa'}</dd></div>
        <div><dt className="font-semibold">Plan</dt><dd>{event.planCode === 'standalone_play' ? 'Play independiente' : RESTRUCTURED_PLANS[event.planCode].displayName}</dd></div>
      </dl>
      <label className="block text-sm font-semibold">Aprobación de la invitación
        <select className="ml-2 rounded-lg border border-champagne/45 bg-white px-2 py-2"
          value={rehearsal.approval} onChange={(e) => onSave({ ...rehearsal, approval: e.target.value as CommercialRehearsal['approval'] })}>
          <option value="diseno">En diseño</option><option value="revision">Pendiente de aprobación</option><option value="aprobada">Aprobada</option>
        </select>
      </label>
      <fieldset className="grid gap-2 rounded-lg border border-champagne/40 p-3 text-sm">
        <legend className="px-1 font-semibold">Entregables previstos</legend>
        <label><input type="checkbox" checked={rehearsal.privateFilm} onChange={(e) => onSave({ ...rehearsal, privateFilm: e.target.checked })} /> Película privada para los protagonistas</label>
        <label><input type="checkbox" checked={rehearsal.closingProjection} onChange={(e) => onSave({ ...rehearsal, closingProjection: e.target.checked })} /> Proyección de cierre</label>
        {rehearsal.partner && <>
          <label><input type="checkbox" checked={rehearsal.promotionalConsent}
            onChange={(e) => onSave({ ...rehearsal, promotionalConsent: e.target.checked, partnerFilm: e.target.checked && rehearsal.partnerFilm })} /> Simular autorización de uso publicitario</label>
          <label><input type="checkbox" checked={rehearsal.partnerFilm} disabled={!rehearsal.promotionalConsent}
            onChange={(e) => onSave({ ...rehearsal, partnerFilm: e.target.checked })} /> Video para el aliado</label>
        </>}
      </fieldset>
    </>}
  </section>;
}
