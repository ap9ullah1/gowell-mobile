/** The shapes the API returns, written once. Money is in pounds (the server converts from piasters), times are epoch milliseconds,
 *  dates are "YYYY-MM-DD" (Cairo), hours are whole numbers. Unknown extra fields are allowed (the API may add fields without breaking clients);
 *  a missing field or a wrong type is a contract failure. Types for TypeScript consumers: `z.infer<typeof Me>`. */
import { z } from "zod";

const n = z.number();
export const L10n = z.object({ ar: z.string(), en: z.string() });
const Window = z.tuple([n, n]);

/* ---------- gyms ---------- */
export const Gym = z.object({
  sponsored: z.boolean().optional(),
  /** The year the gym says it opened. */
  founded: n.nullable().optional(),
  id: z.string(), slug: z.string(), ar: z.string(), en: z.string(),
  type: z.enum(["mixed", "men", "women"]),
  area: L10n, address: L10n, lat: n.nullable(), lng: n.nullable(), km: n.nullable(), rating: n, reviews: n,
  hours: z.object({ all: Window, fri: Window.optional() }),
  /** `price` is what a member pays for one session; `direct` the price outside the app; `listMin` the lowest price after the best package. */
  price: n, agreed: n, direct: n, listMin: n,
  offer: z.object({ pct: n, days: z.array(n) }).nullable(),
  loyalty: z.object({ visits: n, pct: n, period: z.enum(["week", "month"]) }).nullable(),
  womenHours: Window.nullable(),
  facilities: z.array(z.string()), photos: z.array(z.string()), cover: z.string().optional(), photoLimit: z.number().optional(),
  phone: z.string().nullable().optional(),
  ahead: n, capacity: n, desc: L10n,
  status: z.enum(["active", "pending", "suspended"]),
  /** VIP gym (premium seller plan, live subscription): shows the VIP mark and the verified tick. */
  vip: z.boolean().optional(),
  /** Storefront logo (uploaded by the gym); null when none. */
  logo: z.string().nullable().optional(),
});
export const DayState = z.enum(["ok", "closed", "gender", "past", "full"]);
/** What one session costs, decided by the server (EGP): gym price, discount % and its kind (offer | loyalty | plan id | ""), company share, what the member pays. */
export const DayPrice = z.object({ base: n, pct: n, kind: z.string(), co: n, you: n });
/** One bookable day as the member sees it. `price` / `bundle` only when state is ok (`bundle` null when no package covers that day).
 *  `bundleBlock` says why, when a package is held but cannot be used (`expires` before the session closes, or `short` of credit).
 *  `mine` = already has a session that day (one per person per day). `windows` = this member's entry hours. `cancelUntil` = free cancel until (epoch ms) or null. */
export const GymDay = z.object({
  date: z.string(), state: DayState, open: n, close: n, booked: n, capacity: n,
  mine: z.boolean(), windows: z.array(z.tuple([n, n])), price: DayPrice.nullable(), bundle: DayPrice.nullable(),
  /** Why `bundle` is null while the member still holds a package: it ends before this session, or its credit cannot cover it. */
  bundleBlock: z.enum(["expires", "short"]).nullable(),
  cancelUntil: n.nullable(),
});

