import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const WEEKDAYS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES_STEP = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export interface LocalParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour12: number; // 1..12
  minute: number; // 0..59
  period: 'AM' | 'PM';
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function safeTimezone(tz?: string | null): string {
  const candidate = (tz || '').trim() || 'America/Bogota';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(new Date());
    return candidate;
  } catch {
    return 'America/Bogota';
  }
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function isoToLocalParts(iso: string | null | undefined, tz?: string | null): LocalParts | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const timeZone = safeTimezone(tz);
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const map: Record<string, number> = {};
  for (const part of fmt.formatToParts(date)) {
    if (part.type !== 'literal') map[part.type] = Number(part.value);
  }
  const hour24 = (map.hour ?? 0) % 24;
  const period: 'AM' | 'PM' = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return {
    year: map.year ?? 2026,
    month: map.month ?? 1,
    day: map.day ?? 1,
    hour12,
    minute: map.minute ?? 0,
    period,
  };
}

/**
 * Convierte fecha y hora local en la zona horaria IANA indicada a ISO UTC exacto,
 * sin desplazamientos de un día ni dependencia de la zona horaria del navegador.
 */
export function localPartsToIso(parts: LocalParts, tz?: string | null): string {
  const timeZone = safeTimezone(tz);
  const hour24 =
    parts.period === 'AM'
      ? parts.hour12 === 12 ? 0 : parts.hour12
      : parts.hour12 === 12 ? 12 : parts.hour12 + 12;

  const targetUtcMs = Date.UTC(parts.year, parts.month - 1, parts.day, hour24, parts.minute, 0, 0);
  // 2-step fixed-point refinement for exact IANA offset (handles DST if any)
  let guess = targetUtcMs;
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  for (let i = 0; i < 2; i++) {
    const map: Record<string, number> = {};
    for (const p of fmt.formatToParts(new Date(guess))) {
      if (p.type !== 'literal') map[p.type] = Number(p.value);
    }
    const shownMs = Date.UTC(
      map.year ?? parts.year,
      (map.month ?? parts.month) - 1,
      map.day ?? parts.day,
      (map.hour ?? 0) % 24,
      map.minute ?? 0,
      map.second ?? 0,
      0,
    );
    guess += targetUtcMs - shownMs;
  }
  return new Date(guess).toISOString();
}

export function formatDateCol(parts: LocalParts | null): string {
  if (!parts) return '';
  return `${pad2(parts.day)}/${pad2(parts.month)}/${parts.year}`;
}

export function formatTimeCol(parts: LocalParts | null): string {
  if (!parts) return '';
  return `${pad2(parts.hour12)}:${pad2(parts.minute)} ${parts.period}`;
}

function parseManualDate(raw: string): { year: number; month: number; day: number } | null {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < 2020 || year > 2050 || month < 1 || month > 12) return null;
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}

function parseManualTime(raw: string): { hour12: number; minute: number; period: 'AM' | 'PM' } | null {
  const cleaned = raw.trim().toUpperCase().replace(/\./g, '').replace(/\s+/g, ' ');
  // 12-hour format: hh:mm AM/PM
  const m12 = cleaned.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (m12) {
    const h = Number(m12[1]);
    const min = Number(m12[2]);
    if (h < 1 || h > 12 || min < 0 || min > 59) return null;
    return { hour12: h, minute: min, period: m12[3] as 'AM' | 'PM' };
  }
  // 24-hour format fallback: HH:mm
  const m24 = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h = Number(m24[1]);
    const min = Number(m24[2]);
    if (h < 0 || h > 23 || min < 0 || min > 59) return null;
    const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return { hour12, minute: min, period };
  }
  return null;
}

interface ColombianDateTimePickerProps {
  label?: string;
  value: string | null | undefined;
  timezone?: string | null;
  onChange: (iso: string | null) => void;
}

