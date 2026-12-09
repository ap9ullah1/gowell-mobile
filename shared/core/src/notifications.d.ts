/** Types for the synced notifications.js (the notification catalogue; see backend/packages/core). Hand-written. */
export type NotifLevel = 'important' | 'normal' | 'silent' | 'inbox';
export type NotifCategory = { id: string; audience: 'member' | 'gym' | 'company' | 'admin'; icon: string; tone: 'brand' | 'ok' | 'accent' | 'info' | 'warm' | 'bad'; locked: boolean };
export const NOTIF_LEVELS: Record<NotifLevel, { push: boolean; sound: string | null; channel: string }>;
export const NOTIF_CHANNELS: { id: string; sound: string | null; importance: 'high' | 'default' | 'low' }[];
export const NOTIF_CATEGORIES: NotifCategory[];
export const NOTIF_KINDS: Record<string, { cat: string; level: NotifLevel; open: string; perm?: string }>;
export function notifMeta(kind: string): { cat: string; level: NotifLevel; open: string; perm?: string };
export function notifCategory(id: string): NotifCategory | undefined;
export function categoriesFor(audience: string): NotifCategory[];
export function kindsIn(cat: string): string[];
