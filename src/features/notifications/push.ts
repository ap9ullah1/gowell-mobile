import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { client } from '../../api';
import { t, type Lang } from '../../i18n';
import { NOTIF_CHANNELS } from '../../../shared/core/src/notifications.js';

/** Push on the phone: channels (Android), permission, the Expo token sent to the server, and the token removed on
 *  sign-out. The server decides what is pushed and how loud (packages/core notifications.js); this file only receives. */

const TOKEN_KEY = 'push-token';
const ASKED_KEY = 'push-asked';

// A notice that arrives while the app is open: show it as a banner and play its sound (the server set it).
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true }),
});

/** Android channels, one per loudness, each with its own sound. People can mute each one in system settings. */
export async function setupChannels(lang: Lang) {
  if (Platform.OS !== 'android') return;
  const imp = { high: AndroidImportance.HIGH, default: AndroidImportance.DEFAULT, low: AndroidImportance.LOW };
  for (const c of NOTIF_CHANNELS) {
    await Notifications.setNotificationChannelAsync(c.id, {
      name: t(lang, `npCh_${c.id}`),
      importance: imp[c.importance],
      sound: c.sound ? `${c.sound}.wav` : null,
      vibrationPattern: c.importance === 'high' ? [0, 180, 120, 180] : [0, 120],
    }).catch(() => {});
  }
}

export type PushState = 'granted' | 'denied' | 'ask' | 'unavailable';

/** `ask`: never asked and not yet answered, so the app may show its own short explanation first. */
export async function pushState(): Promise<PushState> {
  if (!Device.isDevice) return 'unavailable';
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'granted';
  if (!p.canAskAgain) return 'denied';
  return (await SecureStore.getItemAsync(ASKED_KEY)) ? 'denied' : 'ask';
}

/** Asks the system (after the app's own explanation) and registers the phone when allowed. */
export async function askPush(lang: Lang): Promise<boolean> {
  await SecureStore.setItemAsync(ASKED_KEY, '1').catch(() => {});
  const p = await Notifications.requestPermissionsAsync();
  if (!p.granted) return false;
  await registerPush(lang);
  return true;
}

/** Sends this phone's token to the server (again on every start, so the language and the account stay current). */
export async function registerPush(lang: Lang) {
  if (!Device.isDevice) return;
  const projectId = (Constants.expoConfig?.extra as any)?.eas?.projectId;
  const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  await client.pushDevice({ token, platform: Platform.OS === 'ios' ? 'ios' : 'android', lang });
  await SecureStore.setItemAsync(TOKEN_KEY, token).catch(() => {});
}

/** Before signing out: the next person on this phone must not get this account's notices. */
export async function unregisterPush() {
  const token = await SecureStore.getItemAsync(TOKEN_KEY).catch(() => null);
  if (!token) return;
  await client.pushDeviceOff({ token }).catch(() => {});
  await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
}

/** After the server ended the sign-in (401): no call is possible any more, so only the local copy is dropped. */
export async function forgetPushToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
}

export const setBadge = (n: number) => Notifications.setBadgeCountAsync(Math.max(0, n)).catch(() => false);
export { Notifications };
