// Dates as YYYY-MM-DD in the phone's local time zone.
export function localDay(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Monday of the current week. */
export function startOfWeek(d = new Date()): string {
  const copy = new Date(d);
  const offset = (copy.getDay() + 6) % 7; // Monday = 0
  copy.setDate(copy.getDate() - offset);
  return localDay(copy);
}
