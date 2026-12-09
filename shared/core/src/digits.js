/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits to Western digits. Numbers are written 0-9 in both languages everywhere in the platform. */
export const latin = (x) => String(x ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
