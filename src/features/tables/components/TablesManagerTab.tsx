import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  assignGuestToTable,
  createEventTable,
  deleteEventTable,
  getTablesBoardData,
  updateEventTable,
  type GuestForSeating,
  type TableWithGuests,
} from '@/features/tables/api/tablesApi';
import { tableFormSchema } from '@/types/rsvp.types';

interface TablesManagerTabProps {
  eventId: string;
}

export function TablesManagerTab({ eventId }: TablesManagerTabProps) {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['event-tables', eventId],
    queryFn: () => getTablesBoardData(eventId),
  });

  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyConfirmed, setOnlyConfirmed] = useState(false);
  const [onlyUnassigned, setOnlyUnassigned] = useState(true);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const [showTableModal, setShowTableModal] = useState(false);
  const [editingTable, setEditingTable] = useState<TableWithGuests | null>(null);
  const [tableNumber, setTableNumber] = useState('1');
  const [tableName, setTableName] = useState('');
  const [capacity, setCapacity] = useState('8');
  const [tableNotes, setTableNotes] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['event-tables', eventId] }),
      queryClient.invalidateQueries({ queryKey: ['event-guests', eventId] }),
      queryClient.invalidateQueries({ queryKey: ['event-checkin', eventId] }),
      queryClient.invalidateQueries({ queryKey: ['client-celebration-portal'] }),
    ]);
  };

  const saveTableMutation = useMutation({
    mutationFn: async () => {
      const parsed = tableFormSchema.safeParse({
        table_number: tableNumber,
        table_name: tableName,
        capacity,
        notes: tableNotes,
      });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? 'Revisa los datos de la mesa.');
      }

      if (editingTable) {
        await updateEventTable(eventId, editingTable.id, parsed.data);
      } else {
        await createEventTable(eventId, parsed.data);
      }
    },
    onSuccess: async () => {
      setShowTableModal(false);
      setEditingTable(null);
      setModalError(null);
      setFeedbackError(null);
      setFeedbackSuccess(editingTable ? 'Mesa actualizada correctamente.' : 'Mesa creada correctamente.');
      await invalidateAll();
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : 'No fue posible guardar la mesa.';
      if (message.toLowerCase().includes('unique') || message.toLowerCase().includes('duplicate')) {
        setModalError('Ya existe una mesa con ese número en este evento.');
      } else {
        setModalError(message);
      }
    },
  });

  const deleteTableMutation = useMutation({
    mutationFn: (tableId: string) => deleteEventTable(eventId, tableId),
    onSuccess: async () => {
      setFeedbackError(null);
      setFeedbackSuccess('Mesa eliminada y sus puestos liberados.');
      if (selectedTableId && !data?.tables.some((t) => t.id === selectedTableId)) {
        setSelectedTableId(null);
      }
      await invalidateAll();
    },
    onError: (err: unknown) => {
      setFeedbackError(err instanceof Error ? err.message : 'Error al eliminar la mesa.');
    },
  });

  const assignMutation = useMutation({
    mutationFn: async (vars: { guestId: string; tableId: string | null }) => {
      await assignGuestToTable(eventId, vars.guestId, vars.tableId);
    },
    onSuccess: async (_, vars) => {
      setFeedbackError(null);
      setFeedbackSuccess(vars.tableId ? 'Invitado asignado a la mesa.' : 'Invitado retirado de la mesa.');
      await invalidateAll();
    },
    onError: (err: unknown) => {
      setFeedbackSuccess(null);
      setFeedbackError(err instanceof Error ? err.message : 'No se pudo asignar el invitado.');
    },
  });

  const tables = data?.tables ?? [];
  const allGuests = data?.guests ?? [];

  const stats = useMemo(() => {
    const totalTables = tables.length;
    const totalCapacity = tables.reduce((sum, t) => sum + t.capacity, 0);
    const totalOccupied = tables.reduce((sum, t) => sum + t.assignments.length, 0);
    const fullTables = tables.filter((t) => t.assignments.length >= t.capacity).length;
    const confirmedUnassigned = allGuests.filter(
      (g) => g.attendance_status === 'confirmed' && g.assignedTableId === null,
    ).length;
    return { totalTables, totalCapacity, totalOccupied, fullTables, confirmedUnassigned };
  }, [tables, allGuests]);

  const filteredGuests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allGuests.filter((g) => {
      if (onlyConfirmed && g.attendance_status !== 'confirmed') return false;
      if (onlyUnassigned && g.assignedTableId !== null) return false;
      if (q) {
        const hay = `${g.full_name} ${g.groupName} ${g.categoryLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allGuests, searchTerm, onlyConfirmed, onlyUnassigned]);

  const activeTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId) ?? null,
    [tables, selectedTableId],
  );

  const openCreateModal = () => {
    const maxNumber = tables.reduce((max, t) => Math.max(max, t.table_number), 0);
    setEditingTable(null);
    setTableNumber(String(maxNumber + 1));
    setTableName(`Mesa ${maxNumber + 1}`);
    setCapacity('8');
    setTableNotes('');
    setModalError(null);
    setShowTableModal(true);
  };

  const openEditModal = (table: TableWithGuests) => {
    setEditingTable(table);
    setTableNumber(String(table.table_number));
    setTableName(table.table_name);
    setCapacity(String(table.capacity));
    setTableNotes(table.notes);
    setModalError(null);
    setShowTableModal(true);
  };

  if (isLoading) {
    return (
      <div className="rounded-3xl border border-graphite/10 bg-white p-8 text-center text-sm text-graphite/60">
        Cargando mesas y asignaciones...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Error al cargar las mesas: {error instanceof Error ? error.message : 'Error desconocido'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
          <p className="text-[11px] uppercase tracking-wider text-graphite/55">Total mesas</p>
          <p className="mt-1 font-serif text-2xl text-emeraldDeep">{stats.totalTables}</p>
        </div>
        <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
          <p className="text-[11px] uppercase tracking-wider text-graphite/55">Ocupación</p>
          <p className="mt-1 font-serif text-2xl text-graphite">
            {stats.totalOccupied} / {stats.totalCapacity}
          </p>
        </div>
        <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
          <p className="text-[11px] uppercase tracking-wider text-graphite/55">Puestos libres</p>
          <p className="mt-1 font-serif text-2xl text-emerald-700">
            {Math.max(stats.totalCapacity - stats.totalOccupied, 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
          <p className="text-[11px] uppercase tracking-wider text-graphite/55">Mesas llenas</p>
          <p className="mt-1 font-serif text-2xl text-amber-700">{stats.fullTables}</p>
        </div>
        <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm col-span-2 sm:col-span-1">
          <p className="text-[11px] uppercase tracking-wider text-graphite/55">Confirmados sin mesa</p>
          <p className="mt-1 font-serif text-2xl text-champagne-dark">{stats.confirmedUnassigned}</p>
        </div>
      </div>

      {/* Feedback messages */}
      {feedbackError && (
        <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {feedbackError}
        </div>
      )}
      {feedbackSuccess && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedbackSuccess}
        </div>
      )}

      {/* Main Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Guests to seat */}
        <div className="space-y-4 rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-lg text-emeraldDeep">Invitados para ubicar</h3>
              <p className="text-xs text-graphite/60">
                {activeTable
                  ? `Mesa activa: #${activeTable.table_number} ${activeTable.table_name} (${activeTable.assignments.length}/${activeTable.capacity})`
                  : 'Selecciona una mesa a la derecha o usa el selector por fila.'}
              </p>
            </div>
          </div>

          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar invitado o grupo..."
            className="w-full rounded-xl border border-graphite/15 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
          />

          <div className="flex flex-wrap gap-3 text-xs text-graphite/80">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={onlyUnassigned}
                onChange={(e) => setOnlyUnassigned(e.target.checked)}
                className="rounded border-graphite/30 text-emeraldDeep"
              />
              Solo sin mesa
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={onlyConfirmed}
                onChange={(e) => setOnlyConfirmed(e.target.checked)}
                className="rounded border-graphite/30 text-emeraldDeep"
              />
              Solo confirmados
            </label>
          </div>

          <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
            {filteredGuests.length === 0 ? (
              <p className="rounded-xl bg-ivory-soft p-4 text-center text-xs text-graphite/60">
                No hay invitados que coincidan con los filtros actuales.
              </p>
            ) : (
              filteredGuests.map((guest: GuestForSeating) => {
                const attendanceBadge =
                  guest.attendance_status === 'confirmed'
                    ? 'bg-emerald-100 text-emerald-800'
                    : guest.attendance_status === 'declined'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-800';
                const attendanceLabel =
                  guest.attendance_status === 'confirmed'
                    ? 'Confirmado'
                    : guest.attendance_status === 'declined'
                      ? 'No asiste'
                      : 'Pendiente';

                return (
                  <div
                    key={guest.id}
                    className="flex flex-col gap-2 rounded-2xl border border-graphite/10 bg-ivory-soft/50 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-medium text-graphite">{guest.full_name}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${attendanceBadge}`}>
                          {attendanceLabel}
                        </span>
                      </div>
                      <p className="truncate text-xs text-graphite/60">
                        {guest.groupName} · {guest.categoryLabel}
                        {guest.dietary_notes ? ` · ${guest.dietary_notes}` : ''}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {activeTable && guest.assignedTableId !== activeTable.id && (
                        <button
                          type="button"
                          disabled={
                            assignMutation.isPending ||
                            activeTable.assignments.length >= activeTable.capacity
                          }
                          onClick={() =>
                            assignMutation.mutate({ guestId: guest.id, tableId: activeTable.id })
                          }
                          className="rounded-full bg-emeraldDeep px-3 py-1 text-[11px] font-medium text-white hover:bg-emeraldDeep/90 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          + Mesa #{activeTable.table_number}
                        </button>
                      )}

                      <select
                        aria-label={`Asignar mesa para ${guest.full_name}`}
                        value={guest.assignedTableId ?? ''}
                        disabled={assignMutation.isPending}
                        onChange={(e) => {
                          const val = e.target.value;
                          assignMutation.mutate({
                            guestId: guest.id,
                            tableId: val === '' ? null : val,
                          });
                        }}
                        className="rounded-xl border border-graphite/20 bg-white px-2.5 py-1 text-xs text-graphite focus:border-champagne focus:outline-none"
                      >
                        <option value="">Sin mesa</option>
                        {tables.map((t) => {
                          const full = t.assignments.length >= t.capacity && guest.assignedTableId !== t.id;
                          return (
                            <option key={t.id} value={t.id} disabled={full}>
                              #{t.table_number} {t.table_name} ({t.assignments.length}/{t.capacity})
                              {full ? ' - Llena' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Visual Tables Grid */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm">
            <div>
              <h3 className="font-serif text-lg text-emeraldDeep">Plano visual de mesas</h3>
              <p className="text-xs text-graphite/60">
                Haz clic en una mesa para seleccionarla y controlar cupos con bloqueo contra sobreasignación.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-full bg-emeraldDeep px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-emeraldDeep/90"
            >
              + Nueva mesa
            </button>
          </div>

          {tables.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-graphite/20 bg-white p-10 text-center">
              <p className="font-serif text-lg text-graphite">Aún no has creado mesas para este evento</p>
              <p className="mt-1 text-xs text-graphite/60">
                Crea tu primera mesa para empezar a organizar la distribución de los invitados.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 rounded-full bg-champagne px-5 py-2 text-xs font-medium text-white hover:bg-champagne-dark"
              >
                Crear primera mesa
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {tables.map((table) => {
                const occupied = table.assignments.length;
                const isFull = occupied >= table.capacity;
                const pct = Math.min(Math.round((occupied / table.capacity) * 100), 100);
                const isSelected = selectedTableId === table.id;

                return (
                  <div
                    key={table.id}
                    onClick={() => setSelectedTableId(isSelected ? null : table.id)}
                    className={`cursor-pointer rounded-3xl border bg-white p-5 shadow-sm transition ${
                      isSelected
                        ? 'border-emeraldDeep ring-2 ring-emeraldDeep/20'
                        : 'border-graphite/10 hover:border-champagne'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-emeraldDeep/10 px-2 text-xs font-semibold text-emeraldDeep">
                            #{table.table_number}
                          </span>
                          <h4 className="font-serif text-base text-graphite">{table.table_name}</h4>
                        </div>
                        {table.notes && <p className="mt-1 text-xs text-graphite/55">{table.notes}</p>}
                      </div>

                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => openEditModal(table)}
                          className="rounded-lg px-2 py-1 text-[11px] text-graphite/70 hover:bg-ivory-muted"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`¿Eliminar Mesa #${table.table_number} (${table.table_name})?`)) {
                              deleteTableMutation.mutate(table.id);
                            }
                          }}
                          className="rounded-lg px-2 py-1 text-[11px] text-red-600 hover:bg-red-50"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>

                    {/* Capacity bar */}
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-graphite/70">
                          {occupied} de {table.capacity} puestos
                        </span>
                        {isFull ? (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            Mesa llena
                          </span>
                        ) : (
                          <span className="text-[11px] text-emerald-700">
                            {table.capacity - occupied} libres
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-champagne-light/50">
                        <div
                          className={`h-full transition-all ${isFull ? 'bg-amber-500' : 'bg-emeraldDeep'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Seated guests */}
                    <div className="mt-4 space-y-1.5" onClick={(e) => e.stopPropagation()}>
                      {table.assignments.length === 0 ? (
                        <p className="rounded-xl bg-ivory-soft px-3 py-2 text-center text-xs text-graphite/50">
                          Sin invitados asignados aún
                        </p>
                      ) : (
                        table.assignments.map(({ assignment, guest, groupName }) => (
                          <div
                            key={assignment.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-graphite/10 bg-ivory-soft/70 px-3 py-1.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-graphite">{guest.full_name}</p>
                              <p className="truncate text-[10px] text-graphite/55">{groupName}</p>
                            </div>
                            <button
                              type="button"
                              disabled={assignMutation.isPending}
                              onClick={() => assignMutation.mutate({ guestId: guest.id, tableId: null })}
                              className="shrink-0 rounded-full px-2 py-0.5 text-[11px] text-red-600 hover:bg-red-50"
                            >
                              Quitar
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Table Modal */}
      {showTableModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-xl text-emeraldDeep">
              {editingTable ? `Editar Mesa #${editingTable.table_number}` : 'Crear nueva mesa'}
            </h3>
            <p className="mt-1 text-xs text-graphite/60">
              Define el número, nombre descriptivo y capacidad máxima de la mesa.
            </p>

            {modalError && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {modalError}
              </div>
            )}

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-graphite/80">Número de mesa</label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-graphite/20 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-graphite/80">Capacidad máxima</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-graphite/20 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-graphite/80">Nombre de la mesa</label>
                <input
                  type="text"
                  value={tableName}
                  onChange={(e) => setTableName(e.target.value)}
                  placeholder="Ej. Familia Principal, VIP, Amigos..."
                  className="mt-1 w-full rounded-xl border border-graphite/20 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-graphite/80">Notas (opcional)</label>
                <input
                  type="text"
                  value={tableNotes}
                  onChange={(e) => setTableNotes(e.target.value)}
                  placeholder="Ej. Cerca de la pista principal"
                  className="mt-1 w-full rounded-xl border border-graphite/20 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowTableModal(false);
                  setEditingTable(null);
                  setModalError(null);
                }}
                className="rounded-full border border-graphite/20 px-4 py-2 text-xs font-medium text-graphite hover:bg-ivory-muted"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saveTableMutation.isPending}
                onClick={() => saveTableMutation.mutate()}
                className="rounded-full bg-emeraldDeep px-5 py-2 text-xs font-medium text-white hover:bg-emeraldDeep/90 disabled:opacity-50"
              >
                {saveTableMutation.isPending ? 'Guardando...' : editingTable ? 'Guardar cambios' : 'Crear mesa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
