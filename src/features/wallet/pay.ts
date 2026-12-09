import * as WebBrowser from 'expo-web-browser';
import { API_BASE } from '../../api';

export type Method = 'card' | 'vf' | 'insta' | 'fawry';
/* The methods the app can show; the server says which of them work (`paymentMethods` in GET config). */
export const METHODS: { id: Method; name: string; sub: string }[] = [
  { id: 'card', name: 'mCard', sub: 'mCardSub' },
  { id: 'vf', name: 'mVf', sub: 'mVfSub' },
  { id: 'insta', name: 'mInsta', sub: 'mInstaSub' },
  { id: 'fawry', name: 'mFawry', sub: 'mFawrySub' },
];
/** Only what the server offers. An older server that does not say offers all four. */
export const offered = (config: { paymentMethods?: string[] } | null): typeof METHODS =>
  METHODS.filter((m) => !config?.paymentMethods || config.paymentMethods.includes(m.id));
export const PRESETS = [100, 200, 500, 1000];
export const groupRef = (r: string) => r.replace(/(\d{3})(?=\d)/g, '$1 ');
export const absolute = (u: string) => (u.startsWith('/') ? API_BASE + u : u);
export const openCheckout = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => {});
