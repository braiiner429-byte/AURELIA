import { useEffect, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import {
  Armchair,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { submitGuestRsvp, submitGuestRsvpDetails } from '@/features/guests/api/guestsApi';
import type { GuestInvitationContext, RsvpOverallStatus } from '@/types/rsvp.types';
import type { InvitationConfig } from '@/types/template.types';

interface EventRSVPProps {
  config: InvitationConfig;
  slug?: string;
  guestToken?: string | null;
  guestContext?: GuestInvitationContext | null;
  tokenError?: string | null;
  onRsvpUpdated?: (next: GuestInvitationContext) => void;
  onOpenDemoRsvp?: () => void;
}

const RSVP_STATUS_TEXT: Record<RsvpOverallStatus, string> = {
  pending: 'Pendiente de confirmación',
  confirmed: 'Asistencia Confirmada',
  partial: 'Confirmación Parcial',
  declined: 'No podrá asistir',
};

export function EventRSVP({
  config,
  slug,
  guestToken,
  guestContext,
  tokenError,
  onRsvpUpdated,
  onOpenDemoRsvp,
}: EventRSVPProps) {
  const [decision, setDecision] = useState<'confirmed' | 'declined'>('confirmed');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newCompanions, setNewCompanions] = useState<
    Array<{ full_name: string; is_minor: boolean; dietary_notes: string }>
  >([]);
  const [dietarySummary, setDietarySummary] = useState('');
  const [allergies, setAllergies] = useState('');
  const [dietaryRestrictions, setDietaryRestrictions] = useState('');
  const [specialMenu, setSpecialMenu] = useState('');
  const [accessibilityNeeds, setAccessibilityNeeds] = useState('');
  const [observations, setObservations] = useState('');
  const [guestMessage, setGuestMessage] = useState('');
  const [dataConsent, setDataConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [passQrUrl, setPassQrUrl] = useState<string>('');
  const [tableQuery, setTableQuery] = useState('');

  useEffect(() => {
    if (!guestContext) return;
    if (guestContext.rsvp?.overall_status === 'declined') {
      setDecision('declined');
    } else {
      setDecision('confirmed');
    }
    const confirmedMembers = guestContext.members
      .filter((m) => m.attendance_status === 'confirmed')
      .map((m) => m.id);
    setSelectedIds(
      confirmedMembers.length > 0
        ? confirmedMembers
        : guestContext.members.map((m) => m.id),
    );
    setDietarySummary(guestContext.rsvp?.dietary_summary ?? '');
    setAllergies(guestContext.rsvp?.allergies ?? '');
    setDietaryRestrictions(guestContext.rsvp?.dietary_restrictions ?? '');
    setSpecialMenu(guestContext.rsvp?.special_menu ?? '');
    setAccessibilityNeeds(guestContext.rsvp?.accessibility_needs ?? '');
    setObservations(guestContext.rsvp?.observations ?? '');
    setGuestMessage(guestContext.rsvp?.guest_message ?? '');
    setDataConsent(Boolean(guestContext.rsvp?.data_consent_accepted));
    setNewCompanions([]);
  }, [guestContext]);

  useEffect(() => {
    if (!slug || !guestToken || !guestContext) return;
    const passUrl = `${window.location.origin}/${slug}?t=${guestToken}`;
    QRCode.toDataURL(passUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#14261F', light: '#FAF7F2' },
    })
      .then((u) => setPassQrUrl(u))
      .catch(() => undefined);
  }, [slug, guestToken, guestContext]);

  if (tokenError) {
    return (
      <section
        id="aurevia-rsvp-section"
        className={`mx-4 my-4 rounded-2xl border p-6 text-center shadow-sm anim-${config.animationStyle}`}
        style={{
          backgroundColor: 'var(--ev-surface)',
          borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
        }}
      >
        <CalendarCheck className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent)' }} />
        <h2
          className="text-2xl font-bold"
          style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
        >
          Confirmación de Asistencia
        </h2>
        <div className="mt-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {tokenError}
        </div>
      </section>
    );
  }

  if (!guestContext || !guestToken || !slug) {
    return (
      <section
        id="aurevia-rsvp-section"
        className={`mx-4 my-4 rounded-2xl border p-6 text-center shadow-sm anim-${config.animationStyle}`}
        style={{
          backgroundColor: 'var(--ev-surface)',
          borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
        }}
      >
        <CalendarCheck className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent)' }} />
        <p
          className="text-[10px] font-bold uppercase tracking-[0.25em]"
          style={{ color: 'var(--ev-accent)' }}
        >
          RSVP Privado
        </p>
        <h2
          className="mt-1 text-2xl font-bold"
          style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
        >
          Confirmación &amp; Mesa Asignada
        </h2>
        <p className="mt-2 text-xs leading-relaxed opacity-80">
          Para confirmar tus cupos o consultar tu mesa asignada, abre tu enlace personalizado enviado por los anfitriones.
        </p>
        {onOpenDemoRsvp && (
          <button
            type="button"
            onClick={onOpenDemoRsvp}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition hover:opacity-90"
            style={{
              backgroundColor: 'var(--ev-accent)',
              color: '#14261F',
            }}
          >
            Probar confirmación de asistencia →
          </button>
        )}
      </section>
    );
  }

  const quota = guestContext.group.authorized_quota;
  const totalSelected = decision === 'declined' ? 0 : selectedIds.length + newCompanions.length;
  const remainingSlots = Math.max(0, quota - (selectedIds.length + newCompanions.length));

  function toggleMember(id: string) {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((x) => x !== id));
    } else if (selectedIds.length + newCompanions.length < quota) {
      setSelectedIds([...selectedIds, id]);
    }
  }

  function addCompanionSlot() {
    if (remainingSlots <= 0) return;
    setNewCompanions([
      ...newCompanions,
      { full_name: '', is_minor: false, dietary_notes: '' },
    ]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitMsg(null);

    if (guestContext?.deadline_passed) {
      setSubmitMsg({ tone: 'err', text: 'La fecha límite de confirmación ha vencido.' });
      return;
    }

    if (!dataConsent) {
      setSubmitMsg({
        tone: 'err',
        text: 'Debes aceptar la autorización de tratamiento de datos para guardar tu respuesta.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await submitGuestRsvp({
        slug: slug!,
        token: guestToken!,
        decision,
        attendingMemberIds: decision === 'confirmed' ? selectedIds : [],
        newCompanions: decision === 'confirmed' ? newCompanions : [],
        dietarySummary: dietarySummary || dietaryRestrictions || allergies,
        guestMessage,
        dataConsent,
      });
      await submitGuestRsvpDetails({
        slug: slug!,
        token: guestToken!,
        allergies,
        dietaryRestrictions,
        specialMenu,
        accessibilityNeeds,
        observations,
      }).catch(() => undefined);
      onRsvpUpdated?.({
        ...updated,
        rsvp: updated.rsvp
          ? {
              ...updated.rsvp,
              allergies,
              dietary_restrictions: dietaryRestrictions,
              special_menu: specialMenu,
              accessibility_needs: accessibilityNeeds,
              observations,
            }
          : null,
      });
      setNewCompanions([]);
      setSubmitMsg({
        tone: 'ok',
        text: 'Tu confirmación ha sido guardada en AUREVIA. Puedes modificarla hasta la fecha límite.',
      });
    } catch (err) {
      setSubmitMsg({
        tone: 'err',
        text: err instanceof Error ? err.message : 'No fue posible registrar tu confirmación.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const assignedMembers = guestContext.members.filter((m) =>
    tableQuery.trim() === ''
      ? true
      : m.full_name.toLowerCase().includes(tableQuery.trim().toLowerCase()),
  );

  const currentStatus = guestContext.rsvp?.overall_status ?? 'pending';

  return (
    <div className="space-y-4">
      {/* BLOQUE RSVP */}
      <section
        id="aurevia-rsvp-section"
        className={`mx-4 my-4 rounded-2xl border p-6 shadow-sm anim-${config.animationStyle}`}
        style={{
          backgroundColor: 'var(--ev-surface)',
          borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
        }}
      >
        <div className="text-center">
          <CalendarCheck className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent)' }} />
          <p
            className="text-[10px] font-bold uppercase tracking-[0.25em]"
            style={{ color: 'var(--ev-accent)' }}
          >
            Invitación Personalizada · {quota} {quota === 1 ? 'Cupo' : 'Cupos'}
          </p>
          <h2
            className="mt-1 text-2xl font-bold"
            style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
          >
            {guestContext.group.group_name}
          </h2>

          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold"
            style={{
              borderColor: 'var(--ev-accent)',
              backgroundColor: 'var(--ev-bg)',
            }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--ev-accent)' }} />
            <span>{RSVP_STATUS_TEXT[currentStatus]}</span>
          </div>

          {guestContext.rsvp_deadline && (
            <p className="mt-2 flex items-center justify-center gap-1 text-[11px] opacity-75">
              <Clock className="h-3 w-3" />
              {guestContext.deadline_passed
                ? 'Plazo de confirmación cerrado'
                : `Confirmar antes del ${new Date(guestContext.rsvp_deadline).toLocaleDateString('es-ES', {
                    dateStyle: 'long',
                  })}`}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-left">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={guestContext.deadline_passed}
              onClick={() => setDecision('confirmed')}
              className="rounded-xl border px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition disabled:opacity-50"
              style={{
                backgroundColor: decision === 'confirmed' ? 'var(--ev-primary)' : 'var(--ev-bg)',
                borderColor: 'var(--ev-accent)',
                color:
                  decision === 'confirmed'
                    ? config.templateId === 'golden_night'
                      ? '#0C0E12'
                      : '#FAF7F2'
                    : 'var(--ev-text)',
              }}
            >
              ✓ Sí Asistiremos
            </button>
            <button
              type="button"
              disabled={guestContext.deadline_passed}
              onClick={() => setDecision('declined')}
              className="rounded-xl border px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition disabled:opacity-50"
              style={{
                backgroundColor: decision === 'declined' ? 'var(--ev-primary)' : 'var(--ev-bg)',
                borderColor: 'var(--ev-accent)',
                color:
                  decision === 'declined'
                    ? config.templateId === 'golden_night'
                      ? '#0C0E12'
                      : '#FAF7F2'
                    : 'var(--ev-text)',
              }}
            >
              ✕ No Podremos Ir
            </button>
          </div>

          {decision === 'confirmed' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider opacity-85">
                  Selecciona asistentes ({totalSelected}/{quota} cupos)
                </p>
                {remainingSlots > 0 && !guestContext.deadline_passed && (
                  <button
                    type="button"
                    onClick={addCompanionSlot}
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase"
                    style={{ borderColor: 'var(--ev-accent)' }}
                  >
                    <Plus className="h-3 w-3" /> Añadir Acompañante
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {guestContext.members.map((m) => {
                  const checked = selectedIds.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className="flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
                      style={{
                        backgroundColor: 'var(--ev-bg)',
                        borderColor: checked
                          ? 'var(--ev-accent)'
                          : 'color-mix(in srgb, var(--ev-accent) 25%, transparent)',
                      }}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          disabled={guestContext.deadline_passed}
                          checked={checked}
                          onChange={() => toggleMember(m.id)}
                          className="h-4 w-4"
                          style={{ accentColor: 'var(--ev-accent)' }}
                        />
                        <span className="font-semibold">{m.full_name}</span>
                      </div>
                      <span className="text-[10px] opacity-70">
                        {m.role_in_group === 'primary' ? 'Titular' : 'Acompañante'}
                        {m.is_minor ? ' · Menor' : ''}
                      </span>
                    </label>
                  );
                })}
              </div>

              {newCompanions.map((comp, idx) => (
                <div
                  key={`comp-${idx}`}
                  className="flex flex-col gap-2 rounded-xl border p-3 text-xs"
                  style={{
                    backgroundColor: 'var(--ev-bg)',
                    borderColor: 'var(--ev-accent)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Nombre completo del acompañante"
                      value={comp.full_name}
                      onChange={(e) => {
                        const copy = [...newCompanions];
                        copy[idx] = { ...comp, full_name: e.target.value };
                        setNewCompanions(copy);
                      }}
                      className="w-full rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs text-graphite"
                      required
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setNewCompanions(newCompanions.filter((_, i) => i !== idx))
                      }
                      className="p-1 text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <label className="flex items-center gap-2 text-[11px]">
                    <input
                      type="checkbox"
                      checked={comp.is_minor}
                      onChange={(e) => {
                        const copy = [...newCompanions];
                        copy[idx] = { ...comp, is_minor: e.target.checked };
                        setNewCompanions(copy);
                      }}
                    />
                    Es menor de edad
                  </label>
                </div>
              ))}

              {(() => {
                const rf = config.rsvpFields ?? {
                  allergies: true,
                  dietaryRestrictions: true,
                  specialMenu: true,
                  accessibilityNeeds: true,
                  observations: true,
                };
                return (
                  <div className="space-y-3 rounded-xl border border-black/10 bg-black/[0.02] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                      Preferencias y Cuidados Especiales (Uso privado del anfitrión)
                    </p>
                    {rf.allergies && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold opacity-80">Alergias</label>
                        <input
                          type="text"
                          disabled={guestContext.deadline_passed}
                          value={allergies}
                          onChange={(e) => setAllergies(e.target.value)}
                          placeholder="Ej. Frutos secos, mariscos, lácteos"
                          className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs text-graphite"
                        />
                      </div>
                    )}
                    {rf.dietaryRestrictions && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold opacity-80">
                          Restricciones alimentarias
                        </label>
                        <input
                          type="text"
                          disabled={guestContext.deadline_passed}
                          value={dietaryRestrictions}
                          onChange={(e) => setDietaryRestrictions(e.target.value)}
                          placeholder="Ej. Sin gluten, sin azúcar, sin cerdo"
                          className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs text-graphite"
                        />
                      </div>
                    )}
                    {rf.specialMenu && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold opacity-80">Menú especial</label>
                        <select
                          disabled={guestContext.deadline_passed}
                          value={specialMenu}
                          onChange={(e) => setSpecialMenu(e.target.value)}
                          className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs text-graphite"
                        >
                          <option value="">Menú estándar del evento</option>
                          <option value="Vegetariano">Vegetariano</option>
                          <option value="Vegano">Vegano</option>
                          <option value="Infantil">Menú Infantil</option>
                          <option value="Sin Gluten / Celíaco">Sin Gluten / Celíaco</option>
                        </select>
                      </div>
                    )}
                    {rf.accessibilityNeeds && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold opacity-80">
                          Necesidades de accesibilidad
                        </label>
                        <input
                          type="text"
                          disabled={guestContext.deadline_passed}
                          value={accessibilityNeeds}
                          onChange={(e) => setAccessibilityNeeds(e.target.value)}
                          placeholder="Ej. Silla de ruedas, ubicación cercana, apoyo visual"
                          className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs text-graphite"
                        />
                      </div>
                    )}
                    {rf.observations && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold opacity-80">Observaciones</label>
                        <input
                          type="text"
                          disabled={guestContext.deadline_passed}
                          value={observations}
                          onChange={(e) => setObservations(e.target.value)}
                          placeholder="Cualquier indicación adicional para los anfitriones"
                          className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs text-graphite"
                        />
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider opacity-80">
              Mensaje para los Anfitriones (Opcional)
            </label>
            <textarea
              rows={2}
              disabled={guestContext.deadline_passed}
              value={guestMessage}
              onChange={(e) => setGuestMessage(e.target.value)}
              placeholder="Un breve saludo o nota..."
              className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs text-graphite"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-snug opacity-85">
            <input
              type="checkbox"
              disabled={guestContext.deadline_passed}
              checked={dataConsent}
              onChange={(e) => setDataConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ accentColor: 'var(--ev-accent)' }}
            />
            <span>
              Autorizo el tratamiento de mis datos de asistencia únicamente para la organización y logística de este evento.
            </span>
          </label>

          {submitMsg && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                submitMsg.tone === 'ok'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-rose-300 bg-rose-50 text-rose-800'
              }`}
            >
              {submitMsg.text}
            </div>
          )}

          {!guestContext.deadline_passed && (
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full border py-3 text-xs font-bold uppercase tracking-widest transition hover:opacity-95 disabled:opacity-50"
              style={{
                backgroundColor: 'var(--ev-primary)',
                borderColor: 'var(--ev-accent)',
                color: config.templateId === 'golden_night' ? '#0C0E12' : '#FAF7F2',
              }}
            >
              {isSubmitting
                ? 'Guardando Confirmación...'
                : guestContext.rsvp
                  ? 'Actualizar Confirmación'
                  : 'Confirmar Respuesta'}
            </button>
          )}
        </form>
      </section>

      {/* BUSCADOR PRIVADO DE MESAS + PASE QR DE RECEPCIÓN */}
      <section
        id="aurevia-rsvp-section"
        className={`mx-4 my-4 rounded-2xl border p-6 shadow-sm anim-${config.animationStyle}`}
        style={{
          backgroundColor: 'var(--ev-surface)',
          borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
        }}
      >
        <div className="text-center">
          <Armchair className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent)' }} />
          <p
            className="text-[10px] font-bold uppercase tracking-[0.25em]"
            style={{ color: 'var(--ev-accent)' }}
          >
            Consulta Privada
          </p>
          <h2
            className="mt-1 text-2xl font-bold"
            style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
          >
            Tu Mesa &amp; Pase de Ingreso
          </h2>
          {guestContext.table_welcome_note && (
            <p className="mt-1.5 text-xs opacity-80">{guestContext.table_welcome_note}</p>
          )}
        </div>

        {guestContext.members.length > 2 && (
          <input
            type="text"
            value={tableQuery}
            onChange={(e) => setTableQuery(e.target.value)}
            placeholder="Filtrar integrante de tu grupo..."
            className="mt-4 w-full rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs text-graphite"
          />
        )}

        <div className="mt-4 space-y-2">
          {assignedMembers.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: 'var(--ev-bg)',
                borderColor: 'color-mix(in srgb, var(--ev-accent) 30%, transparent)',
              }}
            >
              <div>
                <p className="font-bold">{m.full_name}</p>
                {m.seat_note && <p className="text-[10px] opacity-75">{m.seat_note}</p>}
              </div>
              {m.table_number ? (
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--ev-primary)',
                    color: config.templateId === 'golden_night' ? '#0C0E12' : '#FAF7F2',
                  }}
                >
                  Mesa #{m.table_number} · {m.table_name}
                </span>
              ) : (
                <span className="text-[11px] opacity-65">Mesa por asignar</span>
              )}
            </div>
          ))}
        </div>

        {passQrUrl && (
          <div
            className="mt-5 flex flex-col items-center rounded-2xl border p-4 text-center"
            style={{
              backgroundColor: 'var(--ev-bg)',
              borderColor: 'color-mix(in srgb, var(--ev-accent) 35%, transparent)',
            }}
          >
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
              <QrCode className="h-3.5 w-3.5" style={{ color: 'var(--ev-accent)' }} />
              <span>Código QR para Check-in en Recepción</span>
            </div>
            <img
              src={passQrUrl}
              alt="QR Check-in"
              className="h-36 w-36 rounded-xl border p-1"
              style={{ borderColor: 'var(--ev-accent)' }}
            />
            <p className="mt-2 flex items-center gap-1 text-[10px] opacity-75">
              <ShieldCheck className="h-3 w-3" /> Acceso privado exclusivo para {guestContext.group.group_name}
            </p>
          </div>
        )}

        <p className="mt-3 flex items-center justify-center gap-1 text-[10px] opacity-60">
          <UserCheck className="h-3 w-3" /> Solo puedes visualizar los datos de tu propia invitación.
        </p>
      </section>
    </div>
  );
}
