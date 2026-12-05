import React from 'react';
import { View } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { Btn, C, Card, ErrorState, Icon, Loading, Screen, T, DoneHero, PayOption, Section, TopBar } from '../../design';
import { t } from '../../i18n';
import type { RootRoutes } from '../../navigation/types';
import { money } from '../../format';
import { groupRef, type Method } from '../../features/wallet/pay';
import { useTopupResult } from '../../features/wallet/useTopupResult';
import { s } from './styles';

/** Top-up result. The feature polls the payment; this screen draws the outcome. */
export function TopupResultScreen() {
  const { id, back } = useRoute<RouteProp<RootRoutes, 'TopupResult'>>().params;
  const { lang, me, nav, payment, error, checking, check, recheck, toWallet, retry, doneLabel, finish } = useTopupResult(id, back);
  const topbar = (title: string, onBack?: () => void) => <TopBar lang={lang} title={title} onBack={onBack} />;

  if (!payment) {
    return (
      <Screen header={topbar(t(lang, 'tuTitle'), toWallet)}>
        {error ? <ErrorState lang={lang} onRetry={check} message={error} /> : <Loading lang={lang} />}
      </Screen>
    );
  }

  if (payment.status === 'succeeded') {
    return (
      <Screen
        header={topbar(t(lang, 'tuTitle'))}
        footer={<Btn title={t(lang, doneLabel)} style={{ marginBottom: 0 }} onPress={finish} />}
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
            <Btn title={t(lang, 'tuCheck')} loading={checking} onPress={recheck} />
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
