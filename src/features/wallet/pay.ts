import * as WebBrowser from 'expo-web-browser';
import { API_BASE } from '../../api';

export type Method = 'card' | 'vf' | 'insta' | 'fawry';
/* The payment providers' own marks, as the web draws them. */
export const METHODS: { id: Method; name: string; sub: string; mark: string; color: string }[] = [
  { id: 'card', name: 'mCard', sub: 'mCardSub', mark: 'VISA', color: '#1a1f71' },
  { id: 'vf', name: 'mVf', sub: 'mVfSub', mark: 'VF', color: '#e60000' },
  { id: 'insta', name: 'mInsta', sub: 'mInstaSub', mark: 'IPN', color: '#5b2c83' },
  { id: 'fawry', name: 'mFawry', sub: 'mFawrySub', mark: 'F', color: '#f7b500' },
];
export const PRESETS = [100, 200, 500, 1000];
export const groupRef = (r: string) => r.replace(/(\d{3})(?=\d)/g, '$1 ');
export const absolute = (u: string) => (u.startsWith('/') ? API_BASE + u : u);
export const openCheckout = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => {});