/* ---------- bookings, money ---------- */
export const BookingStatus = z.enum(["upcoming", "visited", "cancelled", "missed"]);
export const PaymentStatus = z.enum(["paid", "reserved", "refunded", "released"]);
export const AttendanceStatus = z.enum(["not_attended", "checked_in", "no_show", "cancelled"]);
export const Booking = z.object({
  id: z.string(), gym: z.string(), date: z.string(),
  /** The gym's opening and closing hour on that day: the session is valid inside it. There is no hour slot. */
  opens: n, closes: n,
  base: n, pct: n, kind: z.string(), co: n, you: n, bundle: z.boolean(),
  status: BookingStatus, at: n, checkedIn: n.nullable(), cancelledBy: z.string().nullable(), refunded: n,
  commission: n, gymNet: n, settled: z.boolean(), commissionPct: n, membershipPlan: z.string().nullable(),
  paymentStatus: PaymentStatus, attendanceStatus: AttendanceStatus,
  /** Free cancel until (epoch ms), or null when cancelling is never free. canCancel: the member may cancel now (the server's rule). */
  cancelUntil: n.nullable(), canCancel: z.boolean(),
});
export const WalletRow = z.object({ id: n, k: z.string(), v: z.record(z.any()), amount: n, at: n, ref: z.string() });
export const MemberBundle = z.object({
  id: n, bundleId: z.string(), ar: z.string(), en: z.string(), balance: n, available: n, purchasedAt: n, expiresAt: n,
  status: z.string(), discountPct: n, commissionPct: n,
});
export const Bundle = z.object({ id: z.string(), ar: z.string(), en: z.string(), price: n, days: n, popular: z.boolean(), discountPct: n, commissionPct: n, membershipPlan: z.string() });
export const Notif = z.object({
  id: z.string(), k: z.string(), v: z.record(z.any()), at: n, read: z.boolean(), done: z.boolean(), declined: z.boolean(),
  // From the catalogue (packages/core notifications.js); optional so older servers still pass.
  cat: z.string().optional(), level: z.enum(["important", "normal", "silent", "inbox"]).optional(), open: z.string().optional(),
});
export const Unread = z.object({ total: n, byCat: z.record(n) });
export const NotifPref = z.object({ cat: z.string(), push: z.boolean(), sound: z.boolean(), locked: z.boolean() });
export const Payment = z.object({
  id: z.string(), method: z.enum(["card", "vf", "insta", "fawry"]), amount: n,
  status: z.enum(["pending", "succeeded", "failed", "expired"]), reason: z.string().nullable().optional(), ref: z.string().nullable().optional(), createdAt: n,
});

/* ---------- the signed-in member ---------- */
export const Me = z.object({
  id: n, name: z.string(), email: z.string(), phone: z.string(), gender: z.string(), area: z.string(), country: z.string(), governorate: z.string(),
  goal: z.string(), birthday: z.string(), created: n,
  /** The member's own photo (URL from the upload store), or "". */
  photo: z.string(),
  /** Agreed to email offers (consent record; nothing is sent before decision M15). */
  marketing: z.boolean(),
  /** Ids of the gyms the member saved. */
  savedGyms: z.array(z.string()),
  wallet: n, tx: z.array(WalletRow), bookings: z.array(Booking), bundle: MemberBundle.nullable(), notifs: z.array(Notif),
  company: z.object({ id: z.string(), joined: n, type: z.string(), share: n, cap: n, ar: z.string(), en: z.string() }).nullable(),
});

