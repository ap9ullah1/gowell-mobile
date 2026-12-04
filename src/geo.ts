import { GEO_DATA } from '../shared/core/src/geo-data.js';
import { GEO_REGIONS } from '../shared/core/src/geo-regions.js';
import { GEO_NAMES } from '../shared/core/src/geo-names.js';
import { flag } from '../shared/core/src/geo.js';
import type { Lang } from './i18n';

/**
 * Location lists + guessing, mirroring UI.geo in
 * frontend/packages/ui/src/ui.js (the web member app's own rules):
 * every country named in the person's language, Egypt first; the guess is
 * the device time zone, else the device language, else Egypt; the server's
 * /api/geo answer (network country) overrides the guess at sign-up.
 */
const countryName = (code: string, lang: Lang) => GEO_NAMES[code]?.[lang === 'ar' ? 1 : 0] ?? code;

export type PlaceOption = { id: string; label: string; alt: string };

const TZ: Record<string, string> = {
  'Africa/Cairo': 'EG', 'Africa/Tripoli': 'LY', 'Africa/Tunis': 'TN', 'Africa/Algiers': 'DZ',
  'Africa/Casablanca': 'MA', 'Africa/Khartoum': 'SD', 'Africa/Juba': 'SS', 'Africa/Addis_Ababa': 'ET',
  'Africa/Nairobi': 'KE', 'Africa/Lagos': 'NG', 'Africa/Johannesburg': 'ZA', 'Africa/Accra': 'GH',
  'Asia/Riyadh': 'SA', 'Asia/Dubai': 'AE', 'Asia/Kuwait': 'KW', 'Asia/Qatar': 'QA', 'Asia/Bahrain': 'BH',
  'Asia/Muscat': 'OM', 'Asia/Aden': 'YE', 'Asia/Amman': 'JO', 'Asia/Beirut': 'LB', 'Asia/Damascus': 'SY',
  'Asia/Baghdad': 'IQ', 'Asia/Gaza': 'PS', 'Asia/Hebron': 'PS', 'Asia/Jerusalem': 'IL', 'Asia/Tehran': 'IR',
  'Asia/Istanbul': 'TR', 'Europe/Istanbul': 'TR', 'Asia/Karachi': 'PK', 'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN', 'Asia/Dhaka': 'BD', 'Asia/Jakarta': 'ID', 'Asia/Kuala_Lumpur': 'MY',
  'Asia/Singapore': 'SG', 'Asia/Manila': 'PH', 'Asia/Bangkok': 'TH', 'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Shanghai': 'CN', 'Asia/Hong_Kong': 'HK', 'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR',
  'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE',
  'Europe/Madrid': 'ES', 'Europe/Rome': 'IT', 'Europe/Amsterdam': 'NL', 'Europe/Brussels': 'BE',
  'Europe/Zurich': 'CH', 'Europe/Vienna': 'AT', 'Europe/Stockholm': 'SE', 'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK', 'Europe/Helsinki': 'FI', 'Europe/Warsaw': 'PL', 'Europe/Athens': 'GR',
  'Europe/Lisbon': 'PT', 'Europe/Moscow': 'RU', 'Europe/Kiev': 'UA', 'Europe/Kyiv': 'UA',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
  'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Mexico_City': 'MX',
  'America/Sao_Paulo': 'BR', 'America/Argentina/Buenos_Aires': 'AR',
  'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Pacific/Auckland': 'NZ',
};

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

/** Device guess, same order as the web: time zone, then language, then Egypt. */
export function guessCountry(): { code: string; src: 'timezone' | 'language' | 'default' } {
  try {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (z && TZ[z]) return { code: TZ[z], src: 'timezone' };
  } catch {
    /* fall through */
  }
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale || '';
    const m = /[-_]([A-Za-z]{2})$/.exec(locale);
    if (m && isCountry(m[1].toUpperCase())) return { code: m[1].toUpperCase(), src: 'language' };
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