export function ColombianDateTimePicker({
  label = 'Fecha y Hora del Evento',
  value,
  timezone,
  onChange,
}: ColombianDateTimePickerProps) {
  const tz = safeTimezone(timezone);
  const parsed = useMemo(() => isoToLocalParts(value, tz), [value, tz]);

  const [dateInput, setDateInput] = useState(() => formatDateCol(parsed));
  const [timeInput, setTimeInput] = useState(() => formatTimeCol(parsed));
  const [dateError, setDateError] = useState<string | null>(null);
  const [timeError, setTimeError] = useState<string | null>(null);
  const [openPopover, setOpenPopover] = useState<'none' | 'calendar' | 'time'>('none');

  const nowParts = useMemo(() => isoToLocalParts(new Date().toISOString(), tz)!, [tz]);
  const [viewYear, setViewYear] = useState(() => parsed?.year ?? nowParts.year);
  const [viewMonth, setViewMonth] = useState(() => parsed?.month ?? nowParts.month);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDateInput(formatDateCol(parsed));
    setTimeInput(formatTimeCol(parsed));
    setDateError(null);
    setTimeError(null);
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
  }, [parsed]);

  useEffect(() => {
    if (openPopover === 'none') return;
    function onDocPointer(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpenPopover('none');
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenPopover('none');
    }
    document.addEventListener('mousedown', onDocPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [openPopover]);

  function commitParts(next: LocalParts) {
    setDateError(null);
    setTimeError(null);
    onChange(localPartsToIso(next, tz));
  }

  function handleDateManualChange(raw: string) {
    setDateInput(raw);
    if (!raw.trim()) {
      setDateError(null);
      onChange(null);
      return;
    }
    const d = parseManualDate(raw);
    if (!d) {
      setDateError('Usa el formato DD/MM/AAAA (ej. 19/12/2027).');
      return;
    }
    setDateError(null);
    const baseTime = parsed ?? { hour12: 7, minute: 0, period: 'PM' as const };
    commitParts({ ...baseTime, ...d });
  }

  function handleTimeManualChange(raw: string) {
    setTimeInput(raw);
    if (!raw.trim()) {
      setTimeError(null);
      return;
    }
    const t = parseManualTime(raw);
    if (!t) {
      setTimeError('Usa el formato hh:mm AM/PM (ej. 07:00 PM o 19:00).');
      return;
    }
    setTimeError(null);
    const baseDate = parsed ?? { year: nowParts.year, month: nowParts.month, day: nowParts.day };
    commitParts({ ...baseDate, ...t });
  }

  function selectCalendarDay(day: number) {
    const baseTime = parsed ?? { hour12: 7, minute: 0, period: 'PM' as const };
    commitParts({ ...baseTime, year: viewYear, month: viewMonth, day });
    setOpenPopover('none');
  }

  function updateVisualTime(patch: Partial<Pick<LocalParts, 'hour12' | 'minute' | 'period'>>) {
    const base: LocalParts = parsed ?? {
      year: nowParts.year,
      month: nowParts.month,
      day: nowParts.day,
      hour12: 7,
      minute: 0,
      period: 'PM',
    };
    commitParts({ ...base, ...patch });
  }

  function prevMonth() {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => Math.max(2020, y - 1));
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => Math.min(2050, y + 1));
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  // Build Monday-first calendar cells
  const firstWeekday = (new Date(Date.UTC(viewYear, viewMonth - 1, 1)).getUTCDay() + 6) % 7;
  const totalDays = daysInMonth(viewYear, viewMonth);
  const calendarCells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];

  const activeTime = parsed ?? { hour12: 7, minute: 0, period: 'PM' as const };

  return (
    <div ref={containerRef} className="relative space-y-1.5 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#292D35]">
          {label}
        </label>
        <span className="text-[10px] font-medium text-[#666B75]">
          Formato DD/MM/AAAA · {tz}
        </span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {/* Fecha manual + botón calendario */}
        <div>
          <div className="relative flex items-center">
            <input
              type="text"
              inputMode="numeric"
              aria-label="Fecha del evento (DD/MM/AAAA)"
              value={dateInput}
              onChange={(e) => handleDateManualChange(e.target.value)}
              placeholder="DD/MM/AAAA"
              className={`w-full rounded-xl border bg-white py-2.5 pl-3.5 pr-10 text-sm font-medium text-[#292D35] placeholder:text-[#8A8F99] transition focus:outline-none focus:ring-2 focus:ring-[#C5A572]/35 ${
                dateError ? 'border-rose-500' : 'border-[#D4D7DD] focus:border-[#C5A572]'
              }`}
            />
            <button
              type="button"
              aria-label="Abrir calendario visual"
              aria-expanded={openPopover === 'calendar'}
              onClick={() => setOpenPopover((p) => (p === 'calendar' ? 'none' : 'calendar'))}
              className={`absolute right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
                openPopover === 'calendar'
                  ? 'bg-[#202227] text-[#FAF7F2]'
                  : 'text-[#545963] hover:bg-[#F1F3F6] hover:text-[#202227]'
              }`}
            >
              <Calendar className="h-4 w-4" />
            </button>
          </div>
          {dateError && <p className="mt-1 text-[11px] font-medium text-rose-700">{dateError}</p>}
        </div>

        {/* Hora manual + botón selector AM/PM */}
        <div>
          <div className="relative flex items-center">
            <input
              type="text"
              aria-label="Hora del evento (hh:mm AM/PM)"
              value={timeInput}
              onChange={(e) => handleTimeManualChange(e.target.value)}
              placeholder="07:00 PM"
              className={`w-full rounded-xl border bg-white py-2.5 pl-3.5 pr-10 text-sm font-medium text-[#292D35] placeholder:text-[#8A8F99] transition focus:outline-none focus:ring-2 focus:ring-[#C5A572]/35 ${
                timeError ? 'border-rose-500' : 'border-[#D4D7DD] focus:border-[#C5A572]'
              }`}
            />
            <button
              type="button"
              aria-label="Abrir selector visual de hora"
              aria-expanded={openPopover === 'time'}
              onClick={() => setOpenPopover((p) => (p === 'time' ? 'none' : 'time'))}
              className={`absolute right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
                openPopover === 'time'
                  ? 'bg-[#202227] text-[#FAF7F2]'
                  : 'text-[#545963] hover:bg-[#F1F3F6] hover:text-[#202227]'
              }`}
            >
              <Clock className="h-4 w-4" />
            </button>
          </div>
          {timeError && <p className="mt-1 text-[11px] font-medium text-rose-700">{timeError}</p>}
        </div>
      </div>

      {/* Popover Calendario Visual */}
      {openPopover === 'calendar' && (
        <div
          role="dialog"
          aria-label="Calendario de fecha del evento"
          className="absolute left-0 top-full z-40 mt-2 w-full max-w-[320px] rounded-2xl border border-[#D9DCE2] bg-white p-3.5 shadow-xl animate-in fade-in duration-150"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Mes anterior"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E3E5E9] text-[#292D35] hover:bg-[#F5F6F8]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Mes"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="rounded-lg border border-[#E3E5E9] bg-[#FAF7F2] px-2 py-1 text-xs font-bold text-[#292D35]"
              >
                {MONTHS_ES.map((m, idx) => (
                  <option key={m} value={idx + 1}>{m}</option>
                ))}
              </select>
              <select
                aria-label="Año"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="rounded-lg border border-[#E3E5E9] bg-[#FAF7F2] px-2 py-1 text-xs font-bold text-[#292D35]"
              >
                {Array.from({ length: 16 }, (_, i) => 2025 + i).map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Mes siguiente"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E3E5E9] text-[#292D35] hover:bg-[#F5F6F8]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase text-[#666B75]">
            {WEEKDAYS_ES.map((d) => (
              <span key={d} className="py-1">{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((day, idx) => {
              if (!day) return <span key={`empty-${idx}`} />;
              const isSelected =
                parsed?.year === viewYear && parsed?.month === viewMonth && parsed?.day === day;
              const isToday =
                nowParts.year === viewYear && nowParts.month === viewMonth && nowParts.day === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => selectCalendarDay(day)}
                  className={`h-8 rounded-lg text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-[#202227] text-[#FAF7F2] ring-2 ring-[#C5A572]'
                      : isToday
                        ? 'border border-[#C5A572] bg-[#FAF7F2] text-[#292D35]'
                        : 'text-[#292D35] hover:bg-[#F3ECE1]'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Popover Selector Visual de Hora AM/PM */}
      {openPopover === 'time' && (
        <div
          role="dialog"
          aria-label="Selector visual de hora del evento"
          className="absolute right-0 top-full z-40 mt-2 w-full max-w-[320px] rounded-2xl border border-[#D9DCE2] bg-white p-3.5 shadow-xl animate-in fade-in duration-150"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold text-[#292D35]">Hora del evento (AM / PM)</span>
            <button
              type="button"
              onClick={() => setOpenPopover('none')}
              aria-label="Cerrar selector de hora"
              className="rounded-lg p-1 text-[#666B75] hover:bg-[#F5F6F8] hover:text-[#292D35]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* AM / PM */}
          <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F5F6F8] p-1">
            {(['AM', 'PM'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => updateVisualTime({ period: p })}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  activeTime.period === p
                    ? 'bg-[#202227] text-[#FAF7F2] shadow-sm'
                    : 'text-[#545963] hover:text-[#202227]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Horas */}
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#666B75]">Hora</p>
          <div className="mb-3 grid grid-cols-6 gap-1">
            {HOURS_12.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => updateVisualTime({ hour12: h })}
                className={`h-8 rounded-lg text-xs font-semibold transition ${
                  activeTime.hour12 === h
                    ? 'bg-[#C5A572] text-[#1E1B18]'
                    : 'bg-[#FAF7F2] text-[#292D35] hover:bg-[#EDE2D2]'
                }`}
              >
                {pad2(h)}
              </button>
            ))}
          </div>

          {/* Minutos */}
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#666B75]">Minutos</p>
          <div className="grid grid-cols-6 gap-1">
            {MINUTES_STEP.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  updateVisualTime({ minute: m });
                  setOpenPopover('none');
                }}
                className={`h-8 rounded-lg text-xs font-semibold transition ${
                  activeTime.minute === m
                    ? 'bg-[#202227] text-[#FAF7F2]'
                    : 'bg-[#FAF7F2] text-[#292D35] hover:bg-[#EDE2D2]'
                }`}
              >
                {pad2(m)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
