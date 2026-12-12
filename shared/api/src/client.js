import { ROUTES } from "./routes.js";
import { ErrorBody } from "./schemas.js";
import { isKnownError } from "../../core/src/errors.js";

/** An error answer from the server: `code` is the key into the error catalogue / the `err_<code>` message. */
export class ApiError extends Error {
  constructor(status, code, body = {}) { super(code); this.name = "ApiError"; this.status = status; this.code = code; this.body = body; this.known = isKnownError(code, status); }
}
/** The server answered 2xx but not in the shape the contract promises. Only thrown when `validate` is on. */
export class ContractError extends Error {
  constructor(route, issues) { super(`${route} answered outside the contract: ${issues}`); this.name = "ContractError"; this.route = route; this.issues = issues; }
}

/** createClient({ baseUrl, token, fetch, validate, onToken })
 *   - web: leave `token` empty; the browser keeps the HttpOnly cookie (credentials are sent).
 *   - native: pass `native: true`. login/verify then return `token`; the client keeps it (call `onToken` to persist it in secure storage,
 *     pass it back as `token` next time) and sends `Authorization: Bearer`.
 *   - validate: parse every answer against its schema and throw ContractError on a mismatch (on in development and tests). */
export function createClient({ baseUrl = "", token = "", fetch: f = globalThis.fetch, validate = false, native = false, onToken = () => {} } = {}) {
  let tok = token;
  async function call(name, { params = {}, body, query } = {}) {
    const r = ROUTES[name];
    if (!r) throw new Error(`unknown route ${name}`);
    let path = r.path.replace(/:([a-zA-Z]+)/g, (_, k) => encodeURIComponent(String(params[k] ?? "")));
    if (query) path += "?" + new URLSearchParams(query).toString();
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (native) headers["X-Client"] = "native";
    if (tok) headers.Authorization = `Bearer ${tok}`;
    let res;
    try { res = await f(baseUrl + path, { method: r.method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: native ? "omit" : "same-origin" }); }
    catch { throw new ApiError(0, "network"); }
    let json = null; try { json = await res.json(); } catch { /* empty or not JSON */ }
    if (!res.ok) { const e = ErrorBody.safeParse(json); throw new ApiError(res.status, e.success ? e.data.error : "server_error", json || {}); }
    if (validate) { const p = r.response.safeParse(json); if (!p.success) throw new ContractError(name, p.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")); }
    if (json && typeof json.token === "string") { tok = json.token; onToken(tok); }
    if (name === "logout") { tok = ""; onToken(""); }
    return json;
  }
  return {
    call, get token() { return tok; }, set token(v) { tok = v; },
    config: () => call("config"), session: () => call("session"),
    signup: (body) => call("signup", { body }), verify: (body) => call("verify", { body }),
    login: (body) => call("login", { body }), logout: () => call("logout", { body: {} }),
    me: () => call("me"), setPhoto: (body) => call("setPhoto", { body }),
    savedGyms: (body) => call("savedGyms", { body }), devices: () => call("devices"), logoutOthers: () => call("logoutOthers", { body: {} }),
    consent: (body) => call("consent", { body }), exportData: () => call("exportData"), gyms: () => call("gyms"), offers: () => call("offers"), stopGymOffers: (body) => call("stopGymOffers", { body }), gymDays: (id) => call("gymDays", { params: { id } }),
    book: (body) => call("book", { body }), booking: (id) => call("booking", { params: { id } }),
    bookingCode: (id) => call("bookingCode", { params: { id } }), cancelBooking: (id) => call("cancelBooking", { params: { id }, body: {} }),
    topup: (body) => call("topup", { body }), payment: (id) => call("payment", { params: { id } }),
    bundles: () => call("bundles"), buyBundle: (id) => call("buyBundle", { params: { id }, body: {} }),
    readNotifs: (body = {}) => call("readNotifs", { body }),
    notifs: (query) => call("notifs", query ? { query } : {}), unread: () => call("unread"),
    notifPrefs: () => call("notifPrefs"), setNotifPref: (body) => call("setNotifPref", { body }),
    pushDevice: (body) => call("pushDevice", { body }), pushDeviceOff: (body) => call("pushDeviceOff", { body }),
    myProfile: () => call("myProfile"), updateMyProfile: (body) => call("updateMyProfile", { body }), checkHandle: (h) => call("checkHandle", { query: { h } }),
    profile: (handle) => call("profile", { params: { handle } }),
    followers: (handle, before) => call("followers", { params: { handle }, ...(before ? { query: { before } } : {}) }),
    following: (handle, before) => call("following", { params: { handle }, ...(before ? { query: { before } } : {}) }),
    follow: (handle) => call("follow", { params: { handle }, body: {} }), unfollow: (handle) => call("unfollow", { params: { handle } }),
    block: (handle) => call("block", { params: { handle }, body: {} }), unblock: (handle) => call("unblock", { params: { handle } }),
    mute: (handle) => call("mute", { params: { handle }, body: {} }), unmute: (handle) => call("unmute", { params: { handle } }),
    mentionSuggest: (q) => call("mentionSuggest", { query: { q } }),
    followRequests: (before) => call("followRequests", before ? { query: { before } } : {}),
    acceptRequest: (handle) => call("acceptRequest", { params: { handle }, body: {} }), declineRequest: (handle) => call("declineRequest", { params: { handle }, body: {} }),
    removeFollower: (handle) => call("removeFollower", { params: { handle } }), blocks: () => call("blocks"), report: (body) => call("report", { body }),
    pageFor: (kind, key) => call("pageFor", { params: { kind, key } }), page: (handle) => call("page", { params: { handle } }),
    pagePosts: (handle, before) => call("pagePosts", { params: { handle }, ...(before ? { query: { before } } : {}) }),
    feed: (before) => call("feed", before ? { query: { before } } : {}),
    feedNew: (since) => call("feedNew", { query: { since } }), discover: () => call("discover"),
    likePost: (id) => call("likePost", { params: { id }, body: {} }), unlikePost: (id) => call("unlikePost", { params: { id } }),
    postComments: (id, after) => call("postComments", { params: { id }, ...(after ? { query: { after } } : {}) }), addComment: (id, body) => call("addComment", { params: { id }, body }),
    deleteComment: (id) => call("deleteComment", { params: { id } }),
    likeComment: (id) => call("likeComment", { params: { id }, body: {} }), unlikeComment: (id) => call("unlikeComment", { params: { id } }),
    gymLinks: (slug) => call("gymLinks", { params: { slug } }), companyLinks: () => call("companyLinks"),
  };
}