/* ---------- answers ---------- */
const Rules = z.object({
  maxBookAhead: n, qrSeconds: n, priceMin: n, priceMax: n, minTopupEgp: n, maxTopupEgp: n, cancelFreeHours: n, commissionPct: n,
});
export const ConfigResponse = z.object({
  gyms: z.array(Gym), facilities: z.record(z.object({ ar: z.string(), en: z.string(), icon: z.string() })),
  areas: z.array(z.object({ id: z.string(), ar: z.string(), en: z.string() })),
  governorates: z.array(z.object({ id: z.string(), ar: z.string(), en: z.string() })),
  goals: z.array(z.object({ id: z.string(), ar: z.string(), en: z.string() })),
  googleClientId: z.string().nullable().optional(),
  rules: Rules, bundles: z.array(Bundle),
  membershipPlans: z.array(z.object({ id: z.string(), ar: z.string(), en: z.string(), kind: z.string(), price: n, credit: n, discountPct: n, commissionPct: n })),
  pricing: z.object({
    maxPackageDiscountPct: n, packages: z.array(z.object({ id: z.string(), price: n, discountPct: n, commissionPct: n })), commissionPct: n,
    /** Worked example for the plans page: the cheapest active gym's session price and what each plan makes it (null without gyms). */
    example: z.object({ base: n, plans: z.array(z.object({ id: z.string(), you: n })) }).nullable(),
  }),
  siteUrl: z.string(),
  /** Social kill switches (false = the admin switched it off) and the oldest app version still served ("" = none). */
  features: z.object({ follow: z.boolean(), posts: z.boolean(), comments: z.boolean(), likes: z.boolean(), feed: z.boolean().optional() }),
  minAppVersion: z.string(),
});
export const SessionResponse = z.object({
  signedIn: z.boolean(), org: z.string().optional(), orgStatus: z.string().optional(), me: Me.optional(),
  /** RBAC (portal/admin only): resolved permission keys or the string "*" (owner all-access). Absent for members. */
  permissions: z.union([z.array(z.string()), z.literal("*")]).optional(),
});
export const LoginResponse = z.object({ ok: z.literal(true), kind: z.enum(["member", "gym", "company", "admin"]), org: z.string(), orgStatus: z.string(), me: Me.optional(), token: z.string().optional() });
export const VerifyResponse = z.object({ ok: z.literal(true), kind: z.string(), me: Me.optional(), token: z.string().optional() });
export const OkResponse = z.object({ ok: z.literal(true) });
export const MeResponse = z.object({ me: Me });
export const GymsResponse = z.object({ gyms: z.array(Gym), booked: z.record(z.record(n)), today: z.string(), tomorrow: z.string(), serverTime: n });
const OfferGym = z.object({ id: z.string(), slug: z.string(), ar: z.string(), en: z.string(), area: L10n, logo: z.string().nullable() });
const Offer = z.object({
  gym: OfferGym, kind: z.enum(["quiet", "welcome", "loyalty"]), pct: n,
  nextDate: z.string().optional(), days: z.array(n).optional(), visits: n.optional(), period: z.enum(["week", "month"]).optional(), done: n.optional(),
});
export const OffersResponse = z.object({ offers: z.array(Offer), today: z.string(), serverTime: n });
export const GymDaysResponse = z.object({ gym: Gym, days: z.array(GymDay), today: z.string(), serverTime: n, cancelFreeHours: n });
export const BookResponse = z.object({ booking: Booking, me: Me });
export const CancelResponse = z.object({ refunded: n, me: Me });
export const BookingResponse = z.object({ booking: Booking, status: BookingStatus, checkedIn: n.nullable() });
/** The rotating entry code: show `code` inside the QR as "<qrPrefix>:<code>"; `left` seconds until it changes. */
export const BookingCodeResponse = z.object({ code: z.string().regex(/^\d{6}$/), window: n, per: n, left: n, status: z.string() });
export const TopupResponse = z.object({ payment: Payment, checkoutUrl: z.string().optional(), next: z.string().optional() });
export const PaymentResponse = z.object({ payment: Payment, me: Me.optional() });
export const SessionsResponse = z.object({ sessions: z.array(z.object({ device: z.enum(["app_ios", "app_android", "phone", "computer", "other"]), createdAt: n, current: z.boolean() })) });
export const LogoutOthersResponse = z.object({ ok: z.literal(true), count: n });
/** A copy of the member's own data. The sections are listed so none can silently disappear; their rows are not constrained. */
export const ExportResponse = z.object({
  generatedAt: z.string(), account: z.record(z.any()),
  wallet: z.array(z.any()), bookings: z.array(z.any()), payments: z.array(z.any()), packages: z.array(z.any()), notifications: z.array(z.any()),
  support: z.array(z.any()), savedGyms: z.array(z.any()), shopOrders: z.array(z.any()), reviews: z.array(z.any()), consentHistory: z.array(z.any()), signIns: z.array(z.any()),
}).passthrough();
export const BundlesResponse = z.object({ bundles: z.array(Bundle) });
export const BuyResponse = z.object({ me: Me, bundle: MemberBundle });
export const ErrorBody = z.object({ error: z.string(), requestId: z.string().optional() }).passthrough();

/* Notification centre (2026-12-09) */
/** `next` (a time) and `nextId` continue the list: send both back as `before` and `beforeId` (nextId is optional: older servers do not send it). */
export const NotifFeedResponse = z.object({ items: z.array(Notif), next: n.nullable(), nextId: z.string().nullable().optional(), unread: Unread });
export const NotifReadResponse = OkResponse.extend({ unread: Unread.optional() });
export const NotifPrefsResponse = z.object({ prefs: z.array(NotifPref) });

