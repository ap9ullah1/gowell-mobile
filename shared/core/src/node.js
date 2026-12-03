/** @platform/core/node: server-only parts (reads files). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const GEO_DIR = path.resolve(here, "../geo");
const RAW = fs.readFileSync(path.join(GEO_DIR, "geo-data.js"), "utf8");
/** { codes: "AD AE ...", governorates: [{id, ar, en}], regions: "AD AE ..." } */
export const GEO = JSON.parse(RAW.slice(RAW.indexOf("window.GEO_DATA = ") + "window.GEO_DATA = ".length, RAW.lastIndexOf(";")));
export const COUNTRIES = new Set(GEO.codes.split(" "));
export const GOVERNORATES = GEO.governorates;
export const HAS_REGIONS = new Set((GEO.regions || "").split(" ").filter(Boolean));
export const isCountry = (c) => typeof c === "string" && COUNTRIES.has(c);
export const isGovernorate = (g) => GOVERNORATES.some((x) => x.id === g);
const regionCache = new Map();
/** First-level regions (states, provinces) of a country other than Egypt: [{ id, en, ar? }]. */
export function regionsOf(country) {
  if (!HAS_REGIONS.has(country)) return [];
  if (!regionCache.has(country)) { const t = fs.readFileSync(path.join(GEO_DIR, "regions", country + ".js"), "utf8"); regionCache.set(country, JSON.parse(t.slice(t.indexOf("=[") + 1, t.lastIndexOf(";")))); }
  return regionCache.get(country);
}
export const isRegion = (country, id) => regionsOf(country).some((r) => r.id === id);
