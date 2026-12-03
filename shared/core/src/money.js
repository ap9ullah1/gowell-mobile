/** Money is stored as whole piasters (integers). APIs speak EGP with at most two decimals. */
export const toPc = (egp) => Math.round(Number(egp) * 100);
export const toEgp = (pc) => Math.round(pc) / 100;
/** 1240 -> "1,240" (Western digits in both languages). */
export const fmtNumber = (n, max = 2) => Number(n).toLocaleString("en-US", { maximumFractionDigits: max });
/** 1240 -> "1,240 EGP" / "1,240 ج.م". */
export const fmtEgp = (egp, lang = "en") => `${fmtNumber(egp)} ${lang === "ar" ? "ج.م" : "EGP"}`;
