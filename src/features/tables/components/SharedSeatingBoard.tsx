import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  GripVertical,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { GuestForSeating, TableWithGuests } from '@/features/tables/api/tablesApi';

interface SharedSeatingBoardProps {
  tables: TableWithGuests[];
  guests: GuestForSeating[];
  isLoading?: boolean;
  isBusy?: boolean;
  errorText?: string | null;
  successText?: string | null;
  onCreateTable: (input: { table_number: number; table_name: string; capacity: number; notes: string }) => Promise<void> | void;
  onUpdateTable: (tableId: string, input: { table_number: number; table_name: string; capacity: number; notes: string }) => Promise<void> | void;
  onDeleteTable: (tableId: string) => Promise<void> | void;
  onAssignGuest: (guestId: string, tableId: string | null) => Promise<void> | void;
  onAssignGroup: (groupId: string, tableId: string | null) => Promise<void> | void;
  exportSlug?: string;
}

export function SharedSeatingBoard({
  tables,
  guests,
  isLoading = false,
  isBusy = false,
  errorText,
  successText,
  onCreateTable,
  onUpdateTable,
  onDeleteTable,
  onAssignGuest,
  onAssignGroup,
  exportSlug = 'celebracion',
}: SharedSeatingBoardProps) {
  const [search, setSearch] = useState('');
  const [viewFilter, setViewFilter] = useState<'unassigned' | 'all'>('unassigned');
  const [dragPayload, setDragPayload] = useState<{ kind: 'guest' | 'group'; id: string } | null>(null);
  const [dragOverTableId, setDragOverTableId] = useState<string | null>(null);

  // Modal de crear / editar mesa
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<TableWithGuests | null>(null);
  const [tableNumber, setTableNumber] = useState('1');
  const [tableName, setTableName] = useState('');
  const [capacity, setCapacity] = useState('8');
  const [tableNotes, setTableNotes] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);

  // Invitados asignables: NUNCA mostrar quienes rechazaron asistencia
  const assignableGuests = useMemo(
    () => guests.filter((g) => g.attendance_status !== 'declined'),
    [guests],
  );

  const confirmedUnassigned = useMemo(
    () => assignableGuests.filter((g) => g.attendance_status === 'confirmed' && !g.assignedTableId),
    [assignableGuests],
  );

  const stats = useMemo(() => {
    const totalCapacity = tables.reduce((acc, t) => acc + t.capacity, 0);
    const totalOccupied = tables.reduce((acc, t) => acc + t.assignments.length, 0);
    const availableTables = tables.filter((t) => t.assignments.length < t.capacity).length;
    return {
      totalTables: tables.length,
      totalCapacity,
      totalOccupied,
      availableTables,
      unassignedConfirmed: confirmedUnassigned.length,
    };
  }, [tables, confirmedUnassigned]);

  // Agrupar por familia para permitir asignación individual o familiar
  const groupedCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = assignableGuests.filter((g) => {
      if (viewFilter === 'unassigned' && g.assignedTableId) return false;
      if (!q) return true;
      return (
        g.full_name.toLowerCase().includes(q) ||
        g.groupName.toLowerCase().includes(q)
      );
    });

    const map = new Map<string, { groupId: string; groupName: string; members: GuestForSeating[] }>();
    for (const g of list) {
      const existing = map.get(g.group_id);
      if (existing) {
        existing.members.push(g);
      } else {
        map.set(g.group_id, { groupId: g.group_id, groupName: g.groupName || g.full_name, members: [g] });
      }
    }
    return Array.from(map.values());
  }, [assignableGuests, search, viewFilter]);

  function openCreateModal() {
    const nextNum = tables.reduce((max, t) => Math.max(max, t.table_number), 0) + 1;
    setEditingTable(null);
    setTableNumber(String(nextNum));
    setTableName('');
    setCapacity('8');
    setTableNotes('');
    setFormErr(null);
    setModalOpen(true);
  }

  function openEditModal(t: TableWithGuests) {
    setEditingTable(t);
    setTableNumber(String(t.table_number));
    setTableName(t.table_name ?? '');
    setCapacity(String(t.capacity));
    setTableNotes(t.notes ?? '');
    setFormErr(null);
    setModalOpen(true);
  }

  async function handleSaveTable() {
    setFormErr(null);
    const num = Number(tableNumber);
    const cap = Number(capacity);
    if (!Number.isInteger(num) || num < 1 || num > 999) {
      setFormErr('Ingresa un número de mesa válido (1 a 999).');
      return;
    }
    if (!Number.isInteger(cap) || cap < 1 || cap > 50) {
      setFormErr('La capacidad debe estar entre 1 y 50 personas.');
      return;
    }
    if (editingTable && cap < editingTable.assignments.length) {
      setFormErr(
        `Esta mesa ya tiene ${editingTable.assignments.length} persona(s) asignadas. Retira puestos antes de reducir la capacidad.`,
      );
      return;
    }
    try {
      if (editingTable) {
        await onUpdateTable(editingTable.id, {
          table_number: num,
          table_name: tableName.trim(),
          capacity: cap,
          notes: tableNotes.trim(),
        });
      } else {
        await onCreateTable({
          table_number: num,
          table_name: tableName.trim(),
          capacity: cap,
          notes: tableNotes.trim(),
        });
      }
      setModalOpen(false);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'No fue posible guardar la mesa.');
    }
  }

  function handleExportCsv() {
    const header = ['Mesa', 'Nombre de Mesa', 'Capacidad', 'Invitado', 'Familia / Grupo', 'Estado'];
    const rows: string[] = [];
    for (const t of tables) {
      if (t.assignments.length === 0) {
        rows.push([t.table_number, t.table_name || '', t.capacity, '(Sin asignar)', '', ''].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
      } else {
        for (const a of t.assignments) {
          rows.push(
            [
              t.table_number,
              t.table_name || '',
              t.capacity,
              a.guest.full_name,
              a.groupName,
              a.guest.attendance_status === 'confirmed' ? 'Confirmado' : 'Pendiente',
            ]
              .map((v) => `"${String(v).replace(/"/g, '""')}"`)
              .join(','),
          );
        }
      }
    }
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mesas-${exportSlug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) {
    return (
      <div className="rounded-[28px] border border-[#E5D8C5] bg-[#FFFDFA] p-10 text-center text-xs text-[#68574A]">
        Cargando mesas y distribución…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Cabecera y KPIs */}
      <div className="rounded-[28px] border border-[#E5D8C5] bg-[#FFFDFA] p-5 shadow-luxury sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#876637]">
              Organizar mi celebración
            </p>
            <h2 className="mt-0.5 font-serif text-2xl font-semibold text-[#342D27] sm:text-3xl">
              Mis mesas
            </h2>
            <p className="mt-1 text-xs text-[#68574A]">
              Crea tus mesas, arrastra invitados o familias desde el panel izquierdo o asigna fácilmente desde el selector en tu celular.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleExportCsv} disabled={tables.length === 0}>
              <Download className="h-3.5 w-3.5" />
              Exportar
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()} disabled={tables.length === 0}>
              <Printer className="h-3.5 w-3.5" />
              Imprimir
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" />
              Nueva mesa
            </Button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#68574A]">Mesas creadas</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">{stats.totalTables}</p>
          </div>
          <div className="rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#68574A]">Mesas disponibles</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">{stats.availableTables}</p>
          </div>
          <div className="rounded-2xl border border-[#B99A65]/50 bg-[#FAF7F2] px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#876637]">Puestos ocupados</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">
              {stats.totalOccupied} <span className="text-sm font-normal text-[#68574A]">/ {stats.totalCapacity}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2] px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#68574A]">Sin mesa asignada</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-[#342D27]">{stats.unassignedConfirmed}</p>
          </div>
        </div>

        {errorText && (
          <div role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorText}</span>
          </div>
        )}
        {successText && (
          <div role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successText}</span>
          </div>
        )}
      </div>

      {/* Tablero principal: Invitados / Familias (izq) + Mesas (der) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Columna izquierda: invitados por asignar */}
        <div className="rounded-[28px] border border-[#E5D8C5] bg-[#FFFDFA] p-4 shadow-sm sm:p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#342D27]">
              Personas para ubicar
            </h3>
            <div className="flex rounded-full border border-[#E5D8C5] bg-[#FAF7F2] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setViewFilter('unassigned')}
                className={`rounded-full px-2.5 py-1 font-semibold transition ${
                  viewFilter === 'unassigned' ? 'bg-[#342D27] text-[#FAF7F2]' : 'text-[#68574A]'
                }`}
              >
                Sin mesa
              </button>
              <button
                type="button"
                onClick={() => setViewFilter('all')}
                className={`rounded-full px-2.5 py-1 font-semibold transition ${
                  viewFilter === 'all' ? 'bg-[#342D27] text-[#FAF7F2]' : 'text-[#68574A]'
                }`}
              >
                Todos
              </button>
            </div>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#8A7D6F]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar invitado o familia…"
              className="w-full rounded-xl border border-[#E5D8C5] bg-[#FAF7F2] py-2 pl-9 pr-3 text-xs text-[#342D27] outline-none focus:border-[#B99A65]"
            />
          </div>

          <div className="mt-3 max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
            {groupedCandidates.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#E5D8C5] bg-[#FAF7F2] p-6 text-center text-xs text-[#68574A]">
                {viewFilter === 'unassigned'
                  ? 'Todas las personas confirmadas ya tienen mesa asignada.'
                  : 'No hay personas que coincidan con tu búsqueda.'}
              </p>
            ) : (
              groupedCandidates.map((grp) => (
                <div
                  key={grp.groupId}
                  draggable={tables.length > 0 && grp.members.length > 1}
                  onDragStart={() => setDragPayload({ kind: 'group', id: grp.groupId })}
                  onDragEnd={() => {
                    setDragPayload(null);
                    setDragOverTableId(null);
                  }}
                  className="rounded-2xl border border-[#E5D8C5] bg-[#FAF7F2]/80 p-3"
                >
                  {grp.members.length > 1 && (
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5D8C5] pb-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#342D27]">
                        <GripVertical className="h-3.5 w-3.5 text-[#876637]" />
                        {grp.groupName} ({grp.members.length})
                      </span>
                      {tables.length > 0 && (
                        <select
                          aria-label={`Asignar familia ${grp.groupName} a una mesa`}
                          defaultValue=""
                          disabled={isBusy}
                          onChange={(e) => {
                            if (e.target.value) {
                              void onAssignGroup(grp.groupId, e.target.value);
                              e.target.value = '';
                            }
                          }}
                          className="rounded-lg border border-[#D9C8B3] bg-white px-2 py-1 text-[11px] font-semibold text-[#342D27]"
                        >
                          <option value="">Asignar familia…</option>
                          {tables.map((t) => {
                            const free = Math.max(0, t.capacity - t.assignments.length);
                            return (
                              <option key={t.id} value={t.id} disabled={free < grp.members.length}>
                                Mesa {t.table_number} ({free} libres)
                              </option>
                            );
                          })}
                        </select>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {grp.members.map((guest) => (
                      <div
                        key={guest.id}
                        draggable={tables.length > 0}
                        onDragStart={(e) => {
                          e.stopPropagation();
                          setDragPayload({ kind: 'guest', id: guest.id });
                        }}
                        onDragEnd={() => {
                          setDragPayload(null);
                          setDragOverTableId(null);
                        }}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5D8C5] bg-white px-2.5 py-2"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-[#9A8B7A]" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#342D27]">{guest.full_name}</p>
                            <p className="text-[10px] text-[#68574A]">
                              {guest.attendance_status === 'confirmed' ? 'Confirmado' : 'Pendiente'}
                            </p>
                          </div>
                        </div>

                        {tables.length > 0 && (
                          <select
                            aria-label={`Mesa para ${guest.full_name}`}
                            value={guest.assignedTableId ?? ''}
                            disabled={isBusy}
                            onChange={(e) => void onAssignGuest(guest.id, e.target.value || null)}
                            className="rounded-lg border border-[#D9C8B3] bg-[#FAF7F2] px-2 py-1 text-[11px] font-semibold text-[#342D27]"
                          >
                            <option value="">Sin mesa</option>
                            {tables.map((t) => {
                              const free = Math.max(0, t.capacity - t.assignments.length);
                              const isCurrent = guest.assignedTableId === t.id;
                              return (
                                <option key={t.id} value={t.id} disabled={!isCurrent && free <= 0}>
                                  Mesa {t.table_number}{t.table_name ? ` · ${t.table_name}` : ''} ({t.assignments.length}/{t.capacity})
                                </option>
                              );
                            })}
                          </select>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Columna derecha: cuadrícula de mesas */}
        <div className="lg:col-span-7">
          {tables.length === 0 ? (
            <div className="rounded-[28px] border border-dashed border-[#D9C8B3] bg-[#FFFDFA] p-10 text-center">
              <Users className="mx-auto h-9 w-9 text-[#B99A65]" />
              <h3 className="mt-3 font-serif text-2xl font-semibold text-[#342D27]">
                Aún no has creado mesas
              </h3>
              <p className="mt-1.5 text-xs text-[#68574A]">
                Crea tu primera mesa indicando su nombre y capacidad para empezar a ubicar a tus invitados.
              </p>
              <Button type="button" variant="primary" size="sm" className="mt-4" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" />
                Crear primera mesa
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {tables.map((table) => {
                const occupied = table.assignments.length;
                const free = Math.max(0, table.capacity - occupied);
                const isFull = free === 0;
                const isDropTarget = dragOverTableId === table.id;

                return (
                  <div
                    key={table.id}
                    onDragOver={(e) => {
                      if (!dragPayload) return;
                      e.preventDefault();
                      setDragOverTableId(table.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverTableId === table.id) setDragOverTableId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverTableId(null);
                      if (!dragPayload) return;
                      if (dragPayload.kind === 'guest') {
                        void onAssignGuest(dragPayload.id, table.id);
                      } else {
                        void onAssignGroup(dragPayload.id, table.id);
                      }
                      setDragPayload(null);
                    }}
                    className={`rounded-[24px] border bg-[#FFFDFA] p-4 shadow-sm transition-all duration-200 ${
                      isDropTarget
                        ? 'border-[#B99A65] bg-[#FAF4EA] ring-2 ring-[#B99A65]/40'
                        : 'border-[#E5D8C5]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-[#EFE6D8] pb-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#876637]">
                          Mesa {table.table_number}
                        </p>
                        <h4 className="font-serif text-xl font-semibold text-[#342D27]">
                          {table.table_name || `Mesa ${table.table_number}`}
                        </h4>
                      </div>

                      <div className="flex items-center gap-1">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isFull
                              ? 'bg-[#342D27] text-[#FAF7F2]'
                              : 'border border-[#B99A65]/50 bg-[#EDE2D2]/80 text-[#342D27]'
                          }`}
                        >
                          {occupied}/{table.capacity}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditModal(table)}
                          aria-label={`Editar Mesa ${table.table_number}`}
                          className="rounded-lg p-1.5 text-[#68574A] hover:bg-[#FAF7F2] hover:text-[#342D27]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`¿Eliminar la Mesa ${table.table_number}? Sus invitados quedarán sin mesa asignada.`)) {
                              void onDeleteTable(table.id);
                            }
                          }}
                          aria-label={`Eliminar Mesa ${table.table_number}`}
                          className="rounded-lg p-1.5 text-[#68574A] hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      {table.assignments.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-[#E5D8C5] bg-[#FAF7F2] px-3 py-4 text-center text-[11px] text-[#716457]">
                          Arrastra aquí un invitado o familia ({free} puestos libres)
                        </p>
                      ) : (
                        table.assignments.map((a) => (
                          <div
                            key={a.assignment.id}
                            draggable
                            onDragStart={() => setDragPayload({ kind: 'guest', id: a.guest.id })}
                            onDragEnd={() => {
                              setDragPayload(null);
                              setDragOverTableId(null);
                            }}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[#EFE6D8] bg-[#FAF7F2] px-2.5 py-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#342D27]">{a.guest.full_name}</p>
                              {a.groupName && a.groupName !== a.guest.full_name && (
                                <p className="truncate text-[10px] text-[#716457]">{a.groupName}</p>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void onAssignGuest(a.guest.id, null)}
                              aria-label={`Retirar a ${a.guest.full_name} de la mesa`}
                              className="shrink-0 rounded-lg p-1 text-[#716457] hover:bg-white hover:text-rose-700"
                              title="Retirar de la mesa"
                            >
                              <X className="h-3.5 w-3.5" />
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

      {/* Modal Crear / Editar Mesa */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingTable ? 'Editar mesa' : 'Crear nueva mesa'}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
        >
          <div className="w-full rounded-t-[28px] border border-[#E5D8C5] bg-[#FFFDFA] p-6 shadow-2xl sm:max-w-md sm:rounded-[28px]">
            <div className="mb-4 flex items-center justify-between border-b border-[#E5D8C5] pb-3">
              <h3 className="font-serif text-2xl font-semibold text-[#342D27]">
                {editingTable ? `Editar Mesa ${editingTable.table_number}` : 'Nueva mesa'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Cerrar"
                className="rounded-full p-1.5 text-[#68574A] hover:bg-[#FAF7F2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#342D27]">Número *</label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="w-full rounded-xl border border-[#D9C8B3] bg-white px-3 py-2 text-sm text-[#342D27]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#342D27]">Capacidad *</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full rounded-xl border border-[#D9C8B3] bg-white px-3 py-2 text-sm text-[#342D27]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#342D27]">Nombre personalizado (opcional)</label>
                <input
                  type="text"
                  maxLength={80}
                  value={tableName}
                  onChange={(e) => setTableName(e.target.value)}
                  placeholder="Ej. Familia Novia, Mesa Principal, Amigos"
                  className="w-full rounded-xl border border-[#D9C8B3] bg-white px-3 py-2 text-sm text-[#342D27]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#342D27]">Notas (opcional)</label>
                <input
                  type="text"
                  maxLength={200}
                  value={tableNotes}
                  onChange={(e) => setTableNotes(e.target.value)}
                  placeholder="Ej. Cerca a la pista de baile"
                  className="w-full rounded-xl border border-[#D9C8B3] bg-white px-3 py-2 text-xs text-[#342D27]"
                />
              </div>

              {formErr && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                  {formErr}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="button" variant="primary" size="sm" onClick={() => void handleSaveTable()} isLoading={isBusy}>
                  {editingTable ? 'Guardar mesa' : 'Crear mesa'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
