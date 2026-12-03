import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as Updates from 'expo-updates';
import { I18nManager } from 'react-native';
import { client, clearToken, restoreToken } from './api';
import type { Lang } from './i18n';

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
  gymById: (id: string) => Gym | undefined;
  refreshMe: () => Promise<Me | null>;
  refreshGyms: () => Promise<void>;
  refreshAll: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState<Lang>('ar');
  const [me, setMe] = useState<Me | null>(null);
  const [config, setConfig] = useState<any | null>(null);
  const [gyms, setGyms] = useState<Gym[]>([]);

  const refreshMe = useCallback(async () => {
    try {
      const r = await client.me();
      setMe(r.me);
      return r.me as Me;
    } catch {
      setMe(null);
      return null;
    }
  }, []);

  const refreshGyms = useCallback(async () => {
    const r = await client.gyms();
    setGyms(r.gyms ?? []);
  }, []);

  const refreshAll = useCallback(async () => {
    const [c] = await Promise.all([
      client.config().catch(() => null),
      refreshGyms().catch(() => {}),
    ]);
    if (c) setConfig(c);
    if (client.token) await refreshMe();
  }, [refreshGyms, refreshMe]);

  useEffect(() => {
    (async () => {
      const saved = await SecureStore.getItemAsync('lang').catch(() => null);
      if (saved === 'en' || saved === 'ar') {
        setLangState(saved);
        const wantRtl = saved === 'ar';
        if (I18nManager.isRTL !== wantRtl) {
          I18nManager.forceRTL(wantRtl);
          if (Updates.reloadAsync) {
            await Updates.reloadAsync().catch(() => {});
            return;
          }
        }
      }
      const has = await restoreToken();
      try {
        const c = await client.config();
        setConfig(c);
      } catch {
        /* offline at boot: screens show retry */
      }
      if (has) {
        await refreshGyms().catch(() => {});
        await refreshMe();
      }
      setReady(true);
    })();
  }, [refreshGyms, refreshMe]);

  const setLang = useCallback(
    async (l: Lang) => {
      await SecureStore.setItemAsync('lang', l).catch(() => {});
      const wantRtl = l === 'ar';
      if (I18nManager.isRTL !== wantRtl) {
        I18nManager.allowRTL(true);
        I18nManager.forceRTL(wantRtl);
        // Direction only applies at process start; reload into the new direction.
        if (Updates.reloadAsync) {
          await Updates.reloadAsync().catch(() => setLangState(l));
          return;
        }
      }
      setLangState(l);
    },
    [],
  );

  const signOut = useCallback(async () => {
    await client.logout().catch(() => {});
    await clearToken();
    setMe(null);
  }, []);

  const gymById = useCallback((id: string) => gyms.find((g) => g.id === id), [gyms]);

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
        gymById,
        refreshMe,
        refreshGyms,
        refreshAll,
        signOut,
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
