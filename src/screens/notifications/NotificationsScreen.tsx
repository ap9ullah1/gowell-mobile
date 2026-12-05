import React from 'react';
import { View } from 'react-native';
import { Btn, Screen, EmptyBlock, List, ListRow, TopBar } from '../../design';
import { t } from '../../i18n';
import { useNav } from '../../navigation/types';
import { ago } from '../../format';
import { useInbox } from '../../features/notifications/useInbox';

/** The notification centre (web SCREENS.notifications): the server's one inbox; opening it marks everything read. */
export function NotificationsScreen() {
  const nav = useNav();
  const { lang, me, refreshMe, busy, fresh, textFor, act, iconFor } = useInbox();

  if (!me) return null;
  const notifs: any[] = me.notifs ?? [];

  return (
    <Screen
      header={<TopBar lang={lang} title={t(lang, 'nTitle')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />}
      onRefresh={refreshMe}
    >
      {notifs.length ? (
        <List>
          {notifs.map((n) => (
            <ListRow key={n.id} icon={iconFor(n.k)} title={textFor(n)} sub={ago(n.at, lang)} highlight={fresh.has(n.id)}>
              {n.k === 'nTopupFailed' && (
                <Btn
                  small
                  kind="secondary"
                  title={t(lang, 'tuRetry')}
                  onPress={() => nav.navigate('Topup', { amount: Number(n.v?.n) || undefined })}
                  style={{ marginTop: 8, marginBottom: 0 }}
                />
              )}
              {n.k === 'nInvite' && !me.company && !n.done && (
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <Btn small title={t(lang, 'nAccept')} loading={busy === `${n.id}:accept`} onPress={() => act(n, 'accept')} style={{ marginBottom: 0 }} />
                  <Btn small kind="secondary" title={t(lang, 'nDecline')} loading={busy === `${n.id}:decline`} onPress={() => act(n, 'decline')} style={{ marginBottom: 0 }} />
                </View>
              )}
            </ListRow>
          ))}
        </List>
      ) : (
        <EmptyBlock icon="bell" title={t(lang, 'nEmpty')} sub={t(lang, 'nEmptySub')} />
      )}
    </Screen>
  );
}
