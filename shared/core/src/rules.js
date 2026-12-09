/** Pure business rules and limits. The server is the only place that decides with them; screens may use them to explain or preview.
 *  The platform works by SESSION: one booking = one entry on one day at one gym, at the gym's price for a session. There is no hour slot and no length. */
export const LIMITS = { maxBookAhead: 14, qrSeconds: 20, priceMin: 20, priceMax: 1000, minTopupEgp: 50, maxTopupEgp: 20000, lateGraceMinutes: 20, capacityMax: 500 };
export const GENDERS = ["male", "female"];
export const GYM_TYPES = ["mixed", "men", "women"];

import { dowOf } from "./time.js";
/** Opening hours of a gym for a date key: Friday may differ. */
export const hoursOn = (g, key) => (dowOf(key) === 5 && g.hours.fri) || g.hours.all;
/** Is this hour open to this gender at this gym? Mixed: all. Women: women only. Men: men only, except the women-only window. */
export function allowedAt(g, h, gender) {
  if (g.type === "mixed") return true;
  if (g.type === "women") return gender === "female";
  const inW = g.womenHours && h >= g.womenHours[0] && h < g.womenHours[1];
  return gender === "male" ? !inW : !!inW;
}
/** The parts of the opening hours on a date in which this person may enter: [[from, to], ...]. A session is valid in these windows; empty = this person cannot enter that gym. */
export function entryWindows(g, gender, key) {
  const [a, b] = hoursOn(g, key);
  if (g.type === "mixed") return [[a, b]];
  if (g.type === "women") return gender === "female" ? [[a, b]] : [];
  const w = g.womenHours ? [Math.max(a, g.womenHours[0]), Math.min(b, g.womenHours[1])] : null, has = !!w && w[0] < w[1];
  if (gender === "female") return has ? [w] : [];
  return has ? [[a, w[0]], [w[1], b]].filter((x) => x[0] < x[1]) : [[a, b]];
}
/** May this person walk in at this hour on this date? */
export const canEnterAt = (g, gender, key, hour) => entryWindows(g, gender, key).some(([x, y]) => hour >= x && hour < y);
/** Should a member of this gender see this gym at all? */
export const visibleTo = (g, gender) => { if (g.type === "mixed") return true; if (g.type === "women") return gender === "female"; return gender === "male" || !!g.womenHours; };
/** Quiet-day discount percent for a session on a date: the gym picks the days of the week (0 = Sunday ... 6 = Saturday) and the percent. */
export const offerPct = (g, key) => (g.offer && Array.isArray(g.offer.days) && g.offer.days.includes(dowOf(key)) ? g.offer.pct : 0);
