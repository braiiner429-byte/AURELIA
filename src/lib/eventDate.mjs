const EVENT_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

export function normalizeEventDate(value) {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const input = value.trim();
  const parts = EVENT_DATE_PATTERN.exec(input);
  if (!parts) return null;

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, , offset] = parts;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const calendar = new Date(0);
  calendar.setUTCHours(0, 0, 0, 0);
  calendar.setUTCFullYear(year, month - 1, day);
  if (calendar.getUTCFullYear() !== year || calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day) {
    return null;
  }

  if (hourText !== undefined) {
    const hour = Number(hourText);
    const minute = Number(minuteText);
    const second = Number(secondText ?? '0');
    if (hour > 23 || minute > 59 || second > 59) return null;
  }
  if (offset && offset !== 'Z') {
    const offsetParts = /[+-](\d{2}):?(\d{2})$/.exec(offset);
    if (!offsetParts || Number(offsetParts[1]) > 23 || Number(offsetParts[2]) > 59) return null;
  }

  return Number.isFinite(Date.parse(input)) ? input : null;
}

export function formatSafeEventDate(value, options = {}, locale = 'es-CO', timeZone = 'America/Bogota', fallback = 'Fecha por confirmar') {
  const normalized = normalizeEventDate(value);
  if (!normalized) return fallback;

  let safeTimeZone = timeZone || 'America/Bogota';
  try {
    new Intl.DateTimeFormat(locale, { timeZone: safeTimeZone });
  } catch {
    safeTimeZone = 'America/Bogota';
  }

  try {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone: safeTimeZone }).format(new Date(normalized));
  } catch {
    return fallback;
  }
}

export function toIsoEventDate(value) {
  if (value == null || value === '') return null;
  const normalized = normalizeEventDate(value);
  if (!normalized) throw new Error('La fecha del evento no es válida. Selecciona nuevamente una fecha completa.');
  return new Date(normalized).toISOString();
}
