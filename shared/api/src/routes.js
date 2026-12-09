/** Every member-facing route, once: method, path, and the schema of a successful answer.
 *  The client (client.js) is built from this table and the backend contract test calls every row against a real server, so the two cannot drift.
 *  `:name` in a path is filled from `params`. All paths are under /api/v1. */
import * as S from "./schemas.js";

export const ROUTES = {
  config:         { method: "GET",  path: "/api/v1/config",                response: S.ConfigResponse },
  session:        { method: "GET",  path: "/api/v1/session",               response: S.SessionResponse },
  signup:         { method: "POST", path: "/api/v1/auth/signup",           response: S.OkResponse.passthrough() },
  verify:         { method: "POST", path: "/api/v1/auth/verify",           response: S.VerifyResponse },
  login:          { method: "POST", path: "/api/v1/auth/login",            response: S.LoginResponse },
  logout:         { method: "POST", path: "/api/v1/auth/logout",           response: S.OkResponse },
  me:             { method: "GET",  path: "/api/v1/me",                    response: S.MeResponse },
  setPhoto:       { method: "POST", path: "/api/v1/me/photo",              response: S.MeResponse },
  savedGyms:      { method: "POST", path: "/api/v1/me/saved-gyms",         response: S.MeResponse },
  devices:        { method: "GET",  path: "/api/v1/me/sessions",           response: S.SessionsResponse },
  logoutOthers:   { method: "POST", path: "/api/v1/me/sessions/logout-others", response: S.LogoutOthersResponse },
  consent:        { method: "POST", path: "/api/v1/me/consent",            response: S.MeResponse },
  exportData:     { method: "GET",  path: "/api/v1/me/export",             response: S.ExportResponse },
  gyms:           { method: "GET",  path: "/api/v1/gyms",                  response: S.GymsResponse },
  stopGymOffers:  { method: "POST", path: "/api/v1/me/offers/stop",      response: S.OkResponse },
  offers:         { method: "GET",  path: "/api/v1/offers",                 response: S.OffersResponse },
  gymDays:        { method: "GET",  path: "/api/v1/gyms/:id/days",         response: S.GymDaysResponse },
  book:           { method: "POST", path: "/api/v1/bookings",              response: S.BookResponse },
  booking:        { method: "GET",  path: "/api/v1/bookings/:id",          response: S.BookingResponse },
  bookingCode:    { method: "GET",  path: "/api/v1/bookings/:id/code",     response: S.BookingCodeResponse },
  cancelBooking:  { method: "POST", path: "/api/v1/bookings/:id/cancel",   response: S.CancelResponse },
  topup:          { method: "POST", path: "/api/v1/wallet/topup",          response: S.TopupResponse },
  payment:        { method: "GET",  path: "/api/v1/payments/:id",          response: S.PaymentResponse },
  bundles:        { method: "GET",  path: "/api/v1/bundles",               response: S.BundlesResponse },
  buyBundle:      { method: "POST", path: "/api/v1/bundles/:id/buy",       response: S.BuyResponse },
  readNotifs:     { method: "POST", path: "/api/v1/notifications/read",    response: S.NotifReadResponse },
  notifs:         { method: "GET",  path: "/api/v1/notifications",         response: S.NotifFeedResponse },
  unread:         { method: "GET",  path: "/api/v1/notifications/unread",  response: S.Unread },
  notifPrefs:     { method: "GET",  path: "/api/v1/me/notification-prefs", response: S.NotifPrefsResponse },
  setNotifPref:   { method: "PUT",  path: "/api/v1/me/notification-prefs", response: S.NotifPrefsResponse },
  pushDevice:     { method: "POST", path: "/api/v1/me/devices",            response: S.OkResponse },
  pushDeviceOff:  { method: "POST", path: "/api/v1/me/devices/remove",     response: S.OkResponse },
};
