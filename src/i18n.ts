import { BRAND } from '../shared/core/src/brand.js';
import ar from '../shared/i18n/member.ar.json';
import en from '../shared/i18n/member.en.json';

export type Lang = 'ar' | 'en';
export const LANGS: Lang[] = ['ar', 'en'];

const dicts: Record<Lang, Record<string, string | string[]>> = {
  ar: ar as Record<string, string | string[]>,
  en: en as Record<string, string | string[]>,
};

/** Every visible string comes from the shared member string files (both languages, {{brand}} filled). */
export function t(lang: Lang, key: string, vars: Record<string, unknown> = {}): string {
  const raw = dicts[lang][key] ?? dicts.en[key] ?? key;
  let s = Array.isArray(raw) ? raw.join(' ') : raw;
  s = s.replace(/\{\{brand\}\}/g, BRAND.name[lang]);
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v ?? ''));
  return s;
}

/** A list string (weekday names). */
export function tList(lang: Lang, key: string): string[] {
  const raw = dicts[lang][key] ?? dicts.en[key];
  return Array.isArray(raw) ? raw : [];
}

/** Localised server error: err_<code> from the same files; the general sentence if unlisted (never a bare code on screen). */
export function errText(lang: Lang, e: unknown): string {
  const code = (e as { code?: string })?.code;
  if (!code) return t(lang, 'err_network');
  const key = `err_${code}`;
  return dicts[lang][key]
    ? t(lang, key, (e as { body?: Record<string, unknown> })?.body ?? {})
    : t(lang, 'err_server_error');
}

export const isAr = (lang: Lang) => lang === 'ar';

/**
 * The language the UI is currently showing, kept here so shared components
 * can align text by language (English = left, Arabic = right) even while the
 * process layout direction still reflects the previous language (a direction
 * change only lands at the next app reload). Set by the app store.
 */
let uiLang: Lang = 'ar';
export function setUiLang(l: Lang) {
  uiLang = l;
}
export function uiDir(): 'rtl' | 'ltr' {
  return uiLang === 'ar' ? 'rtl' : 'ltr';
}
