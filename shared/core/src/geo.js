/** Countries and regions, browser-safe parts. The data lives in ../geo/ (one file the apps load as a script and the server reads). */
export const flag = (code) => String.fromCodePoint(...[...String(code).toUpperCase()].map((x) => 127397 + x.charCodeAt(0)));
/** A country's name in a language, from the browser/runtime (no list to translate). */
export const countryName = (code, lang = "en") => { try { return new Intl.DisplayNames([lang], { type: "region" }).of(code) || code; } catch { return code; } };

/**
 * IANA time zone → country, for a first guess of where the person is.
 * Language is never a country: an English phone in Cairo is still Egypt.
 * Unknown zones (including "UTC") return "" so the caller can fall back to Egypt.
 */
const ZONE_COUNTRY = {
  "Africa/Cairo": "EG", "Africa/Tripoli": "LY", "Africa/Tunis": "TN", "Africa/Algiers": "DZ",
  "Africa/Casablanca": "MA", "Africa/Khartoum": "SD", "Africa/Juba": "SS", "Africa/Addis_Ababa": "ET",
  "Africa/Nairobi": "KE", "Africa/Lagos": "NG", "Africa/Johannesburg": "ZA", "Africa/Accra": "GH",
  "Asia/Riyadh": "SA", "Asia/Dubai": "AE", "Asia/Kuwait": "KW", "Asia/Qatar": "QA", "Asia/Bahrain": "BH",
  "Asia/Muscat": "OM", "Asia/Aden": "YE", "Asia/Amman": "JO", "Asia/Beirut": "LB", "Asia/Damascus": "SY",
  "Asia/Baghdad": "IQ", "Asia/Gaza": "PS", "Asia/Hebron": "PS", "Asia/Jerusalem": "IL", "Asia/Tehran": "IR",
  "Asia/Istanbul": "TR", "Europe/Istanbul": "TR", "Asia/Karachi": "PK", "Asia/Kolkata": "IN",
  "Asia/Calcutta": "IN", "Asia/Dhaka": "BD", "Asia/Jakarta": "ID", "Asia/Kuala_Lumpur": "MY",
  "Asia/Singapore": "SG", "Asia/Manila": "PH", "Asia/Bangkok": "TH", "Asia/Ho_Chi_Minh": "VN",
  "Asia/Shanghai": "CN", "Asia/Hong_Kong": "HK", "Asia/Tokyo": "JP", "Asia/Seoul": "KR",
  "Europe/London": "GB", "Europe/Dublin": "IE", "Europe/Paris": "FR", "Europe/Berlin": "DE",
  "Europe/Madrid": "ES", "Europe/Rome": "IT", "Europe/Amsterdam": "NL", "Europe/Brussels": "BE",
  "Europe/Zurich": "CH", "Europe/Vienna": "AT", "Europe/Stockholm": "SE", "Europe/Oslo": "NO",
  "Europe/Copenhagen": "DK", "Europe/Helsinki": "FI", "Europe/Warsaw": "PL", "Europe/Athens": "GR",
  "Europe/Lisbon": "PT", "Europe/Moscow": "RU", "Europe/Kiev": "UA", "Europe/Kyiv": "UA",
  "America/New_York": "US", "America/Chicago": "US", "America/Denver": "US", "America/Los_Angeles": "US",
  "America/Toronto": "CA", "America/Vancouver": "CA", "America/Mexico_City": "MX",
  "America/Sao_Paulo": "BR", "America/Argentina/Buenos_Aires": "AR",
  "Australia/Sydney": "AU", "Australia/Melbourne": "AU", "Pacific/Auckland": "NZ",
};
export const countryFromZone = (zone) => ZONE_COUNTRY[String(zone || "")] || "";
