import React, { useState } from 'react';
import { Alert, Linking, Text } from 'react-native';
import { Btn, Card, Chips, Field, Row, Screen, Sub, Title } from '../components';
import { client } from '../api';
import { errText, t } from '../i18n';
import { useApp } from '../store';
import { fmtEgp } from '../../shared/core/src/money.js';
import type { Go } from './Gyms';

const METHODS = ['card', 'vf', 'insta', 'fawry'] as const;

export function Wallet({ go }: { go: Go }) {
  const { lang, me } = useApp();
  if (!me) return null;
  return (
    <Screen>
      <Title>{t(lang, 'tWallet')}</Title>
      <Card>
        <Sub>{t(lang, 'payWallet')}</Sub>
        <Text style={{ fontSize: 30, fontWeight: '800' }}>{fmtEgp(me.wallet, lang)}</Text>
        {!!me.bundle && (
          <Sub>
            {t(lang, 'withBundle')}: {fmtEgp(me.bundle.available, lang)} · {t(lang, 'bnExpire', { d: new Date(me.bundle.expiresAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB') })}
          </Sub>
        )}
      </Card>
      <Btn title={t(lang, 'topUp')} onPress={() => go({ name: 'topup' })} />
      {!!(me.tx ?? []).length && <Sub>{t(lang, 'wHistory')}</Sub>}
      {(me.tx ?? []).map((row: any) => (
        <Card key={row.id}>
          <Row
            label={t(lang, row.k, row.v ?? {})}
            value={`${row.amount > 0 ? '+' : ''}${fmtEgp(row.amount, lang)}`}
          />
          <Sub>{new Date(row.at).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB')}</Sub>
        </Card>
      ))}
    </Screen>
  );
}

export function Topup({ go }: { go: Go }) {
  const { lang, config, setMe, refreshMe } = useApp();
  const [amount, setAmount] = useState('200');
  const [method, setMethod] = useState<(typeof METHODS)[number]>('card');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const rules = config?.rules;
  const start = async () => {
    const egp = Number(amount);
    if (!egp) return;
    setBusy(true);
    try {
      const key = `ios-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const r = await client.topup({ amount: egp, method, key, ...(method === 'vf' ? { vf: phone } : {}) });
      setPaymentId(r.payment.id);
      if (r.checkoutUrl) {
        Linking.openURL(r.checkoutUrl).catch(() => {});
        setNote(t(lang, 'tuWaiting'));
      } else if (r.payment?.ref || r.next) {
        setNote(String(r.payment?.ref ?? r.next));
      }
    } catch (e) {
      Alert.alert('', errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const check = async () => {
    if (!paymentId) return;
    setBusy(true);
    try {
      const r = await client.payment(paymentId);
      if (r.me) setMe(r.me);
      else await refreshMe();
      if (r.payment.status === 'succeeded') {
        Alert.alert('', t(lang, 'nTopup', { n: fmtEgp(r.payment.amount, lang) }));
        go({ name: 'wallet' });
      } else {
        setNote(t(lang, r.payment.status === 'failed' ? 'tuFailed' : 'tuWaiting'));
      }
    } catch (e) {
      Alert.alert('', errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Btn title={t(lang, 'back')} kind="ghost" onPress={() => go({ name: 'wallet' })} />
      <Title>{t(lang, 'topUp')}</Title>
      {!!rules && (
        <Sub>
          {fmtEgp(rules.minTopupEgp, lang)} – {fmtEgp(rules.maxTopupEgp, lang)}
        </Sub>
      )}
      <Field label={t(lang, 'tuAmount')} value={amount} onChangeText={setAmount} keyboard="numeric" />
      <Chips
        options={[
          { id: 'card', label: t(lang, 'mCard') },
          { id: 'vf', label: t(lang, 'mVf') },
          { id: 'insta', label: t(lang, 'mInsta') },
          { id: 'fawry', label: t(lang, 'mFawry') },
        ]}
        value={method}
        onPick={(v) => setMethod(v as (typeof METHODS)[number])}
      />
      {method === 'vf' && <Field label={t(lang, 'vfNumber')} value={phone} onChangeText={setPhone} keyboard="phone-pad" />}
      {!!note && <Sub>{note}</Sub>}
      {!paymentId ? (
        <Btn title={t(lang, 'topUpTo', { n: fmtEgp(Number(amount) || 0, lang) })} onPress={start} loading={busy} />
      ) : (
        <Btn title={t(lang, 'tuCheck')} onPress={check} loading={busy} />
      )}
      <Btn title={t(lang, 'tuSupport')} kind="ghost" onPress={() => go({ name: 'profile' })} />
    </Screen>
  );
}
