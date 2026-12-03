import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import { Btn, Card, Row, Screen, Sub, Title } from '../components';
import { client } from '../api';
import { errText, t } from '../i18n';
import { useApp } from '../store';
import { fmtEgp } from '../../shared/core/src/money.js';

export function Plans() {
  const { lang, config, me, setMe } = useApp();
  const [busy, setBusy] = useState<string | null>(null);
  const bundles = config?.bundles ?? [];
  const example = config?.pricing?.example;

  const buy = (b: any) => {
    Alert.alert(t(lang, 'cmpBuy', { plan: lang === 'ar' ? b.ar : b.en }), `${fmtEgp(b.price, lang)} · ${b.discountPct}%`, [
      { text: t(lang, 'cancel'), style: 'cancel' },
      {
        text: t(lang, 'bookBtn'),
        onPress: async () => {
          setBusy(b.id);
          try {
            const r = await client.buyBundle(b.id);
            setMe(r.me);
            Alert.alert('', t(lang, 'nBundle', { bundle: lang === 'ar' ? b.ar : b.en }));
          } catch (e) {
            Alert.alert('', errText(lang, e));
          } finally {
            setBusy(null);
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <Title>{t(lang, 'plTitle')}</Title>
      {!!me?.bundle && (
        <Card>
          <Text style={{ fontWeight: '700' }}>
            {lang === 'ar' ? me.bundle.ar : me.bundle.en} · {fmtEgp(me.bundle.available, lang)}
          </Text>
          <Sub>{t(lang, 'bnExpire', { d: new Date(me.bundle.expiresAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB') })}</Sub>
          <Sub>{t(lang, 'plExpireBenefit')}</Sub>
        </Card>
      )}
      {bundles.map((b: any) => (
        <Card key={b.id}>
          <Text style={{ fontSize: 17, fontWeight: '700' }}>{lang === 'ar' ? b.ar : b.en}</Text>
          <Row label={t(lang, 'cmpPrice')} value={fmtEgp(b.price, lang)} />
          <Sub>{t(lang, 'plPkgMeta', { pct: b.discountPct, days: b.days })}</Sub>
          {!!example && (
            <Sub>
              {fmtEgp(example.base, lang)} → {fmtEgp(example.plans.find((p: any) => p.id === b.membershipPlan)?.you ?? example.base, lang)}
            </Sub>
          )}
          <Btn title={t(lang, 'cmpBuy', { plan: lang === 'ar' ? b.ar : b.en })} onPress={() => buy(b)} loading={busy === b.id} />
        </Card>
      ))}
      <Sub>{t(lang, 'bundlePrices')}</Sub>
    </Screen>
  );
}
