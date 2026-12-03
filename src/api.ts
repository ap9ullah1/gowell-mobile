import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { createClient, ApiError } from '../shared/api/src/index.js';

/**
 * The only door to data (same rule as the web app): one client, native Bearer
 * auth. login/verify answers carry `token` only because we send X-Client: native
 * (handled by the shared client); the token lives in the device keystore and
 * nowhere else. Booking, money and eligibility are always decided server-side.
 */
const API_BASE: string =
  (Constants.expoConfig?.extra as { apiBase?: string } | undefined)?.apiBase ??
  'https://staging.gowell.best';

const TOKEN_KEY = 'auth-token';

export const client = createClient({
  baseUrl: API_BASE,
  native: true,
  validate: false, // the contract is enforced by the backend contract test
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

/** Routes that are not in the member contract table yet (profile, support, company, invite actions). Same token, same error shape. */
export async function raw(method: string, path: string, body?: unknown): Promise<any> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        'X-Client': 'native',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(client.token ? { Authorization: `Bearer ${client.token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'network');
  }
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
