const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

export function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function validateReading(body = {}) {
  const { date, slot, value } = body;
  if ((value === '' || value === null || value === undefined) && value !== 0) return 'Please enter a glucose value.';
  if (!Number.isInteger(Number(value)) || Number(value) < 40 || Number(value) > 600) return 'Value must be between 40 and 600 mg/dl.';
  if (!isCalendarDate(date)) return 'Please enter a valid date.';
  const today = new Date();
  const isoToday = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())).toISOString().slice(0, 10);
  if (date > isoToday) return 'Date cannot be in the future.';
  if (!slots.includes(slot)) return 'Please choose a valid time slot.';
  return null;
}
