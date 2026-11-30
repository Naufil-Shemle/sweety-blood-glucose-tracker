const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

export function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function todayInTimeZone(timeZone = 'UTC', now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${part.year}-${part.month}-${part.day}`;
}

export function validateReading(body = {}, now = new Date()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Please enter a valid reading.';
  const { date, slot, value, timeZone = 'UTC' } = body;
  if ((value === '' || value === null || value === undefined) && value !== 0) return 'Please enter a glucose value.';
  if (!Number.isInteger(Number(value)) || Number(value) < 40 || Number(value) > 600) return 'Value must be between 40 and 600 mg/dl.';
  if (!isCalendarDate(date)) return 'Please enter a valid date.';
  if (typeof timeZone !== 'string' || timeZone.length > 64) return 'Please provide a valid time zone.';
  let today;
  try {
    today = todayInTimeZone(timeZone, now);
  } catch {
    return 'Please provide a valid time zone.';
  }
  if (date > today) return 'Date cannot be in the future.';
  if (!slots.includes(slot)) return 'Please choose a valid time slot.';
  return null;
}
