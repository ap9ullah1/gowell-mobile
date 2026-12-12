import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { createClient, ApiError } from '../shared/api/src/index.js';

/**
 * The only door to data (same rule as the web app): one client, native Bearer
 * auth. login/verify answers carry `token` only because we send X-Client: native
 * (handled by the shared client); the token lives in the device keystore and
 * nowhere else. Booking, money and eligibility are always decided server-side.
 *
 * Every request has a hard timeout: a gated or unreachable API must answer
 * with the network error in seconds, never spin on screen for minutes.
 */
/*
 * The server comes from app.json (extra.apiBase), baked into the release.
 * EXPO_PUBLIC_API_BASE (.env) only counts in development: Expo inlines .env
 * into every bundle made on this computer, so without the __DEV__ guard an
 * `eas update` from here would send real phones to http://localhost:4000.
 */
const RELEASE_API_BASE: string =
  (Constants.expoConfig?.extra as { apiBase?: string } | undefined)?.apiBase ?? 'https://staging.gowell.best';
const API_BASE: string = (__DEV__ && process.env.EXPO_PUBLIC_API_BASE) || RELEASE_API_BASE;

export const REQUEST_TIMEOUT_MS = 15000;

const TOKEN_KEY = 'auth-token';

/**
 * fetch with a hard deadline. The abort signal asks the native stack to stop,
 * and a race guarantees the caller is released at the deadline even on a
 * device whose fetch ignores aborts mid-connect (which otherwise spins for
 * minutes on an unreachable address). Surfaces as the shared `network` error.
 */
export async function fetchWithTimeout(url: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const ctrl = new AbortController();
  const abortTimer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
  let raceTimer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      fetch(url as string, { ...init, signal: ctrl.signal }),
      new Promise<never>((_, reject) => {
        raceTimer = setTimeout(() => reject(new ApiError(0, 'network')), REQUEST_TIMEOUT_MS);
      }),
    ]);
  } catch {
    throw new ApiError(0, 'network');
  } finally {
    clearTimeout(abortTimer);
    if (raceTimer) clearTimeout(raceTimer);
  }
}

export const client = createClient({
  baseUrl: API_BASE,
  native: true,
  validate: false, // the contract is enforced by the backend contract test
  fetch: fetchWithTimeout,
  onToken: (t) => {
    if (t) SecureStore.setItemAsync(TOKEN_KEY, t).catch(() => {});
    else SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
  },
});

/** Restore a saved session before the first render that needs it. */
export async function restoreToken(): Promise<boolean> {
  const t = await SecureStore.getItemAsync(TOKEN_KEY).catch(() => null);
  if (t) client.token = t;
  return !!t;
}

export async function clearToken(): Promise<void> {
  client.token = '';
  await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
}

/** Routes that are not in the member contract table yet (profile, support, company, invite actions). Same token, same error shape, same deadline. */
export async function raw(method: string, path: string, body?: unknown): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE}/api/v1${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'X-Client': 'native',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(client.token ? { Authorization: `Bearer ${client.token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) throw new ApiError(res.status, json?.error || 'server_error', json || {});
  return json;
}

export { API_BASE, ApiError };

/** Photos arrive as full URLs, server paths (/uploads, /img) or seed paths (img/...). */
export function photoUrl(p: string | null | undefined): string | null {
  if (!p) return null;
  if (/^(https?:|data:)/.test(p)) return p;
  if (p.startsWith('/')) return API_BASE + p;
  return `${API_BASE}/${p}`;
}
