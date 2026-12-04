import * as SecureStore from 'expo-secure-store';

/** An unfinished sign-up survives a restart. The web keeps the same fact in localStorage. */
const PENDING_EMAIL_KEY = 'pending-email';
/** An invitation link is carried through sign-up and opened on the member stack after sign-in. */
const PENDING_INVITE_KEY = 'pending-invite';

export const readPendingEmail = () => SecureStore.getItemAsync(PENDING_EMAIL_KEY).catch(() => null);
export const savePendingEmail = (email: string) => SecureStore.setItemAsync(PENDING_EMAIL_KEY, email).catch(() => {});
export const clearPendingEmail = () => SecureStore.deleteItemAsync(PENDING_EMAIL_KEY).catch(() => {});
export const savePendingInvite = (code: string) => SecureStore.setItemAsync(PENDING_INVITE_KEY, code).catch(() => {});
