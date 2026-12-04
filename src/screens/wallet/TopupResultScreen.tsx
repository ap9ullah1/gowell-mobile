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


import { clearPending } from './pending';
import { groupRef, type Method } from './pay';
import { s } from './styles';
/* ================= Top-up result (web SCREENS["topup-result"]) ================= */
export function TopupResultScreen() {
  const { id, back } = useRoute<RouteProp<RootRoutes, 'TopupResult'>>().params;
  const { lang, me, setMe, refreshMe } = useApp();
  const nav = useNav();
  const focused = useIsFocused();
  const [payment, setPayment] = useState<any | null>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const check = useCallback(async () => {
    try {
      const r = await client.payment(id);
      if (r.me) setMe(r.me);
      else if (r.payment.status === 'succeeded') await refreshMe();
      setPayment(r.payment);
      setError('');
      if (r.payment.status !== 'pending') {
        clearPending();
        if (Platform.OS === 'ios') WebBrowser.dismissBrowser()?.catch?.(() => {});
      }
    } catch (e) {
      setError(errText(lang, e));
    }
  }, [id, lang, refreshMe, setMe]);

  /* Picks the result up by itself while waiting, and the moment the member comes back from the checkout. */
  const waiting = !payment || payment.status === 'pending';
  useEffect(() => {
    if (!focused || !waiting) return;
    check();
    const iv = setInterval(check, 4000);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && check());
    return () => {
      clearInterval(iv);
      sub.remove();
    };
  }, [focused, waiting, check]);

  const toWallet = () => nav.popTo('Tabs', { screen: 'Wallet' });
  const topbar = (title: string, onBack?: () => void) => <TopBar lang={lang} title={title} onBack={onBack} />;

  if (!payment) {
    return (
      <Screen header={topbar(t(lang, 'tuTitle'), toWallet)}>
        {error ? <ErrorState lang={lang} onRetry={check} message={error} /> : <Loading lang={lang} />}
      </Screen>
    );
  }

  if (payment.status === 'succeeded') {
    const label = back === 'book' ? 'tuBack' : back === 'plans' ? 'tuBackPlans' : 'done';
    return (
      <Screen
        header={topbar(t(lang, 'tuTitle'))}
        footer={<Btn title={t(lang, label)} style={{ marginBottom: 0 }} onPress={() => (back && nav.canGoBack() ? nav.goBack() : toWallet())} />}
      >
        <DoneHero icon="check" tone="ok" title={t(lang, 'tuOk')} sub={t(lang, 'tuOkSub', { n: money(payment.amount, lang) })} />
        <Card>
          <T size={13} color={C.muted}>{t(lang, 'wBal')}</T>
          <T w="bold" size={22}>{money(me?.wallet ?? 0, lang)}</T>
        </Card>
      </Screen>
    );
  }

  if (payment.status === 'pending') {
    return (
      <Screen
        header={topbar(t(lang, 'tuTitle'), () => (nav.canGoBack() ? nav.goBack() : toWallet()))}
        footer={
          <>
            <Btn
              title={t(lang, 'tuCheck')}
              loading={checking}
              onPress={async () => {
                setChecking(true);
                await check();
                setChecking(false);
              }}
            />
            <Btn kind="ghost" title={t(lang, 'tWallet')} style={{ marginBottom: 0 }} onPress={toWallet} />
          </>
        }
      >
        <DoneHero icon="clock" tone="warm" title={t(lang, 'tuWaiting')} sub={payment.method === 'fawry' ? t(lang, 'tuWaitingSub') : undefined} />
        {payment.method === 'fawry' && !!payment.ref && (
          <Card style={{ alignItems: 'center' }}>
            <T size={13} color={C.muted}>{t(lang, 'fawryRef')}</T>
            <T w="bold" size={26} color={C.brand} ltr style={{ letterSpacing: 3 }}>{groupRef(payment.ref)}</T>
          </Card>
        )}
      </Screen>
    );
  }

  const retry = (method?: Method) => nav.replace('Topup', { amount: payment.amount, back, method });
  const alt = (icon: string, title: string, sub: string, method: Method) => (
    <PayOption
      key={method}
      radio={false}
      chevron
      title={title}
      sub={sub}
      onPress={() => retry(method)}
      logo={
        <View style={[s.logoPay, { backgroundColor: C.brandSoft }]}>
          <Icon name={icon} size={18} color={C.brand} />
        </View>
      }
    />
  );
  return (
    <Screen
      header={topbar(t(lang, 'tuResult'), toWallet)}
      footer={
        <>
          <Btn title={t(lang, 'tuRetry')} onPress={() => retry(payment.method)} />
          <Btn kind="ghost" icon="help" title={t(lang, 'tuSupport')} style={{ marginBottom: 0 }} onPress={() => nav.navigate('Support', { topic: 'payment' })} />
        </>
      }
    >
      <DoneHero icon="x" tone="bad" title={t(lang, 'tuFailed')} sub={t(lang, 'tuNoCharge')} />
      <View style={s.reason}>
        <T size={13} color={C.muted}>{t(lang, 'tuReasonT')}</T>
        <T w="bold">{t(lang, `pr_${payment.reason || (payment.status === 'expired' ? 'expired' : 'declined')}`)}</T>
      </View>
      <Section>{t(lang, 'tuTryOne')}</Section>
      {alt('card', t(lang, 'mCard'), t(lang, 'tuAltCard'), 'card')}
      {alt('wallet', t(lang, 'mVf'), t(lang, 'mVfSub'), 'vf')}
      {alt('ticket', t(lang, 'mFawry'), t(lang, 'tuAltFawry'), 'fawry')}
    </Screen>
  );
}
