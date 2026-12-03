export const BRAND: {
  name: { ar: string; en: string };
  slug: string;
  qrPrefix: string;
  emailDomain: string;
  siteUrl: string;
};
export const BRAND_TOKEN: string;
export function brandify(text: unknown, lang?: string): unknown;
export function brandifyDeep(node: unknown, fallbackLang?: string, lang?: string): unknown;
