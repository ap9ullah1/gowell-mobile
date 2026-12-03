/** Countries and regions, browser-safe parts. The data lives in ../geo/ (one file the apps load as a script and the server reads). */
export const flag = (code) => String.fromCodePoint(...[...String(code).toUpperCase()].map((x) => 127397 + x.charCodeAt(0)));
/** A country's name in a language, from the browser/runtime (no list to translate). */
export const countryName = (code, lang = "en") => { try { return new Intl.DisplayNames([lang], { type: "region" }).of(code) || code; } catch { return code; } };
