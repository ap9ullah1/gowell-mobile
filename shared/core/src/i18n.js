/** Language helpers shared by every screen. Arabic is the default; every visible text exists in both languages. */
import { brandify } from "./brand.js";
export const LANGS = ["ar", "en"];
export const DEFAULT_LANG = "ar";
/** @typedef {"ar" | "en"} Lang */
/** @typedef {{ ar: string, en: string }} L10n */
/** The text in a language, or the other one if (against the rules) it is missing. {{brand}} becomes the brand name. */
export const tr = (l, lang) => brandify(l[lang] ?? l[lang === "ar" ? "en" : "ar"] ?? "", lang);
export const otherLang = (lang) => (lang === "ar" ? "en" : "ar");
export const dirOf = (lang) => (lang === "ar" ? "rtl" : "ltr");
export const isLang = (x) => x === "ar" || x === "en";
/** First supported language in a list such as navigator.languages ("en-GB", "ar-EG"), else the default. */
export const pickLang = (list = []) => { for (const l of list) { const c = String(l).slice(0, 2).toLowerCase(); if (isLang(c)) return c; } return DEFAULT_LANG; };
