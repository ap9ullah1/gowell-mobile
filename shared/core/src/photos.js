/** How many photos a gym or company page may show. The server decides; screens only draw the limit it sends.
 *  The paid number is a product decision: change it here (and only here). */
export const PHOTO_PLANS = ["free", "subscription"];
/* Defaults; the admin changes them in Settings (the server applies the saved numbers over these). */
export const PHOTO_LIMITS = { free: 5, subscription: 20 };
/** The most slots any plan can have; storage keeps this many. */
export const PHOTO_SLOTS = 50;
export const photoLimit = (plan) => PHOTO_LIMITS[plan] ?? PHOTO_LIMITS.free;
