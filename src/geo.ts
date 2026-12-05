import { countryFromZone } from '../shared/core/src/geo.js';
import { GEO_DATA } from '../shared/core/src/geo-data.js';
import { GEO_REGIONS } from '../shared/core/src/geo-regions.js';
import { GEO_NAMES } from '../shared/core/src/geo-names.js';
import { flag } from '../shared/core/src/geo.js';
import type { Lang } from './i18n';

/**
 * Location lists + guessing, mirroring UI.geo in
 * frontend/packages/ui/src/ui.js (the web member app's own rules):
 * every country named in the person's language, Egypt first; the guess is
 * the device time zone, else Egypt. The phone's language is not a country.
 * The server's /api/geo answer (network country) overrides the guess at sign-up.
 */
const countryName = (code: string, lang: Lang) => GEO_NAMES[code]?.[lang === 'ar' ? 1 : 0] ?? code;

export type PlaceOption = { id: string; label: string; alt: string };

export const COUNTRY_CODES: string[] = GEO_DATA.codes.split(' ').filter(Boolean);
export const isCountry = (c: string) => COUNTRY_CODES.includes(c);

export function countryOptions(lang: Lang): PlaceOption[] {
  let collator: Intl.Collator | null = null;
  try {
    collator = new Intl.Collator(lang);
  } catch {
    /* plain compare below */
  }
  const out = COUNTRY_CODES.map((code) => ({
    id: code,
    label: `${flag(code)}  ${countryName(code, lang)}`,
    alt: `${countryName(code, 'en')} ${countryName(code, 'ar')} ${code}`,
  }));
  out.sort((a, b) =>
    a.id === 'EG' ? -1 : b.id === 'EG' ? 1 : collator ? collator.compare(a.label, b.label) : a.label.localeCompare(b.label),
  );
  return out;
}

/** Device guess: time zone, else Egypt. Language is not a country. The network country overrides this at sign-up. */
export function guessCountry(): { code: string; src: 'timezone' | 'default' } {
  try {
    const code = countryFromZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    if (code && isCountry(code)) return { code, src: 'timezone' };
  } catch {
    /* fall through */
  }
  return { code: 'EG', src: 'default' };
}

export const hasRegions = (country: string) => !!GEO_REGIONS[country]?.length;

export function regionOptions(country: string, lang: Lang): PlaceOption[] {
  const list = GEO_REGIONS[country] ?? [];
  let collator: Intl.Collator | null = null;
  try {
    collator = new Intl.Collator(lang);
  } catch {
    /* plain compare below */
  }
  return list
    .map((r) => ({
      id: r.id,
      label: lang === 'ar' && r.ar ? r.ar : r.en,
      alt: `${r.en} ${r.ar ?? ''}`,
    }))
    .sort((a, b) => (collator ? collator.compare(a.label, b.label) : a.label.localeCompare(b.label)));
}
