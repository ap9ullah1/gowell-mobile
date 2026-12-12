import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as Updates from 'expo-updates';
import { AppState as NativeAppState, I18nManager } from 'react-native';
import { client, clearToken, restoreToken } from './api';
import { removeDataFile } from './features/profile/dataFile';
import { setUiLang, type Lang } from './i18n';
import { forgetPushToken, unregisterPush } from './features/notifications/push';
import { savedOrDeviceLang } from './lang-boot';

export type Gym = any;
export type Me = any;

type AppState = {
  ready: boolean;
  lang: Lang;
  setLang: (l: Lang) => Promise<void>;
  me: Me | null;
  setMe: (m: Me | null) => void;
  config: any | null;
  gyms: Gym[];
  gymsFailed: boolean;
  gymById: (id: string) => Gym | undefined;
  refreshMe: () => Promise<Me | null>;
  refreshGyms: () => Promise<void>;
  refreshAll: () => Promise<any | null>;
  signOut: () => Promise<void>;
  /** Signed in on this phone but the server could not be reached at launch. */
  stranded: boolean;
  /** The server's clock (epoch ms): the pass and cancel windows follow it, not the phone's. */
  nowMs: () => number;
};

const Ctx = createContext<AppState | null>(null);
/** While the app is open, the web refreshes the member every few seconds so a check-in, a refund or an invitation appears by itself. */
const LIVE_MS = 8000;

function savedLang(): Lang {
  return savedOrDeviceLang();
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState<Lang>(savedLang);
  const [me, setMeState] = useState<Me | null>(null);
  const [config, setConfig] = useState<any | null>(null);
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [gymsFailed, setGymsFailed] = useState(false);
  const [stranded, setStranded] = useState(false);
  const meJson = useRef('null');
  const offset = useRef(0);

  /* Keep the same object when nothing changed, so the live refresh never redraws a screen for no reason. */
  const setMe = useCallback((m: Me | null) => {
    const j = JSON.stringify(m ?? null);
    if (j === meJson.current) return;
    meJson.current = j;
    if (m) setStranded(false);
    setMeState(m);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const r = await client.me();
      setMe(r.me);
      return r.me as Me;
    } catch (e) {
      // Only the server saying "not signed in" ends the session. A lost
      // connection keeps the member signed in with what is on screen.
      if ((e as { status?: number }).status === 401) {
        await clearToken();
        // The server already stopped this phone's pushes (its sign-in ended); forget the local token so the next
        // sign-in registers the phone afresh.
        await forgetPushToken();
        setStranded(false);
        setMe(null);
      }
      return null;
    }
  }, [setMe]);

  const refreshGyms = useCallback(async () => {
    try {
      const r = await client.gyms();
      if (r.serverTime) offset.current = r.serverTime - Date.now();
      setGyms(r.gyms ?? []);
      setGymsFailed(false);
    } catch (e) {
      setGymsFailed(true);
      throw e;
    }
  }, []);

  const refreshAll = useCallback(async () => {
    const [c] = await Promise.all([
      client.config().catch(() => null),
      refreshGyms().catch(() => {}),
    ]);
    if (c) setConfig(c);
    if (client.token) await refreshMe();
    return c ?? null;
  }, [refreshGyms, refreshMe]);

  useEffect(() => {
    (async () => {
      // index.ts already asked for the saved direction; if this process started
      // the other way (first launch, or a language change), reload once. Where a
      // reload is not possible the root `direction` style still mirrors screens.
      const wantRtl = savedLang() === 'ar';
      if (I18nManager.isRTL !== wantRtl && !__DEV__) {
        const tried = await SecureStore.getItemAsync('rtl-reload').catch(() => null);
        if (tried !== String(wantRtl)) {
          await SecureStore.setItemAsync('rtl-reload', String(wantRtl)).catch(() => {});
          const ok = await Updates.reloadAsync().then(() => true).catch(() => false);
          if (ok) return;
        }
      }
      if (I18nManager.isRTL === wantRtl) SecureStore.deleteItemAsync('rtl-reload').catch(() => {});
      const has = await restoreToken();
      try {
        // Boot must never wait on the network forever (a gated or unreachable
        // API would otherwise hold the splash): give config 6 seconds, then
        // open the app and let the screens' retry states do their work.
        const c = await Promise.race([
          client.config(),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('config-timeout')), 6000),
          ),
        ]);
        setConfig(c);
      } catch {
        /* offline at boot: screens show retry */
      }
      if (has) {
        await refreshGyms().catch(() => {});
        const fresh = await refreshMe();
        // No member and the token still there: the server was not reached, not a sign-out.
        if (!fresh && client.token) setStranded(true);
      }
      setReady(true);
    })();
  }, [refreshGyms, refreshMe]);

  const signedIn = !!me;
  useEffect(() => {
    if (!signedIn) return;
    const tick = () => {
      if (NativeAppState.currentState === 'active') refreshMe();
    };
    const iv = setInterval(tick, LIVE_MS);
    const sub = NativeAppState.addEventListener('change', (s) => {
      if (s === 'active') {
        refreshMe();
        refreshGyms().catch(() => {});
      }
    });
    return () => {
      clearInterval(iv);
      sub.remove();
    };
  }, [signedIn, refreshMe, refreshGyms]);

  const setLang = useCallback(async (l: Lang) => {
    await SecureStore.setItemAsync('lang', l).catch(() => {});
    const wantRtl = l === 'ar';
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(wantRtl);
    setLangState(l);
    // Native pieces (system dialogs, gestures) take the direction at process start.
    if (I18nManager.isRTL !== wantRtl && !__DEV__) await Updates.reloadAsync().catch(() => {});
  }, []);

  const signOut = useCallback(async () => {
    await unregisterPush();
    await client.logout().catch(() => {});
    await clearToken();
    removeDataFile();
    await SecureStore.deleteItemAsync('pending-topup').catch(() => {});
    setMe(null);
  }, [setMe]);

  const gymById = useCallback((id: string) => gyms.find((g) => g.id === id), [gyms]);
  const nowMs = useCallback(() => Date.now() + offset.current, []);

  setUiLang(lang);

  return (
    <Ctx.Provider
      value={{
        ready,
        lang,
        setLang,
        me,
        setMe,
        config,
        gyms,
        gymsFailed,
        gymById,
        refreshMe,
        refreshGyms,
        refreshAll,
        signOut,
        stranded,
        nowMs,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside provider');
  return v;
}
