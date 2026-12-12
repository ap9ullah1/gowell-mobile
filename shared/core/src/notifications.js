/** Notification catalogue: the one place that says, for every notice the server sends, which category it is in,
 *  how loud it is and which screen it opens. The server, the website and the phone app all read it; nothing else
 *  decides these. Wording lives in the i18n files (`<kind>` keys) and, for push, in the backend's push copy.
 *
 *  Levels (how loud):
 *    important  push + alert sound + high priority (money lost or at risk, a cancelled visit, security, an action needed)
 *    normal     push + soft chime
 *    silent     push without sound (offers, rating prompts)
 *    inbox      no push: shown in the notification centre only
 *  Audiences: member (app and member website), gym, company, admin (the portals; no push, sound in the open page). */

export const NOTIF_LEVELS = {
  important: { push: true, sound: "gw_alert", channel: "important" },
  normal:    { push: true, sound: "gw_chime", channel: "general" },
  silent:    { push: true, sound: null,       channel: "quiet" },
  inbox:     { push: false, sound: null,      channel: "quiet" },
};

/** Android notification channels (the phone app creates them; people can mute each in system settings). */
export const NOTIF_CHANNELS = [
  { id: "important", sound: "gw_alert", importance: "high" },
  { id: "general",   sound: "gw_chime", importance: "default" },
  { id: "quiet",     sound: null,       importance: "low" },
];

/** Categories in display order. `locked`: people cannot turn its push off (money and security). `tone` maps to a
 *  design token pair (`--<tone>` / `--<tone>-soft`); `icon` is a name in the shared icon set. */
export const NOTIF_CATEGORIES = [
  { id: "bookings",     audience: "member",  icon: "ticket",  tone: "brand",  locked: false },
  { id: "wallet",       audience: "member",  icon: "wallet",  tone: "ok",     locked: true },
  { id: "packages",     audience: "member",  icon: "crown",   tone: "accent", locked: false },
  { id: "company",      audience: "member",  icon: "bld",     tone: "info",   locked: false },
  { id: "offers",       audience: "member",  icon: "gift",    tone: "warm",   locked: false },
  { id: "social",       audience: "member",  icon: "chat",    tone: "info",   locked: false },
  { id: "support",      audience: "member",  icon: "chat",    tone: "info",   locked: false },
  { id: "account",      audience: "member",  icon: "lock",    tone: "bad",    locked: true },
  { id: "visits",       audience: "gym",     icon: "ticket",  tone: "brand",  locked: false },
  { id: "reviews",      audience: "gym",     icon: "star",    tone: "warm",   locked: false },
  { id: "teamGym",      audience: "gym",     icon: "bld",     tone: "info",   locked: false },
  { id: "people",       audience: "company", icon: "bld",     tone: "info",   locked: false },
  { id: "teamAdmin",    audience: "admin",   icon: "bld",     tone: "info",   locked: false },
  { id: "applications", audience: "admin",   icon: "bld",     tone: "brand",  locked: false },
  { id: "tickets",      audience: "admin",   icon: "chat",    tone: "info",   locked: false },
  { id: "refunds",      audience: "admin",   icon: "wallet",  tone: "bad",    locked: false },
];

/** Every kind the server sends. `open` names a destination; each client maps it to its own route or screen
 *  (`person` opens the profile in `vars.handle`, `gym` the gym in `vars.gym`; an unknown one opens the centre).
 *  `perm` (staff kinds): only staff whose role has this permission receive it. */
