/** THE ONE PLACE THE BRAND LIVES.
 *
 *  "FitPass" is a working name. When the real name and domain are chosen, change the values below and run
 *  `npm run brand:apply` (it regenerates app/assets/brand.js and checks that nothing else hard-codes the old name).
 *
 *  Rules for everyone writing copy or code:
 *   - Visible text: write the token {{brand}} where the name goes ("Book with {{brand}}"). It becomes the
 *     Arabic or English name below, per language, in the website, the CMS rows, the emails and the apps.
 *   - Code that needs the name: import BRAND from @fitpass/core (backend: ../shared/core, apps: window.BRAND).
 *   - Never type the name itself in new code. `npm run brand:check` fails if it finds it. */
export const BRAND = {
  /** What people read. Both languages can differ (for example a Latin logo name and an Arabic transliteration). */
  name: { ar: "جوويل", en: "Gowell" },
  /** Lower-case, no spaces: used inside file names, demo e-mail addresses and keys. */
  slug: "gowell",
  /** One letter in the round logo mark until a real logo exists. */
  logoLetter: "G",
  /** Text in front of the 6-digit code in the member's entry QR. The gym scanner accepts this prefix only. */
  qrPrefix: "GOWELL",
  /** Domain used for demo/system e-mail addresses (no-reply@, admin@). Replace with the real domain when owned. */
  emailDomain: "gowell.example",
  /** The public website address, no trailing slash. Empty until a domain is bought: nothing links to it while empty. */
  siteUrl: "",
  /** Names this project used before. `npm run brand:check` flags any of them (and the current name) typed into code. */
  previousNames: ["FitPass","FLEXA"],
};

export const BRAND_TOKEN = "{{brand}}";
const TOKEN_RE = /\{\{brand\}\}/g;

/** Replace {{brand}} in one text. lang = "ar" | "en" (anything else falls back to English). */
export const brandify = (text, lang = "en") => (typeof text === "string" ? text.replace(TOKEN_RE, BRAND.name[lang] ?? BRAND.name.en) : text);

/** Walk any content tree (pages, CMS rows, JSON-LD). A text sitting under an "ar" key gets the Arabic name,
 *  under an "en" key the English one; a bare string (no language key above it) gets `fallbackLang`. Returns a new tree. */
export function brandifyDeep(node, fallbackLang = "en", lang = fallbackLang) {
  if (typeof node === "string") return brandify(node, lang);
  if (Array.isArray(node)) return node.map((x) => brandifyDeep(x, fallbackLang, lang));
  if (node && typeof node === "object") {
    const out = {};
    for (const [k, v] of Object.entries(node)) out[k] = brandifyDeep(v, fallbackLang, k === "ar" || k === "en" ? k : lang);
    return out;
  }
  return node;
}
