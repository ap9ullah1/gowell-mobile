import React from 'react';
import { Badge, Btn, ErrorState, List, ListRow, Loading, Screen, T, TopBar, C } from '../../design';
import { t } from '../../i18n';
import { useNav } from '../../navigation/types';
import { stampDay } from '../../format';
import { useDevices } from '../../features/profile/useDevices';

const NAMES: Record<string, string> = { app_ios: 'dvAppIos', app_android: 'dvAppAndroid', phone: 'dvPhone', computer: 'dvComputer', other: 'dvOther' };

/** Signed-in devices. */
export function DevicesScreen() {
  const nav = useNav();
  const { lang, devices, error, load, busy, logoutOthers } = useDevices();
  const others = (devices ?? []).filter((d) => !d.current).length;
  return (
    <Screen
      header={<TopBar lang={lang} title={t(lang, 'dvTitle')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />}
      onRefresh={load}
      footer={
        others ? <Btn kind="danger" title={t(lang, 'dvLogoutOthers')} loading={busy} onPress={logoutOthers} style={{ marginBottom: 0 }} /> : undefined
      }
    >
      {!devices ? (
        error ? <ErrorState lang={lang} onRetry={load} message={error} /> : <Loading lang={lang} />
      ) : (
        <>
          <List>
            {devices.map((d, i) => (
              <ListRow
                key={i}
                icon={d.device === 'computer' ? 'globe' : 'phone'}
                title={t(lang, NAMES[d.device] ?? 'dvOther')}
                sub={t(lang, 'dvSince', { d: stampDay(d.createdAt, lang) })}
                right={d.current ? <Badge tone="ok">{t(lang, 'dvThis')}</Badge> : undefined}
              />
            ))}
          </List>
          {!others && <T size={13} color={C.muted} center>{t(lang, 'dvOnly')}</T>}
        </>
      )}
    </Screen>
  );
}
