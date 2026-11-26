import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import jsQR from 'jsqr';
import {
  getReceptionBoardData,
  performGuestCheckIn,
  resolveCheckInByToken,
  revertGuestCheckIn,
  type ReceptionGuestRow,
  type ResolvedQrGroupPayload,
} from '@/features/checkin/api/checkinApi';

interface CheckInTabProps {
  eventId: string;
  standalone?: boolean;
}

export function CheckInTab({ eventId, standalone = false }: CheckInTabProps) {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ['event-checkin', eventId],
    queryFn: () => getReceptionBoardData(eventId),
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'checked_in' | 'reverted'>('all');
  const [qrInput, setQrInput] = useState('');
  const [resolvedGroup, setResolvedGroup] = useState<ResolvedQrGroupPayload | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  // Revert audit modal state
  const [revertTarget, setRevertTarget] = useState<ReceptionGuestRow | null>(null);
  const [revertReason, setRevertReason] = useState('');

  // Camera QR Scanner state
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopScanner = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setScannerOpen(false);
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['event-checkin', eventId] }),
      queryClient.invalidateQueries({ queryKey: ['event-guests', eventId] }),
      queryClient.invalidateQueries({ queryKey: ['event-tables', eventId] }),
    ]);
  };

  const resolveTokenMutation = useMutation({
    mutationFn: (raw: string) => resolveCheckInByToken(eventId, raw),
    onSuccess: (payload) => {
      setResolvedGroup(payload);
      setFeedbackError(null);
      setFeedbackSuccess(`Invitación validada: ${payload.group.group_name}.`);
    },
    onError: (err: unknown) => {
      setResolvedGroup(null);
      setFeedbackSuccess(null);
      setFeedbackError(err instanceof Error ? err.message : 'No fue posible validar el código QR o token.');
    },
  });

  const checkInMutation = useMutation({
    mutationFn: async (vars: { guestId: string; method: 'qr' | 'manual'; reason?: string }) => {
      return performGuestCheckIn(eventId, vars.guestId, vars.method, vars.reason ?? '');
    },
    onSuccess: async () => {
      setFeedbackError(null);
      setFeedbackSuccess('Ingreso registrado correctamente.');
      await invalidateAll();
      if (qrInput.trim()) {
        try {
          const refreshed = await resolveCheckInByToken(eventId, qrInput.trim());
          setResolvedGroup(refreshed);
        } catch {
          // Ignore refresh error if user already changed input
        }
      }
    },
    onError: (err: unknown) => {
      setFeedbackSuccess(null);
      setFeedbackError(err instanceof Error ? err.message : 'Error al registrar ingreso.');
    },
  });

  const revertMutation = useMutation({
    mutationFn: async () => {
      if (!revertTarget) throw new Error('Invitado no seleccionado.');
      const reason = revertReason.trim();
      if (reason.length < 3) {
        throw new Error('Ingresa un motivo claro de auditoría (mínimo 3 caracteres).');
      }
      return revertGuestCheckIn(eventId, revertTarget.id, reason);
    },
    onSuccess: async () => {
      setRevertTarget(null);
      setRevertReason('');
      setFeedbackError(null);
      setFeedbackSuccess('Check-in revertido con registro en bitácora de auditoría.');
      await invalidateAll();
      if (qrInput.trim()) {
        try {
          const refreshed = await resolveCheckInByToken(eventId, qrInput.trim());
          setResolvedGroup(refreshed);
        } catch {
          // Ignore
        }
      }
    },
    onError: (err: unknown) => {
      setFeedbackError(err instanceof Error ? err.message : 'No se pudo revertir el check-in.');
    },
  });

  const startScanner = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Tu navegador o dispositivo no soporta acceso a cámara web.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScannerOpen(true);

      const scanLoop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;

        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imgData.data, imgData.width, imgData.height);
            if (decoded?.data) {
              setQrInput(decoded.data);
              stopScanner();
              resolveTokenMutation.mutate(decoded.data);
              return;
            }
          }
        }

        rafRef.current = requestAnimationFrame(scanLoop);
      };

      setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          void videoRef.current.play().then(() => {
            rafRef.current = requestAnimationFrame(scanLoop);
          });
        }
      }, 100);
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `No se pudo iniciar la cámara: ${err.message}`
          : 'Permiso de cámara denegado o dispositivo no disponible.',
      );
      stopScanner();
    }
  };

  const guests = data?.guests ?? [];
  const auditLogs = data?.auditLogs ?? [];

  const stats = useMemo(() => {
    const total = guests.length;
    const confirmed = guests.filter((g) => g.attendance_status === 'confirmed').length;
    const checkedIn = guests.filter((g) => g.checkIn?.status === 'checked_in').length;
    const pendingArrival = guests.filter(
      (g) => g.attendance_status !== 'declined' && g.checkIn?.status !== 'checked_in',
    ).length;
    return { total, confirmed, checkedIn, pendingArrival };
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return guests.filter((g) => {
      const ciStatus = g.checkIn?.status ?? 'pending';
      if (statusFilter !== 'all' && ciStatus !== statusFilter) return false;
      if (q) {
        const hay = `${g.full_name} ${g.groupName} ${g.tableLabel ?? ''} ${g.categoryLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [guests, searchTerm, statusFilter]);

  const guestNameById = useMemo(
    () => new Map(guests.map((g) => [g.id, g.full_name])),
    [guests],
  );

  if (isLoading) {
    return (
      <div className="rounded-3xl border border-graphite/10 bg-white p-8 text-center text-sm text-graphite/60">
        Cargando módulo de recepción y check-in...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Error al cargar recepción: {error instanceof Error ? error.message : 'Error desconocido'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header / KPI */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-graphite/55">Total registrados</p>
            <p className="mt-1 font-serif text-2xl text-graphite">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-graphite/55">Confirmados RSVP</p>
            <p className="mt-1 font-serif text-2xl text-emerald-700">{stats.confirmed}</p>
          </div>
          <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-graphite/55">Ya ingresaron</p>
            <p className="mt-1 font-serif text-2xl text-emeraldDeep">{stats.checkedIn}</p>
          </div>
          <div className="rounded-2xl border border-graphite/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-graphite/55">Pendientes ingreso</p>
            <p className="mt-1 font-serif text-2xl text-champagne-dark">{stats.pendingArrival}</p>
          </div>
        </div>

        {!standalone && (
          <Link
            to={`/admin/events/${eventId}/checkin`}
            className="rounded-full border border-emeraldDeep/30 bg-white px-4 py-2.5 text-xs font-medium text-emeraldDeep shadow-sm hover:bg-emeraldDeep/5"
          >
            Abrir pantalla dedicada de recepción →
          </Link>
        )}
      </div>

      {/* Feedback alerts */}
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

      {/* QR / Token Scanner Panel */}
      <div className="rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg text-emeraldDeep">Validación por código QR o token</h3>
            <p className="text-xs text-graphite/60">
              Escanea el pase QR del invitado con la cámara o pega el enlace/token para validar su ingreso y mesa.
            </p>
          </div>
          <button
            type="button"
            onClick={() => (scannerOpen ? stopScanner() : void startScanner())}
            className="rounded-full bg-emeraldDeep px-4 py-2 text-xs font-medium text-white hover:bg-emeraldDeep/90"
          >
            {scannerOpen ? 'Detener cámara' : 'Escanear QR con cámara'}
          </button>
        </div>

        {cameraError && (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {cameraError}
          </div>
        )}

        {scannerOpen && (
          <div className="mt-4 overflow-hidden rounded-2xl border border-emeraldDeep/20 bg-black p-2">
            <video ref={videoRef} playsInline muted className="mx-auto max-h-64 rounded-xl" />
            <canvas ref={canvasRef} className="hidden" />
            <p className="mt-2 text-center text-[11px] text-white/75">
              Apunta la cámara al código QR de la invitación...
            </p>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (qrInput.trim()) resolveTokenMutation.mutate(qrInput.trim());
          }}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="text"
            value={qrInput}
            onChange={(e) => setQrInput(e.target.value)}
            placeholder="Pega aquí la URL con ?t=... o el token de la invitación"
            className="flex-1 rounded-xl border border-graphite/20 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
          />
          <button
            type="submit"
            disabled={resolveTokenMutation.isPending || !qrInput.trim()}
            className="rounded-xl bg-champagne px-5 py-2 text-xs font-semibold text-white hover:bg-champagne-dark disabled:opacity-50"
          >
            {resolveTokenMutation.isPending ? 'Validando...' : 'Validar pase'}
          </button>
        </form>

        {/* Resolved Group Card */}
        {resolvedGroup && (
          <div className="mt-4 rounded-2xl border border-emeraldDeep/20 bg-ivory-soft p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-emeraldDeep/70">
                  Grupo autorizado · {resolvedGroup.group.category_label}
                </p>
                <h4 className="font-serif text-lg text-emeraldDeep">{resolvedGroup.group.group_name}</h4>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-graphite shadow-sm">
                Cupos: {resolvedGroup.group.authorized_quota}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {resolvedGroup.guests.map((g) => {
                const alreadyIn = g.check_in_status === 'checked_in';
                return (
                  <div
                    key={g.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-graphite/10 bg-white px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-medium text-graphite">{g.full_name}</p>
                      <p className="text-xs text-graphite/60">
                        {g.table_number
                          ? `Mesa #${g.table_number} (${g.table_name})`
                          : 'Sin mesa asignada'}{' '}
                        · RSVP: {g.attendance_status}
                      </p>
                    </div>
                    {alreadyIn ? (
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                        Ya ingresó
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={checkInMutation.isPending}
                        onClick={() => checkInMutation.mutate({ guestId: g.id, method: 'qr' })}
                        className="rounded-full bg-emeraldDeep px-4 py-1.5 text-xs font-medium text-white hover:bg-emeraldDeep/90 disabled:opacity-50"
                      >
                        Registrar ingreso QR
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Guest List + Check-in Controls */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-serif text-lg text-emeraldDeep">Lista de recepción</h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre, familia o mesa..."
                className="rounded-xl border border-graphite/15 px-3 py-1.5 text-xs focus:border-champagne focus:outline-none"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="rounded-xl border border-graphite/15 bg-white px-3 py-1.5 text-xs text-graphite focus:border-champagne focus:outline-none"
              >
                <option value="all">Todos</option>
                <option value="pending">Pendientes de ingreso</option>
                <option value="checked_in">Ingresados</option>
                <option value="reverted">Revertidos</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            {filteredGuests.length === 0 ? (
              <p className="rounded-2xl bg-ivory-soft p-6 text-center text-xs text-graphite/60">
                No hay invitados que coincidan con tu búsqueda.
              </p>
            ) : (
              filteredGuests.map((guest) => {
                const isCheckedIn = guest.checkIn?.status === 'checked_in';
                const isReverted = guest.checkIn?.status === 'reverted';

                return (
                  <div
                    key={guest.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-graphite/10 bg-ivory-soft/40 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-graphite">{guest.full_name}</p>
                        {isCheckedIn && (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                            Ingresado ({guest.checkIn?.method.toUpperCase()})
                          </span>
                        )}
                        {isReverted && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            Revertido
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-graphite/60">
                        {guest.groupName} · {guest.categoryLabel} ·{' '}
                        <span className="font-medium text-emeraldDeep">
                          {guest.tableLabel ?? 'Sin mesa asignada'}
                        </span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isCheckedIn ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRevertTarget(guest);
                            setRevertReason('');
                          }}
                          className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                        >
                          Revertir ingreso
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={checkInMutation.isPending}
                          onClick={() => checkInMutation.mutate({ guestId: guest.id, method: 'manual' })}
                          className="rounded-full bg-emeraldDeep px-4 py-1.5 text-xs font-medium text-white hover:bg-emeraldDeep/90 disabled:opacity-50"
                        >
                          Check-in manual
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Audit Log Feed */}
        <div className="space-y-3 rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm lg:col-span-4">
          <h3 className="font-serif text-lg text-emeraldDeep">Bitácora de auditoría</h3>
          <p className="text-xs text-graphite/60">
            Registro inmutable de ingresos, reversiones y reingresos realizados en puerta.
          </p>

          <div className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
            {auditLogs.length === 0 ? (
              <p className="rounded-2xl bg-ivory-soft p-4 text-center text-xs text-graphite/55">
                Aún no hay movimientos registrados.
              </p>
            ) : (
              auditLogs.map((log) => {
                const actionLabel =
                  log.action === 'check_in'
                    ? 'Ingreso'
                    : log.action === 'revert'
                      ? 'Reversión'
                      : 'Reingreso';
                const badgeClass =
                  log.action === 'revert'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-800';
                return (
                  <div key={log.id} className="rounded-2xl border border-graphite/10 bg-ivory-soft/50 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-graphite">
                        {guestNameById.get(log.guest_id) ?? 'Invitado'}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}>
                        {actionLabel}
                      </span>
                    </div>
                    {log.reason && <p className="mt-1 text-graphite/75">Motivo: {log.reason}</p>}
                    <p className="mt-1 text-[10px] text-graphite/50">
                      {new Date(log.created_at).toLocaleString()}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Audited Revert Modal */}
      {revertTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-xl text-emeraldDeep">Revertir check-in</h3>
            <p className="mt-1 text-xs text-graphite/70">
              Estás por revertir el ingreso de <strong>{revertTarget.full_name}</strong>. Esta acción queda
              registrada en auditoría.
            </p>

            <label className="mt-4 block text-xs font-medium text-graphite/80">
              Motivo de la reversión (obligatorio)
            </label>
            <textarea
              rows={3}
              value={revertReason}
              onChange={(e) => setRevertReason(e.target.value)}
              placeholder="Ej. Error al marcar homónimo / Salió antes de iniciar..."
              className="mt-1 w-full rounded-xl border border-graphite/20 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRevertTarget(null);
                  setRevertReason('');
                }}
                className="rounded-full border border-graphite/20 px-4 py-2 text-xs font-medium text-graphite hover:bg-ivory-muted"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={revertMutation.isPending || revertReason.trim().length < 3}
                onClick={() => revertMutation.mutate()}
                className="rounded-full bg-amber-600 px-5 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {revertMutation.isPending ? 'Revirtiendo...' : 'Confirmar reversión'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
