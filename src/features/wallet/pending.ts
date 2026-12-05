import * as SecureStore from 'expo-secure-store';

export const PENDING_KEY = 'pending-topup';
export const clearPending = () => SecureStore.deleteItemAsync(PENDING_KEY).catch(() => {});
