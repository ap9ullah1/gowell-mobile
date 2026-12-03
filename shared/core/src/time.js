/** Time in Egypt. Everything is stored as UTC epochs; rules and screens use Cairo wall-clock time through the time-zone database (daylight saving included). The week starts on Saturday. */
export const TZ = "Africa/Cairo";
const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", weekday: "short" });
const DOW = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Wall-clock time in Cairo for an epoch (ms): { date: "YYYY-MM-DD", hour, minute, dow (0 = Sunday), month: "YYYY-MM", ts }. */
export function cairo(ts = Date.now()) {
  const p = Object.fromEntries(fmt.formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: +p.hour, minute: +p.minute, dow: DOW[p.weekday], month: `${p.year}-${p.month}`, ts };
}
/** A date key plus n days, as a date key. */
export const addDaysKey = (key, n) => { const [y, m, d] = key.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
/** Day of the week of a date key (0 = Sunday). */
export const dowOf = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
/** Epoch (ms) of a Cairo wall-clock moment: date "YYYY-MM-DD" at hour h (0 to 24). */
export function cairoEpoch(key, h) {
  const [y, m, d] = key.split("-").map(Number);
  let guess = Date.UTC(y, m - 1, d, h, 0, 0) - 2 * 3600e3;
  for (let i = 0; i < 3; i++) { const c = cairo(guess), want = Date.UTC(y, m - 1, d, h, 0, 0), got = Date.UTC(+c.date.slice(0, 4), +c.date.slice(5, 7) - 1, +c.date.slice(8, 10), c.hour, c.minute, 0); guess += want - got; }
  return guess;
}
/** The week starts on Saturday in Egypt. Returns the key of this week's Saturday. */
export const weekStartKey = (key) => addDaysKey(key, -((dowOf(key) + 1) % 7));
