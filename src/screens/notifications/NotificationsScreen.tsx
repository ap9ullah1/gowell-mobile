import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Btn, Screen } from '../../components';
import { EmptyBlock, List, ListRow, TopBar, useToast } from '../../ui';
import { client, raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { ago, money, nm } from '../../format';

const ICONS: Record<string, string> = {
  nBooked: 'ticket', nVisited: 'check', nLoyalty: 'gift', nInvite: 'bld', nJoined: 'bld', nLeft: 'bld', nRemoved: 'bld',
  nTopup: 'wallet', nCancelled: 'x', nPlan: 'crown', nBundle: 'crown', nPw: 'lock', nGymCancel: 'x', nAdjust: 'wallet', nTicket: 'help',
};

/** The notification centre (web SCREENS.notifications): the server's one inbox; opening it marks everything read. */
export function NotificationsScreen() {
  const { lang, me, config, refreshMe, setMe, gymById } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [busy, setBusy] = useState('');
  /* What was unread when the screen opened stays tinted while it is open. */
  const [fresh] = useState(() => new Set((me?.notifs ?? []).filter((n: any) => !n.read).map((n: any) => n.id)));

  useEffect(() => {
    client.readNotifs().then(() => refreshMe()).catch(() => {});
  }, [refreshMe]);

  if (!me) return null;
  const notifs: any[] = me.notifs ?? [];

  const textFor = (n: any) => {
    const v: Record<string, any> = { ...(n.v ?? {}) };
    if (v.gym) v.gym = nm(gymById(String(v.gym)), lang);
    if (v.co) v.co = nm(v.coName, lang) || v.co;
    if (n.k === 'nInvite') {
      v.role = t(lang, (v.type || 'employee') === 'client' || v.type === 'premium' ? 'rolePremium' : 'roleEmployee');
    }
    if (v.plan) v.plan = nm((config?.membershipPlans ?? []).find((p: any) => p.id === v.plan), lang) || v.plan;
    if (v.n) v.n = money(Number(v.n), lang);
    return t(lang, n.k, v);
  };

  const act = async (n: any, kind: 'accept' | 'decline') => {
    setBusy(`${n.id}:${kind}`);
    try {
      const r = await raw('POST', `/notifications/${encodeURIComponent(n.id)}/${kind}`, {});
      if (r.me) {
        setMe(r.me);
        if (kind === 'accept' && r.me.company) toast(t(lang, 'jDone', { co: nm(r.me.company, lang) }));
      } else await refreshMe();
    } catch (e) {
      toast(errText(lang, e));
    } finally {
      setBusy('');
    }
  };

  return (
    <Screen
      header={<TopBar lang={lang} title={t(lang, 'nTitle')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />}
      onRefresh={refreshMe}
    >
      {notifs.length ? (
        <List>
          {notifs.map((n) => (
            <ListRow key={n.id} icon={ICONS[n.k] ?? 'bell'} title={textFor(n)} sub={ago(n.at, lang)} highlight={fresh.has(n.id)}>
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
