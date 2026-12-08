/**
 * Conference time helpers. Everything in the program is Honolulu wall-clock time
 * (HST, UTC-10, no daylight saving), independent of the attendee's phone timezone.
 */
const HST_OFFSET_MS = 10 * 60 * 60 * 1000;

/** Moments used by preview mode to demo the live experience before December. */
export const PREVIEW_MOMENTS = [
  { label: 'Tue 8:40 · Plenary', date: '2026-12-15', time: '08:40' },
  { label: 'Tue 10:41 · RI sessions', date: '2026-12-15', time: '10:41' },
  { label: 'Wed 14:05 · Afternoon', date: '2026-12-16', time: '14:05' },
  { label: 'Thu 17:50 · Awards next', date: '2026-12-17', time: '17:50' },
];

/** Epoch milliseconds for a Honolulu date (YYYY-MM-DD) and time (HH:MM). */
export function hstToEpoch(date: string, hm: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = hm.split(':').map(Number);
  return Date.UTC(y, m - 1, d, h, min) + HST_OFFSET_MS;
}

/** Honolulu wall-clock parts for an epoch. */
export function hstParts(epoch: number) {
  const iso = new Date(epoch - HST_OFFSET_MS).toISOString();
  return { date: iso.slice(0, 10), hm: iso.slice(11, 16) };
}

export function minutesOf(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}

export function formatTime(hm: string | null | undefined, use24h: boolean): string {
  if (!hm) return '';
  if (use24h) return hm;
  const [h, m] = hm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatRange(start: string | null, end: string | null, use24h: boolean): string {
  if (!start) return '';
  if (!end) return formatTime(start, use24h);
  if (!use24h) {
    const sameHalf = Number(start.slice(0, 2)) >= 12 === Number(end.slice(0, 2)) >= 12;
    const s = formatTime(start, false);
    return `${sameHalf ? s.replace(/ (AM|PM)$/, '') : s} – ${formatTime(end, false)}`;
  }
  return `${start} – ${end}`;
}

export function durationLabel(start: string | null, end: string | null): string {
  if (!start || !end) return '';
  const mins = minutesOf(end) - minutesOf(start);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function formatDate(date: string, opts: { weekday?: boolean } = {}): string {
  const [y, m, d] = date.split('-').map(Number);
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${opts.weekday ? `${wd}, ` : ''}${MONTHS[m - 1]} ${d}`;
}

export function relativeFromNow(epoch: number, now: number): string {
  const diff = Math.round((epoch - now) / 60000);
  const abs = Math.abs(diff);
  const unit =
    abs < 60 ? `${abs} min` : abs < 60 * 48 ? `${Math.round(abs / 60)} h` : `${Math.round(abs / 1440)} days`;
  if (abs < 1) return 'now';
  return diff > 0 ? `in ${unit}` : `${unit} ago`;
}

export function agoLabel(iso: string | null | undefined, now: number): string {
  if (!iso) return 'never';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  return relativeFromNow(t, now);
}
