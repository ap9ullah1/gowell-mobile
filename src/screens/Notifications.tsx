import React, { useEffect } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Card, Empty, Screen, Title } from '../components';
import { client, raw } from '../api';
import { errText, t } from '../i18n';
import { useApp } from '../store';
import { fmtEgp } from '../../shared/core/src/money.js';

export function Notifications() {
  const { lang, me, setMe, refreshMe, gymById } = useApp();

  useEffect(() => {
    client.readNotifs().catch(() => {});
    refreshMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!me) return null;
  const notifs = me.notifs ?? [];

  const act = async (n: any, kind: 'accept' | 'decline') => {
    try {
      const r = await raw('POST', `/notifications/${encodeURIComponent(n.id)}/${kind}`, {});
      if (r.me) setMe(r.me);
      else await refreshMe();
    } catch (e) {
      Alert.alert('', errText(lang, e));
    }
  };

  const textFor = (n: any) => {
    const v: Record<string, unknown> = { ...(n.v ?? {}) };
    if (v.gym) {
      const g = gymById(String(v.gym));
      if (g) v.gym = lang === 'ar' ? g.ar : g.en;
    }
    if (v.co && me.company) v.co = lang === 'ar' ? me.company.ar : me.company.en;
    if (v.n) v.n = fmtEgp(Number(v.n), lang);
    return t(lang, n.k, v);
  };

  return (
    <Screen>
      <Title>{t(lang, 'nTitle')}</Title>
      {!notifs.length && <Empty title={t(lang, 'nEmpty')} sub={t(lang, 'nEmptySub')} />}
      {notifs.map((n: any) => (
        <Card key={n.id}>
          <Text>{textFor(n)}</Text>
          <Text style={{ color: '#596070', fontSize: 12 }}>
            {new Date(n.at).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB')}
          </Text>
          {n.k === 'nInvite' && !n.done && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Btn title={t(lang, 'nAccept')} onPress={() => act(n, 'accept')} />
              <Btn title={t(lang, 'nDecline')} kind="secondary" onPress={() => act(n, 'decline')} />
            </View>
          )}
        </Card>
      ))}
    </Screen>
  );
}
