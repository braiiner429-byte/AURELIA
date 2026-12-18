import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Minus, Plus, Trash2, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ClientPortalGuestRow } from '../clientPortalApi';

export interface SimpleTableOption {
  id: string;
  table_number: number;
  table_name: string;
  capacity: number;
  occupied: number;
}

export interface ManualGuestSubmitPayload {
  guestId?: string;
  fullName: string;
  companions: string[];
  attendanceStatus: 'confirmed' | 'pending' | 'declined';
  contactPhone: string;
  observations: string;
  dietaryNotes: string;
  tableId: string | null;
}

function normalizeForMatch(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

interface ClientGuestFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialGuest?: ClientPortalGuestRow | null;
  existingGuests: ClientPortalGuestRow[];
  tables: SimpleTableOption[];
  showDietaryField?: boolean;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (payload: ManualGuestSubmitPayload) => Promise<void> | void;
}

export function ClientGuestFormModal({
  open,
  mode,
  initialGuest,
  existingGuests,
  tables,
  showDietaryField = true,
  isSubmitting = false,
  errorMessage,
  onClose,
  onSubmit,
}: ClientGuestFormModalProps) {
  const [fullName, setFullName] = useState('');
  const [attendanceStatus, setAttendanceStatus] = useState<'confirmed' | 'pending' | 'declined'>('confirmed');
  const [companions, setCompanions] = useState<string[]>([]);
  const [contactPhone, setContactPhone] = useState('');
  const [observations, setObservations] = useState('');
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [tableId, setTableId] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialGuest) {
      setFullName(initialGuest.full_name);
      setAttendanceStatus(initialGuest.attendance_status);
      setCompanions([]);
      setContactPhone(initialGuest.contact_phone ?? '');
      setObservations(initialGuest.observations ?? '');
      setDietaryNotes(initialGuest.dietary_notes ?? '');
      setTableId(initialGuest.table_id ?? '');
    } else {
      setFullName('');
      setAttendanceStatus('confirmed');
      setCompanions([]);
      setContactPhone('');
      setObservations('');
      setDietaryNotes('');
      setTableId('');
    }
    setLocalError(null);
  }, [open, mode, initialGuest]);

  const possibleDuplicate = useMemo(() => {
    const norm = normalizeForMatch(fullName);
    if (norm.length < 3) return null;
    return (
      existingGuests.find((g) => {
        if (mode === 'edit' && initialGuest && g.guest_id === initialGuest.guest_id) return false;
        const other = normalizeForMatch(g.full_name);
        return other === norm || (norm.length >= 5 && (other.includes(norm) || norm.includes(other)));
      }) ?? null
    );
  }, [fullName, existingGuests, mode, initialGuest]);

  const totalPeople = attendanceStatus === 'declined' ? 0 : 1 + (mode === 'create' ? companions.length : 0);

  if (!open) return null;

  function setCompanionCount(nextCount: number) {
    const clamped = Math.max(0, Math.min(12, nextCount));
    setCompanions((prev) => {
      if (clamped > prev.length) {
        return [...prev, ...Array.from({ length: clamped - prev.length }, () => '')];
      }
      return prev.slice(0, clamped);
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);
    const cleanName = fullName.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) {
      setLocalError('Escribe el nombre completo del invitado principal.');
      return;
    }

    let finalCompanions: string[] = [];
    if (mode === 'create' && companions.length > 0) {
      finalCompanions = companions.map((c, i) => {
        const clean = c.trim().replace(/\s+/g, ' ');
        return clean.length >= 2 ? clean : `Acompañante ${i + 1} de ${cleanName.slice(0, 60)}`;
      });
    }

    if (tableId && attendanceStatus !== 'declined') {
      const selectedTable = tables.find((t) => t.id === tableId);
      const alreadyAtSameTable = mode === 'edit' && initialGuest?.table_id === tableId ? 1 : 0;
      const needed = Math.max(0, totalPeople - alreadyAtSameTable);
      if (selectedTable && selectedTable.occupied + needed > selectedTable.capacity) {
        setLocalError(
          `La mesa ${selectedTable.table_number} solo tiene ${Math.max(0, selectedTable.capacity - selectedTable.occupied)} puesto(s) disponible(s).`,
        );
        return;
      }
    }

    await onSubmit({
      guestId: initialGuest?.guest_id,
      fullName: cleanName,
      companions: finalCompanions,
      attendanceStatus,
      contactPhone: contactPhone.trim(),
      observations: observations.trim(),
      dietaryNotes: dietaryNotes.trim(),
      tableId: attendanceStatus === 'declined' ? null : tableId || null,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? 'Añadir invitado confirmado' : 'Editar invitado'}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] border border-[#E5D8C5] bg-[#FFFDFA] p-5 shadow-2xl sm:max-w-lg sm:rounded-[28px] sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#E5D8C5] pb-3.5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#876637]">
              Organizar mi celebración
            </p>
            <h3 className="mt-0.5 font-serif text-2xl font-semibold text-[#342D27]">
              {mode === 'create' ? 'Añadir invitado' : 'Editar invitado'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-full border border-[#E5D8C5] bg-[#FAF7F2] p-2 text-[#68574A] hover:border-[#B99A65] hover:text-[#342D27]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nombre completo */}
          <div>
            <label className="mb-1 block text-xs font-bold text-[#342D27]">
              Nombre completo del invitado principal *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={140}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ej. Carlos Mendoza"
              className="w-full rounded-xl border border-[#D9C8B3] bg-white px-3.5 py-2.5 text-sm text-[#342D27] outline-none focus:border-[#B99A65] focus:ring-2 focus:ring-[#B99A65]/25"
            />
          </div>

          {/* Alerta de posible duplicado (sin fusión automática) */}
          {possibleDuplicate && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-bold">Posible registro similar detectado</p>
                <p className="mt-0.5 text-[11px]">
                  Ya existe <strong>{possibleDuplicate.full_name}</strong> ({possibleDuplicate.group_name}). Verifica si es la misma persona antes de registrar para no duplicar asistentes.
                </p>
              </div>
            </div>
          )}

          {/* Estado (editable en modo edición; predeterminado Confirmado al crear) */}
          {mode === 'edit' && (
            <div>
              <label className="mb-1 block text-xs font-bold text-[#342D27]">
                Estado de asistencia
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'confirmed', label: 'Confirmado' },
                    { id: 'pending', label: 'Pendiente' },
                    { id: 'declined', label: 'No asistirá' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAttendanceStatus(opt.id);
                      if (opt.id === 'declined') setTableId('');
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      attendanceStatus === opt.id
                        ? 'border-[#B99A65] bg-[#EDE2D2] text-[#342D27]'
                        : 'border-[#E5D8C5] bg-[#FAF7F2] text-[#68574A] hover:border-[#B99A65]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {attendanceStatus === 'declined' && initialGuest?.table_id && (
                <p className="mt-1.5 text-[11px] font-medium text-[#876637]">
                  Al guardar como «No asistirá» se liberará automáticamente su puesto en la mesa.
                </p>
              )}
            </div>
          )}

          {/* Acompañantes (en creación manual) */}
          {mode === 'create' && (
            <div className="space-y-3 rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#342D27]">Número de acompañantes</p>
                  <p className="text-[11px] text-[#68574A]">
                    Total en este registro: <strong>{totalPeople} {totalPeople === 1 ? 'persona' : 'personas'}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={companions.length <= 0}
                    onClick={() => setCompanionCount(companions.length - 1)}
                    aria-label="Quitar un acompañante"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D9C8B3] bg-white text-[#342D27] disabled:opacity-35"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[24px] text-center text-sm font-bold text-[#342D27]">
                    {companions.length}
                  </span>
                  <button
                    type="button"
                    disabled={companions.length >= 12}
                    onClick={() => setCompanionCount(companions.length + 1)}
                    aria-label="Agregar un acompañante"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D9C8B3] bg-white text-[#342D27] disabled:opacity-35"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {companions.length > 0 && (
                <div className="space-y-2 border-t border-[#E5D8C5] pt-2.5">
                  <p className="text-[11px] font-semibold text-[#68574A]">
                    Nombres de acompañantes (opcional; si lo dejas vacío se numerará automáticamente)
                  </p>
                  {companions.map((comp, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={140}
                        value={comp}
                        onChange={(e) =>
                          setCompanions((rows) => rows.map((r, i) => (i === idx ? e.target.value : r)))
                        }
                        placeholder={`Nombre del acompañante ${idx + 1}`}
                        className="min-w-0 flex-1 rounded-xl border border-[#D9C8B3] bg-white px-3 py-2 text-xs text-[#342D27] outline-none focus:border-[#B99A65]"
                      />
                      <button
                        type="button"
                        onClick={() => setCompanions((rows) => rows.filter((_, i) => i !== idx))}
                        aria-label={`Eliminar acompañante ${idx + 1}`}
                        className="rounded-xl border border-[#D9C8B3] bg-white p-2 text-[#68574A] hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Mesa asignada (si existen mesas y asiste) */}
          {tables.length > 0 && attendanceStatus !== 'declined' && (
            <div>
              <label className="mb-1 block text-xs font-bold text-[#342D27]">
                Mesa asignada (opcional)
              </label>
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="w-full rounded-xl border border-[#D9C8B3] bg-white px-3.5 py-2.5 text-sm text-[#342D27] outline-none focus:border-[#B99A65]"
              >
                <option value="">Sin asignar por ahora</option>
                {tables.map((t) => {
                  const free = Math.max(0, t.capacity - t.occupied);
                  return (
                    <option key={t.id} value={t.id}>
                      Mesa {t.table_number}{t.table_name ? ` · ${t.table_name}` : ''} ({free} {free === 1 ? 'puesto libre' : 'puestos libres'} de {t.capacity})
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* Contacto y restricciones */}
          <div className="grid gap-3 sm:grid-cols-2">
            {mode === 'create' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#342D27]">
                  Teléfono de contacto (opcional)
                </label>
                <input
                  type="tel"
                  maxLength={40}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Ej. 300 123 4567"
                  className="w-full rounded-xl border border-[#D9C8B3] bg-white px-3.5 py-2 text-xs text-[#342D27] outline-none focus:border-[#B99A65]"
                />
              </div>
            )}
            {showDietaryField && (
              <div className={mode === 'edit' ? 'sm:col-span-2' : ''}>
                <label className="mb-1 block text-xs font-bold text-[#342D27]">
                  Restricciones alimentarias (opcional)
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={dietaryNotes}
                  onChange={(e) => setDietaryNotes(e.target.value)}
                  placeholder="Ej. Vegetariano, sin mariscos"
                  className="w-full rounded-xl border border-[#D9C8B3] bg-white px-3.5 py-2 text-xs text-[#342D27] outline-none focus:border-[#B99A65]"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#342D27]">
              Observaciones (opcional)
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Ej. Confirmó por llamada telefónica, requiere silla de bebé…"
              className="w-full rounded-xl border border-[#D9C8B3] bg-white px-3.5 py-2 text-xs text-[#342D27] outline-none focus:border-[#B99A65]"
            />
          </div>

          {(localError || errorMessage) && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {localError || errorMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E5D8C5] pt-4">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
              <Users className="h-3.5 w-3.5" />
              {mode === 'create' ? 'Registrar asistencia' : 'Guardar cambios'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