/* ---------- people (social layer, phase 1) ---------- */
export const PersonHeader = z.object({ id: z.string().optional(), kind: z.enum(["person", "gym", "seller"]), handle: z.string(), displayName: z.string(), visibility: z.enum(["public", "followers", "private"]) });
export const MyProfile = PersonHeader.extend({ bio: z.string(), followers: n, following: n, posts: n, canReel: z.boolean(), pendingRequests: n, handleChangeableAt: n });
export const Relation = z.object({ following: z.boolean(), requested: z.boolean(), followsYou: z.boolean(), muted: z.boolean(), blocked: z.boolean() });
/** access: "full" = the whole profile; "header" = name and handle only (follow to see more). A profile that is not visible answers 404. */
export const PersonProfile = PersonHeader.extend({
  you: z.boolean(), access: z.enum(["full", "header"]), followBack: z.boolean(), relation: Relation.nullable(),
  bio: z.string().optional(), followers: n.optional(), following: n.optional(), posts: n.optional(),
});
export const PersonRow = PersonHeader.extend({ at: n, you: z.boolean().optional(), following: z.boolean().optional(), followsYou: z.boolean().optional(), followBack: z.boolean().optional() });
export const MentionSuggest = z.object({ items: z.array(z.object({ handle: z.string(), displayName: z.string() })) });
export const PersonPage = z.object({ items: z.array(PersonRow), next: n.nullable() });
export const BlockedList = z.object({ items: z.array(PersonHeader) });
export const HandleCheck = z.object({ available: z.boolean(), reason: z.enum(["invalid", "taken"]).optional() });
export const FollowStatus = z.object({ status: z.enum(["active", "requested", "none"]) });

/* ---------- gym and company pages: posts, likes, comments, links (2026-12-10) ---------- */
export const PageIdentity = z.object({ id: z.string(), kind: z.enum(["gym", "company", "person", "seller"]), handle: z.string(), orgId: z.string(), name: z.object({ ar: z.string(), en: z.string() }), logo: z.string(), verified: z.boolean(), slug: z.string() });
export const OrgLink = z.object({ id: n, type: z.string(), value: z.string(), label: z.string(), audience: z.string(), href: z.string() });
export const PostView = z.object({
  id: z.string(), at: n, editedAt: n.nullable(), body: z.string(), photos: z.array(z.string()), likes: n, comments: n, commentsOn: z.boolean(), liked: z.boolean().nullable(), author: PageIdentity,
  tag: z.object({ id: z.string(), slug: z.string(), name: z.object({ ar: z.string(), en: z.string() }) }).nullable().optional(),
});
export const PostPage = z.object({ items: z.array(PostView), next: n.nullable() });
/** Pages worth following (social plan phase 3). `reason`: booked, saved (the member's own gyms), company (their company), popular. */
export const Discover = z.object({ items: z.array(z.object({ page: PageIdentity, followers: n, posts: n, reason: z.enum(["booked", "saved", "company", "popular"]) })) });
/** How many posts from followed pages are newer than `since` (at most 99): the feed's "new posts" pill. */
export const FeedNew = z.object({ n });
/** A page's public face. gym: cover, area, photos; company: cover, photos, tagline, industry, employeesOnPlatform. Both: links this viewer may see. */
export const PageView = PageIdentity.extend({ founded: n.nullable().optional(), bio: z.object({ ar: z.string(), en: z.string() }), followers: n, posts: n, links: z.array(OrgLink), cover: z.string(), photos: z.array(z.string()) }).passthrough();
export const PageResponse = z.object({ page: PageView, relation: z.object({ following: z.boolean(), muted: z.boolean() }) });
export const PageHandle = z.object({ handle: z.string(), followers: n, posts: n });
export const LikeResponse = z.object({ liked: z.boolean(), likes: n });
export const CommentBase = z.object({ id: z.string(), parentId: z.string().nullable(), body: z.string(), at: n, handle: z.string(), name: z.string(), avatar: z.string(), mine: z.boolean(), likes: n, liked: z.boolean(), held: z.boolean().optional() });
/** A top-level comment with its replies (one level) under it. */
export const CommentView = CommentBase.extend({ replies: z.array(CommentBase) });
export const CommentPage = z.object({ items: z.array(CommentView), next: n.nullable() });
export const CommentResponse = z.object({ comment: CommentView });
export const LinksResponse = z.object({ links: z.array(OrgLink) });
