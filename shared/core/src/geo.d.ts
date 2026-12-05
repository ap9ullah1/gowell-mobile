/** Types for the synced geo.js (browser-safe helpers). */
export function flag(code: string): string;
export function countryName(code: string, lang?: string): string;
/** IANA time zone → country code, or "" when the zone is not in the map. */
export function countryFromZone(zone: string | undefined): string;
