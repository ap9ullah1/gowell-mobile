/**
 * Display helpers, ported one for one from the web member app
 * (frontend/app/assets/app.js) so both say the same thing. Nothing here decides
 * a price, capacity or eligibility: the server does. Dates and hours are Cairo.
 */
import { fmtEgp } from '../shared/core/src/money.js';
import { addDaysKey, cairo, cairoEpoch, dowOf, weekStartKey } from '../shared/core/src/time.js';
import { BRAND } from '../shared/core/src/brand.js';
import { latin } from '../shared/core/src/digits.js';
import { t, tList, type Lang } from './i18n';

export const nm = (o: any, lang: Lang): string => (o ? (o[lang] ?? o.en ?? o.ar ?? '') : '');
export const money = (n: number, lang: Lang) => fmtEgp(Math.round(Number(n || 0) * 100) / 100, lang);
export const initials = (n: string) =>
  (n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

const locale = (lang: Lang) => (lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB');
/* Western digits in both languages: the phone's engine can ignore the `-u-nu-latn` hint, so convert as well. */
const date = (d: Date, lang: Lang, o: Intl.DateTimeFormatOptions) => latin(d.toLocaleString(locale(lang), o));
const keyDate = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
};

export function fmtH(h: number, lang: Lang) {
  h = ((h % 24) + 24) % 24;
  const pm = h >= 12;
  const x = h % 12 === 0 ? 12 : h % 12;
  return lang === 'ar' ? `${x} ${pm ? 'م' : 'ص'}` : `${x} ${pm ? 'PM' : 'AM'}`;
}
/* Left-to-right isolates keep "6 AM – 11 PM" in order inside Arabic text. */
export const rng = (a: number, b: number, lang: Lang) => `⁨${fmtH(a, lang)}⁩ – ⁨${fmtH(b, lang)}⁩`;
export const winTxt = (ws: [number, number][], lang: Lang) => ws.map(([a, b]) => rng(a, b, lang)).join(' / ');

export const todayKey = (ts = Date.now()) => cairo(ts).date;
/** A short day like "10 Dec", always with Western digits. */
export const shortDay = (ms: number, lang: Lang) => date(new Date(ms), lang, { day: 'numeric', month: 'short' });
/** Text a person wrote (a post, a comment, a message) reads in its own direction, not the screen's: the first letter decides. */
export const autoDir = (s: string): { writingDirection: 'rtl' | 'ltr' } => {
  const first = /[A-Za-z\u0590-\u08FF]/.exec(s || '')?.[0] ?? '';
  return { writingDirection: first && first.charCodeAt(0) >= 0x0590 ? 'rtl' : 'ltr' };
};
export function dateLabel(k: string, lang: Lang) {
  const today = todayKey();
  if (k === today) return t(lang, 'today');
  if (k === addDaysKey(today, 1)) return t(lang, 'tomorrow');
  return date(keyDate(k), lang, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}
export const shortDate = (k: string, lang: Lang) =>
  date(keyDate(k), lang, { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const dayName = (k: string, lang: Lang) => tList(lang, 'days')[dowOf(k)] ?? '';

export const stampDay = (ms: number, lang: Lang) =>
  date(new Date(ms), lang, { day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' });
export const monthYear = (ms: number, lang: Lang) =>
  date(new Date(ms), lang, { month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' });
export const cairoWhen = (ms: number, lang: Lang) =>
  date(new Date(ms), lang, {
    timeZone: 'Africa/Cairo', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  });
export const cairoClock = (ms: number) =>
  latin(new Date(ms).toLocaleTimeString('en-GB', {
    timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }));
export function ago(ts: number, lang: Lang) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return t(lang, 'justNow');
  if (m < 60) return t(lang, 'minAgo', { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return t(lang, 'hrAgo', { n: h });
  return t(lang, 'dayAgo', { n: Math.floor(h / 24) });
}

/* ---------- gym display rules (same as the web member app) ---------- */
export const hoursOn = (g: any, key: string): [number, number] => (dowOf(key) === 5 && g.hours.fri) || g.hours.all;
export function isOpenNow(g: any) {
  const n = cairo();
  const [a, b] = hoursOn(g, n.date);
  return n.hour >= a && n.hour < b;
}
export function visibleTo(g: any, gender: string) {
  if (g.type === 'mixed') return true;
  if (g.type === 'women') return gender === 'female';
  return gender === 'male' || !!g.womenHours;
}
export function entryWindows(g: any, gender: string, key: string): [number, number][] {
  const [a, b] = hoursOn(g, key);
  if (g.type === 'mixed') return [[a, b]];
  if (g.type === 'women') return gender === 'female' ? [[a, b]] : [];
  const w: [number, number] | null = g.womenHours
    ? [Math.max(a, g.womenHours[0]), Math.min(b, g.womenHours[1])]
    : null;
  const has = !!w && w[0] < w[1];
  if (gender === 'female') return has ? [w!] : [];
  return has ? ([[a, w![0]], [w![1], b]] as [number, number][]).filter((x) => x[0] < x[1]) : [[a, b]];
}

/* ---------- member display figures ---------- */
export function loyaltyVisits(me: any, g: any) {
  const today = todayKey();
  const inPeriod = (k: string) =>
    g.loyalty?.period === 'week'
      ? k >= weekStartKey(today) && k <= addDaysKey(weekStartKey(today), 6)
      : k.slice(0, 7) === today.slice(0, 7);
  return (me.bookings ?? []).filter((b: any) => b.gym === g.id && b.status === 'visited' && inPeriod(b.date)).length;
}
export const loyaltyPct = (me: any, g: any) =>
  g.loyalty && loyaltyVisits(me, g) >= g.loyalty.visits ? g.loyalty.pct : 0;
export function companyUsed(me: any) {
  const m = todayKey().slice(0, 7);
  return (me.bookings ?? []).filter((b: any) => b.co > 0 && b.status !== 'cancelled' && b.date.slice(0, 7) === m).length;
}
export const companyLeft = (me: any) => (me.company ? Math.max(0, me.company.cap - companyUsed(me)) : 0);

/* ---------- bookings ---------- */
export const bookingStart = (b: any) => cairoEpoch(b.date, b.opens);
export const bookingEnd = (b: any) => cairoEpoch(b.date, b.closes);
export const shownStatus = (b: any, now = Date.now()) =>
  b.status === 'upcoming' && bookingEnd(b) < now ? 'missed' : b.status;

/* ---------- links out of the app ---------- */
export const mapsUrl = (g: any) => `https://www.google.com/maps/search/?api=1&query=${g.lat},${g.lng}`;
/** The session day (opening to closing, Cairo time) as a calendar entry. */
export function calendarUrl(b: any, g: any, lang: Lang) {
  const day = b.date.replace(/-/g, '');
  const hh = (h: number) => `${String(Math.min(h, 23)).padStart(2, '0')}${h >= 24 ? '5959' : '0000'}`;
  const q = [
    ['action', 'TEMPLATE'],
    ['text', `${BRAND.name[lang]} · ${nm(g, lang)}`],
    ['dates', `${day}T${hh(b.opens)}/${day}T${hh(b.closes)}`],
    ['ctz', 'Africa/Cairo'],
    ['location', nm(g.address, lang)],
    ['details', `${t(lang, 'tkRef')} ${b.id}`],
  ];
  return `https://calendar.google.com/calendar/render?${q.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
}
