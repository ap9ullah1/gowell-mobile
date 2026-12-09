import React, { useCallback, useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { Banner, Btn, C, ErrorState, Icon, List, Loading, R, Screen, T, Toggle, TopBar, useToast } from '../../design';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { askPush, pushState, type PushState } from '../../features/notifications/push';
import { notifCategory } from '../../../shared/core/src/notifications.js';

type Pref = { cat: string; push: boolean; sound: boolean; locked: boolean };
const TONES: Record<string, [string, string]> = {
  brand: [C.brandSoft, C.brand], ok: [C.okSoft, C.ok], accent: [C.accentSoft, C.accent], info: [C.infoSoft, C.info], warm: [C.warmSoft, C.warm], bad: [C.badSoft, C.bad],
};

/** Per category: push to this phone and sound. Money and security always push. Also says when the phone itself blocks notifications. */
export function NotificationSettingsScreen() {
  const nav = useNav();
  const { lang } = useApp();
  const toast = useToast();
  const [prefs, setPrefs] = useState<Pref[] | null>(null);
  const [error, setError] = useState(false);
  const [sys, setSys] = useState<PushState>('granted');

  const load = useCallback(() => Promise.all([
    client.notifPrefs().then((r: any) => { setPrefs(r.prefs); setError(false); }, () => setError(true)),
    pushState().then(setSys, () => setSys('unavailable')),
  ]), []);
  useEffect(() => { void load(); }, [load]);

  const set = async (cat: string, kind: 'push' | 'sound', on: boolean) => {
    setPrefs((p) => p && p.map((x) => (x.cat === cat ? { ...x, [kind]: on } : x)));
    try { setPrefs((await client.setNotifPref({ cat, [kind]: on })).prefs); } catch (e) { toast(errText(lang, e)); void load(); }
  };

  return (
    <Screen header={<TopBar lang={lang} title={t(lang, 'ncSettings')} onBack={() => nav.goBack()} />} onRefresh={load}>
      <T color={C.muted} style={{ marginBottom: 12 }}>{t(lang, 'npLead')}</T>
      {sys === 'denied' && (
        <View style={{ marginBottom: 12 }}>
          <Banner tone="warm">{t(lang, 'npOffSys')}</Banner>
          <Btn small kind="secondary" title={t(lang, 'npOpenSys')} onPress={() => Linking.openSettings()} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
      {sys === 'ask' && <Btn small title={t(lang, 'npAskYes')} onPress={async () => { await askPush(lang); setSys(await pushState()); }} style={{ alignSelf: 'flex-start', marginBottom: 12 }} />}
      {error && !prefs ? (
        <ErrorState lang={lang} onRetry={load} />
      ) : !prefs ? (
        <Loading lang={lang} />
      ) : (
        <List>
          {prefs.map((p) => {
            const c = notifCategory(p.cat);
            const [bg, fg] = TONES[c?.tone || ''] || [C.surface2, C.muted];
            return (
              <View key={p.cat} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: C.line }}>
                <View style={{ width: 40, height: 40, borderRadius: R.sm, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={c?.icon || 'bell'} size={21} color={fg} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T w="bold">{t(lang, `ncat_${p.cat}`)}</T>
                  <T size={12} color={C.muted}>{p.locked ? t(lang, 'npLocked') : t(lang, `ncatd_${p.cat}`)}</T>
                </View>
                <View style={{ alignItems: 'center', gap: 2 }}>
                  <T size={11} w="bold" color={C.muted}>{t(lang, 'npPush')}</T>
                  <Toggle value={p.push} disabled={p.locked} label={t(lang, 'npPush')} onChange={(v) => set(p.cat, 'push', v)} />
                </View>
                <View style={{ alignItems: 'center', gap: 2 }}>
                  <T size={11} w="bold" color={C.muted}>{t(lang, 'npSound')}</T>
                  <Toggle value={p.sound} label={t(lang, 'npSound')} onChange={(v) => set(p.cat, 'sound', v)} />
                </View>
              </View>
            );
          })}
        </List>
      )}
    </Screen>
  );
}
