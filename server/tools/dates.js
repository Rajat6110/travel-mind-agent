// Date helpers that work on plain YYYY-MM-DD strings in UTC to avoid timezone drift.

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISO(date) {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso, n) {
  const d = parseISO(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}

export function daysBetween(fromIso, toIso) {
  return Math.round((parseISO(toIso) - parseISO(fromIso)) / 86_400_000);
}

export function monthOf(iso) {
  return Number(iso.slice(5, 7));
}

export function todayISO() {
  const now = new Date();
  // Use India Standard Time for "today" (UTC+5:30).
  return toISO(new Date(now.getTime() + 330 * 60_000));
}

export function isValidISO(iso) {
  return typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(parseISO(iso).getTime());
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function monthName(m) {
  return MONTHS[m - 1];
}
