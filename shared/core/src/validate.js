import { latin } from "./digits.js";

/** Egyptian mobile: 01 + 0/1/2/5 + 8 digits. Accepts spaces, +20, 0020 and Arabic digits; returns "" when invalid. */
export const normPhone = (x) => { let d = latin(x).replace(/[\s\-()]/g, ""); if (d.startsWith("+20")) d = "0" + d.slice(3); else if (d.startsWith("0020")) d = "0" + d.slice(4); else if (/^20\d{10}$/.test(d)) d = "0" + d.slice(2); return /^01[0125]\d{8}$/.test(d) ? d : ""; };
/** International mobile number: + and 8 to 15 digits (00 becomes +). Returns "+4479..." or "" when it does not look right. */
export const intlPhone = (x) => { let d = latin(x).replace(/[\s\-().]/g, ""); if (d.startsWith("00")) d = "+" + d.slice(2); return /^\+[1-9]\d{7,14}$/.test(d) ? d : ""; };
/** An Egyptian mobile when the person lives in Egypt; outside Egypt also an international number. */
export const phoneFor = (country, x) => normPhone(x) || (country !== "EG" ? intlPhone(x) : "");
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 120;
/** Empty is fine (birthday is optional); otherwise a real date, not in the future, from 1930. */
export const validBirthday = (v) => { if (!v) return true; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false; const d = new Date(v + "T00:00:00Z"); return !isNaN(d) && d <= new Date() && d.getUTCFullYear() >= 1930; };
/** 18 or older on the Cairo date `today` (YYYY-MM-DD). Empty passes (validBirthday and the form decide whether one is needed). */
export const isAdult = (v, today) => !v || `${Number(v.slice(0, 4)) + 18}${v.slice(4)}` <= today;
/** A map pin must fall inside Egypt's bounding box. */
export const inEgypt = (la, ln) => Number.isFinite(la) && Number.isFinite(ln) && la >= 21.5 && la <= 31.9 && ln >= 24.5 && ln <= 37;
export const validPassword = (p) => typeof p === "string" && p.length >= 8 && p.length <= 128;
