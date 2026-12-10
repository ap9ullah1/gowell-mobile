/** THE PERMISSION CATALOGUE: every granular permission key the API and the client UIs may check.
 *  The server is the source of truth: its route guards gate every action; the ported portal/admin pages
 *  only hide nav items and buttons as a convenience. `*` = owner all-access (bypasses all checks).
 *
 *  Rules:
 *   - Add the key HERE first, then use it in a `@Perm(...)` decorator on the route and in `hasPermission(...)` on the page.
 *   - After editing, run `cd backend && npm run core:sync` (copies into frontend/packages/core).
 *   - Groups are used by the admin Roles builder (settings/roles) — keep keys grouped by surface. */

export const ALL_ACCESS = "*";

/** The flat list of permission keys. */
export const PERMISSIONS = {
  // Platform admin — who can see / change what on /admin/*
  ADMIN_GYMS:       "admin:gyms",
  ADMIN_COMPANIES:  "admin:companies",
  ADMIN_MEMBERS:    "admin:members",
  ADMIN_PLANS:      "admin:plans",
  ADMIN_SELLERS:    "admin:sellers",
  ADMIN_PAYMENTS:   "admin:payments",
  ADMIN_BOOKINGS:   "admin:bookings",
  ADMIN_PAYOUTS:    "admin:payouts",
  ADMIN_TICKETS:    "admin:tickets",
  ADMIN_AUDIT:      "admin:audit",
  ADMIN_SETTINGS:   "admin:settings",
  ADMIN_ROLES:      "admin:roles",
  // Platform admin: actions inside a page. A page key lets a person see it; these let them act. Money and moderation routes need both.
  ADMIN_MONEY:          "admin:money",           // adjust a wallet, top up or expire company prepaid, pay a shop refund
  ADMIN_PAYOUT_MANAGE:  "admin:payout_manage",   // create, pay, hold, release or void a payout; settle shop payouts
  ADMIN_MODERATE:       "admin:moderate",        // suspend or activate gyms, companies and members; approve sellers; cancel bookings; hide reviews
  ADMIN_EXPORT:         "admin:export",          // download CSV files
  ADMIN_SECURITY:       "admin:security",        // see the security events page
  ADMIN_SESSIONS:       "admin:sessions",        // see and end another person's sign-ins

  // Gym org — the gym portal /gym/*
  GYM_DASHBOARD: "gym:dashboard",
  GYM_CHECKIN:   "gym:checkin",
  GYM_BOOKINGS:  "gym:bookings",
  GYM_PRICING:   "gym:pricing",
  GYM_HOURS:     "gym:hours",
  GYM_PROFILE:   "gym:profile",
  GYM_PAYOUTS:   "gym:payouts",
  GYM_SHOP:      "gym:shop",
  GYM_TEAM:      "gym:team",
  GYM_POSTS:     "gym:posts",

  // Company org — the company portal /company/*
  CO_DASHBOARD: "co:dashboard",
  CO_EMPLOYEES: "co:employees",
  CO_VISITS:    "co:visits",
  CO_BILLING:   "co:billing",
  CO_RULES:     "co:rules",
  CO_PROFILE:   "co:profile",
  CO_SHOP:      "co:shop",
  CO_TEAM:      "co:team",
  CO_POSTS:     "co:posts",
};

/** Permissions grouped for the roles-builder UI (admin/settings/roles). Keep ids kebab-case; labels in both languages. */
export const PERMISSION_GROUPS = [
  { id: "admin", scope: "platform", label: { ar: "لوحة الإدارة", en: "Platform admin" }, keys: [
    PERMISSIONS.ADMIN_GYMS, PERMISSIONS.ADMIN_COMPANIES, PERMISSIONS.ADMIN_MEMBERS, PERMISSIONS.ADMIN_PLANS,
    PERMISSIONS.ADMIN_SELLERS, PERMISSIONS.ADMIN_PAYMENTS, PERMISSIONS.ADMIN_BOOKINGS, PERMISSIONS.ADMIN_PAYOUTS,
    PERMISSIONS.ADMIN_TICKETS, PERMISSIONS.ADMIN_AUDIT, PERMISSIONS.ADMIN_SETTINGS, PERMISSIONS.ADMIN_ROLES,
    PERMISSIONS.ADMIN_MONEY, PERMISSIONS.ADMIN_PAYOUT_MANAGE, PERMISSIONS.ADMIN_MODERATE, PERMISSIONS.ADMIN_EXPORT,
    PERMISSIONS.ADMIN_SECURITY, PERMISSIONS.ADMIN_SESSIONS,
  ] },
  { id: "gym", scope: "gym", label: { ar: "بوابة الجيم", en: "Gym portal" }, keys: [
    PERMISSIONS.GYM_DASHBOARD, PERMISSIONS.GYM_CHECKIN, PERMISSIONS.GYM_BOOKINGS, PERMISSIONS.GYM_PRICING,
    PERMISSIONS.GYM_HOURS, PERMISSIONS.GYM_PROFILE, PERMISSIONS.GYM_PAYOUTS, PERMISSIONS.GYM_SHOP, PERMISSIONS.GYM_TEAM, PERMISSIONS.GYM_POSTS,
  ] },
  { id: "company", scope: "company", label: { ar: "بوابة الشركة", en: "Company portal" }, keys: [
    PERMISSIONS.CO_DASHBOARD, PERMISSIONS.CO_EMPLOYEES, PERMISSIONS.CO_VISITS, PERMISSIONS.CO_BILLING,
    PERMISSIONS.CO_RULES, PERMISSIONS.CO_PROFILE, PERMISSIONS.CO_SHOP, PERMISSIONS.CO_TEAM, PERMISSIONS.CO_POSTS,
  ] },
];

export const ALL_PERMISSION_KEYS = Object.values(PERMISSIONS);
const KNOWN = new Set(ALL_PERMISSION_KEYS);

/** Default permission set for each built-in session role. Today every single-staff org has full access;
 *  custom roles (set per-user via users.permissions_override) narrow it later. `*` is owner all-access. */
export const BUILTIN_ROLE_PERMS = {
  member:        /** @type {string[] | typeof ALL_ACCESS} */ ([]),
  admin:         ALL_ACCESS,
  gym_staff:     ALL_ACCESS,
  company_admin: ALL_ACCESS,
};

/** Resolve the effective permissions a request should see. `role` is the role slug for the session's scope
 *  (`admin`, `gym_staff`, `company_admin`, or empty for member). `override` is the optional per-user override
 *  from users.permissions_override — JSON `string[]` or `"*"`. Missing override = role default. */
export function resolvePermissions(role, override) {
  if (override !== undefined && override !== null) {
    if (override === ALL_ACCESS || (Array.isArray(override) && override.includes(ALL_ACCESS))) return ALL_ACCESS;
    if (Array.isArray(override)) return override.map(String).filter((k) => KNOWN.has(k));
  }
  const def = BUILTIN_ROLE_PERMS[role];
  if (def === ALL_ACCESS) return ALL_ACCESS;
  if (Array.isArray(def)) return def.slice();
  return [];
}

/** Does `granted` include every required key? `*` bypasses. `undefined` = legacy (grant to keep old clients working). */
export function hasPermission(granted, required) {
  if (granted === undefined) return true;
  if (granted === ALL_ACCESS) return true;
  const need = Array.isArray(required) ? required : [required];
  if (!need.length) return true;
  const set = new Set(granted);
  return need.every((k) => set.has(k));
}

export function isKnownPermission(k) {
  return typeof k === "string" && KNOWN.has(k);
}
