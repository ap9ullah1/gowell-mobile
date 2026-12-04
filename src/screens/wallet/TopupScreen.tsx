import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect, useIsFocused, useRoute, type RouteProp } from '@react-navigation/native';
import { Btn, C, Card, ErrorState, F, Field, Icon, Loading, R, Screen, T } from '../../components';
import { BalanceButton, BalanceCard, DoneHero, EmptyBlock, List, ListRow, PayOption, Section, Sheet, Strip, TopBar, useToast } from '../../ui';
import { API_BASE, client } from '../../api';
import { errText, t, type Lang } from '../../i18n';
import { useApp } from '../../store';
import { useNav, type RootRoutes } from '../../navigation/types';
import { ago, companyUsed, money, nm } from '../../format';
import { normPhone } from '../../../shared/core/src/validate.js';
import { latin } from '../../../shared/core/src/digits.js';


import { PENDING_KEY } from './pending';
import { METHODS, PRESETS, absolute, groupRef, openCheckout, type Method } from './pay';
import { s } from './styles';
/* ================= Top up (web SCREENS.topup) ================= */
export function TopupScreen() {
  const params = useRoute<RouteProp<RootRoutes, 'Topup'>>().params;
  const start = params?.amount;
  const back = params?.back;
  const startMethod = params?.method;
  const { lang, me, config } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [amount, setAmount] = useState(start ?? 200);
  const [other, setOther] = useState(!PRESETS.includes(start ?? 200));
  const [method, setMethod] = useState<Method>(startMethod ?? 'card');
  const [vf, setVf] = useState('');
  const [busy, setBusy] = useState(false);
  const [fawry, setFawry] = useState<{ ref: string; id: string; url: string } | null>(null);
  /* One key per attempt: a double tap cannot charge twice, a changed amount or method is a new attempt. */
  const key = useRef('');
  useEffect(() => {
    key.current = '';
  }, [amount, method, vf]);

  if (!me) return null;
  const min = config?.rules?.minTopupEgp ?? 50;
  const max = config?.rules?.maxTopupEgp ?? 20000;

  const result = (id: string, url?: string) => nav.replace('TopupResult', { id, back, url });

  const pay = async () => {
    if (busy) return;
    if (amount < min || amount > max) return toast(t(lang, 'tuRange', { min: money(min, lang), max: money(max, lang) }));
    if (method === 'vf' && !normPhone(vf)) return toast(t(lang, 'ePhone'));
    setBusy(true);
    key.current = key.current || `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      const r = await client.topup({ amount, method, key: key.current, ...(method === 'vf' ? { vf: normPhone(vf) } : {}) });
      const url = absolute(r.checkoutUrl || `/pay/${encodeURIComponent(r.payment.id)}`);
      /* Survives the checkout round-trip and an app restart: the wallet offers the check again. */
      await SecureStore.setItemAsync(PENDING_KEY, r.payment.id).catch(() => {});
      if (method === 'fawry' && r.payment.ref && url.startsWith(`${API_BASE}/pay/`)) {
        setFawry({ ref: r.payment.ref, id: r.payment.id, url });
        return;
      }
      result(r.payment.id, url);
      openCheckout(url);
    } catch (e) {
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const goBack = () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs', { screen: 'Wallet' }));
  const methodRow = (m: (typeof METHODS)[number]) => (
    <PayOption
      key={m.id}
      title={t(lang, m.name)}
      sub={t(lang, m.sub)}
      selected={method === m.id}
      onPress={() => setMethod(m.id)}
      logo={
        <View style={[s.logoPay, { backgroundColor: m.color }]}>
          <T w="bold" size={10} color="#fff">{m.mark}</T>
        </View>
      }
    />
  );

  return (
    <Screen
      header={<TopBar lang={lang} onBack={goBack} title={t(lang, 'tuTitle')} />}
      footer={<Btn title={t(lang, 'tuPay', { n: money(amount, lang) })} loading={busy} onPress={pay} style={{ marginBottom: 0 }} />}
    >
      <Card style={{ alignItems: 'center' }}>
        <T size={13} color={C.muted}>{t(lang, 'wBal')}</T>
        <T w="bold" size={22}>{money(me.wallet, lang)}</T>
      </Card>
      <Section>{t(lang, 'tuAmount')}</Section>
      <View style={s.amounts}>
        {PRESETS.map((a) => {
          const on = !other && amount === a;
          return (
            <Pressable
              key={a}
              style={[s.amount, on && s.amountOn]}
              onPress={() => {
                setOther(false);
                setAmount(a);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <T w="bold" color={on ? C.brand : C.ink}>{money(a, lang)}</T>
            </Pressable>
          );
        })}
        <Pressable
          style={[s.amount, s.amountWide, other && s.amountOn]}
          onPress={() => setOther(true)}
          accessibilityRole="button"
          accessibilityState={{ selected: other }}
        >
          <T w="bold" color={other ? C.brand : C.ink}>{t(lang, 'tuOther')}</T>
        </Pressable>
      </View>
      {other && (
        <TextInput
          style={s.amountInput}
          value={amount ? String(amount) : ''}
          onChangeText={(v) => setAmount(Math.floor(Number(latin(v).replace(/\D/g, '')) || 0))}
          keyboardType="number-pad"
          maxLength={6}
          accessibilityLabel={t(lang, 'tuAmount')}
        />
      )}
      <T size={13} color={C.muted}>{t(lang, 'tuRange', { min: money(min, lang), max: money(max, lang) })}</T>

      <Section>{t(lang, 'tuMethod')}</Section>
      <T w="bold" size={13} color={C.muted} style={{ marginBottom: 6 }}>{t(lang, 'tuInstantT')}</T>
      {METHODS.filter((m) => m.id !== 'fawry').map(methodRow)}
      <T w="bold" size={13} color={C.muted} style={{ marginVertical: 6 }}>{t(lang, 'tuLaterT')}</T>
      {METHODS.filter((m) => m.id === 'fawry').map(methodRow)}
      {method === 'vf' && <Field label={t(lang, 'vfNumber')} value={vf} onChangeText={setVf} keyboard="phone-pad" placeholder="01XXXXXXXXX" ltr />}
      <View style={s.inline}>
        <Icon name="shield" size={15} color={C.muted} />
        <T size={13} color={C.muted} style={{ flex: 1 }}>{t(lang, 'tuSecure')}</T>
      </View>

      <Sheet visible={busy}>
        <ActivityIndicator size="large" color={C.brand} style={{ marginTop: 20 }} />
        <T center style={{ marginVertical: 16 }}>{t(lang, 'tuProcessing')}</T>
      </Sheet>
      <Sheet visible={!!fawry} title={t(lang, 'fawryRef')} onClose={() => fawry && result(fawry.id, fawry.url)}>
        {!!fawry && (
          <>
            <View style={s.code}>
              <T w="bold" size={26} color={C.brand} center ltr style={{ letterSpacing: 3 }}>{groupRef(fawry.ref)}</T>
            </View>
            <T size={13} color={C.muted}>{t(lang, 'fawryHow')}</T>
            <T size={13} color={C.muted} style={{ marginVertical: 8 }}>{t(lang, 'fawryValid')}</T>
            <Btn
              title={t(lang, 'fawryPaid')}
              onPress={() => {
                const f = fawry;
                setFawry(null);
                result(f.id, f.url);
                openCheckout(f.url);
              }}
            />
            <Btn
              kind="ghost"
              title={t(lang, 'fawryLater')}
              onPress={() => {
                const f = fawry;
                setFawry(null);
                result(f.id, f.url);
              }}
            />
          </>
        )}
      </Sheet>
    </Screen>
  );
}
