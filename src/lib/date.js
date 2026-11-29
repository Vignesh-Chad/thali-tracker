/** All dates in the app are local calendar dates as 'YYYY-MM-DD' strings. */

const pad = (n) => String(n).padStart(2, '0');

export function toISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today() {
  return toISODate(new Date());
}

/** Parse 'YYYY-MM-DD' as a LOCAL date (new Date('2026-11-29') would be UTC). */
export function parseISODate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso, n) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function isValidISODate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toISODate(parseISODate(s)) === s;
}

/** "Sun, 29 Nov" (adds the year when it isn't the current year). */
export function formatDayLabel(iso, now = new Date()) {
  const d = parseISODate(iso);
  const opts = { weekday: 'short', day: 'numeric', month: 'short' };
  if (d.getFullYear() !== now.getFullYear()) opts.year = 'numeric';
  return d.toLocaleDateString('en-IN', opts);
}

/** "Today" / "Yesterday" / "Tomorrow" / null. */
export function relativeDayName(iso, todayIso = today()) {
  if (iso === todayIso) return 'Today';
  if (iso === addDays(todayIso, -1)) return 'Yesterday';
  if (iso === addDays(todayIso, 1)) return 'Tomorrow';
  return null;
}