export const NOTIF_KINDS = {
  // member: bookings
  nBooked:        { cat: "bookings", level: "normal",    open: "booking" },
  nVisited:       { cat: "bookings", level: "normal",    open: "bookings" },
  nCancelled:     { cat: "bookings", level: "normal",    open: "bookings" },
  nGymCancel:     { cat: "bookings", level: "important", open: "wallet" },
  nSupportCancel: { cat: "bookings", level: "important", open: "wallet" },
  nMissed:        { cat: "bookings", level: "normal",    open: "bookings" },
  nRate:          { cat: "bookings", level: "silent",    open: "rate" },
  nReviewReply:   { cat: "bookings", level: "silent",    open: "gym" },
  // member: wallet
  nTopup:         { cat: "wallet",   level: "normal",    open: "wallet" },
  nTopupFailed:   { cat: "wallet",   level: "important", open: "topup" },
  nAdjust:        { cat: "wallet",   level: "normal",    open: "wallet" },
  // member: packages
  nBundle:         { cat: "packages", level: "normal",    open: "packages" },
  nPlan:           { cat: "packages", level: "inbox",     open: "packages" }, // legacy: no longer sent, kept for old notices
  nBundleExpiring: { cat: "packages", level: "important", open: "packages" },
  nBundleExpired:  { cat: "packages", level: "normal",    open: "wallet" },
  nBundleEnded:    { cat: "packages", level: "normal",    open: "packages" },
  // member: company
  nInvite:        { cat: "company",  level: "important", open: "notifications" },
  nJoined:        { cat: "company",  level: "normal",    open: "company" },
  nLeft:          { cat: "company",  level: "normal",    open: "company" },
  nRemoved:       { cat: "company",  level: "important", open: "company" },
  // member: offers
  nLoyalty:       { cat: "offers",   level: "silent",    open: "gym" },
  nCampaign:      { cat: "offers",   level: "silent",    open: "gym" },
  // member: people (follow)
  nFollow:         { cat: "social",   level: "normal",    open: "person" },
  nFollowRequest:  { cat: "social",   level: "normal",    open: "person" },
  nFollowAccepted: { cat: "social",   level: "silent",    open: "person" },
  nMention:        { cat: "social",   level: "normal",    open: "person" },
  nGymPost:        { cat: "social",   level: "silent",    open: "gym" },
  nCoPost:         { cat: "social",   level: "silent",    open: "notifications" },
  // member: support and account
  nTicket:        { cat: "support",  level: "normal",    open: "support" },
  nPw:            { cat: "account",  level: "important", open: "profile" },
  // gym staff
  sBooked:        { cat: "visits",   level: "inbox",     open: "gym/bookings",   perm: "gym:bookings" },
  sCancelled:     { cat: "visits",   level: "inbox",     open: "gym/bookings",   perm: "gym:bookings" },
  sReview:        { cat: "reviews",  level: "inbox",     open: "gym/reviews",    perm: "gym:profile" },
  sGymTeamJoined: { cat: "teamGym",   level: "inbox", open: "gym/team",           perm: "gym:team" },
  // company staff
  sCoTeamJoined:  { cat: "people",    level: "inbox", open: "company/team",       perm: "co:team" },
  sGymPostComment: { cat: "teamGym",  level: "inbox", open: "gym/posts",          perm: "gym:posts" },
  sCoPostComment:  { cat: "people",   level: "inbox", open: "company/posts",      perm: "co:posts" },
  sJoined:        { cat: "people",   level: "inbox",     open: "company/employees", perm: "co:employees" },
  // admin staff
  sGymApplied:     { cat: "applications", level: "inbox", open: "admin/gyms",        perm: "admin:gyms" },
  sCompanyApplied: { cat: "applications", level: "inbox", open: "admin/companies",   perm: "admin:companies" },
  sAdminTeamJoined: { cat: "teamAdmin", level: "inbox", open: "admin/settings/roles", perm: "admin:roles" },
  sTicket:         { cat: "tickets",      level: "inbox", open: "admin/tickets",     perm: "admin:tickets" },
  sRefundOwed:     { cat: "refunds",      level: "inbox", open: "admin/shop-orders", perm: "admin:sellers" },
};

const FALLBACK = { cat: "account", level: "inbox", open: "notifications" };

/** What the catalogue says about a kind (an unknown kind is quiet and opens the centre). */
export const notifMeta = (kind) => NOTIF_KINDS[kind] || FALLBACK;
export const notifCategory = (id) => NOTIF_CATEGORIES.find((c) => c.id === id);
export const categoriesFor = (audience) => NOTIF_CATEGORIES.filter((c) => c.audience === audience);
export const kindsIn = (cat) => Object.keys(NOTIF_KINDS).filter((k) => NOTIF_KINDS[k].cat === cat);
