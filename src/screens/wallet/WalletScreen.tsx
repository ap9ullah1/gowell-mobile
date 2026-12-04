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
import { s } from './styles';
/** The server names a row by a string key and values; ids become names here (web `txName`). */
function txName(x: any, lang: Lang, config: any, gymById: (id: string) => any) {
  const v = { ...(x.v ?? {}) };
  if (x.k === 'txBundleBuy') {
    return t(lang, 'txBundleBuy', { bundle: nm((config?.bundles ?? []).find((b: any) => b.id === v.bundle), lang) || v.bundle });
  }
  if (v.plan) v.plan = nm((config?.membershipPlans ?? []).find((p: any) => p.id === v.plan), lang) || v.plan;
  if (v.gym) v.gym = nm(gymById(v.gym), lang);
  return t(lang, x.k === 'txSession' ? 'txSession' : x.k, v);
}

/* ================= Wallet (web SCREENS.wallet) ================= */
export function WalletScreen() {
  const { lang, me, config, gymById, refreshMe } = useApp();
  const nav = useNav();
  const [pending, setPending] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      refreshMe();
      SecureStore.getItemAsync(PENDING_KEY).then(setPending).catch(() => {});
    }, [refreshMe]),
  );

  if (!me) return null;
  const co = me.company;
  const tx: any[] = me.tx ?? [];
  const icon = (x: any) => (x.amount > 0 ? (x.k === 'txRefund' ? 'back' : 'plus') : x.k === 'txPlan' ? 'crown' : 'ticket');

  return (
    <Screen tab header={<TopBar lang={lang} title={t(lang, 'tWallet')} />} onRefresh={refreshMe}>
      <BalanceCard
        label={t(lang, 'wBal')}
        amount={money(me.wallet, lang)}
        note={me.bundle ? t(lang, 'bnLeftPct', { n: money(me.bundle.available, lang), pct: me.bundle.discountPct }) : undefined}
      >
        <BalanceButton solid icon="plus" title={t(lang, 'wTop')} onPress={() => nav.navigate('Topup')} />
        <BalanceButton icon="crown" title={t(lang, 'plTitle')} onPress={() => nav.navigate('Plans')} />
      </BalanceCard>
      {!!pending && (
        <Strip icon="clock" tone="warm" onPress={() => nav.navigate('TopupResult', { id: pending })}>
          {`${t(lang, 'tuWaiting')} · ${t(lang, 'tuCheck')}`}
        </Strip>
      )}
      {!!co && (
        <Card>
          <View style={s.inline}>
            <Icon name="bld" size={18} color={C.brand} />
            <T w="bold">{t(lang, 'wCo')}</T>
          </View>
          <T size={13} color={C.muted}>{t(lang, 'wCoSub', { co: nm(co, lang), share: co.share, used: companyUsed(me), cap: co.cap })}</T>
        </Card>
      )}
      <View style={s.inline}>
        <Icon name="shield" size={15} color={C.muted} />
        <T size={13} color={C.muted} style={{ flexShrink: 1 }}>{t(lang, 'wWithdraw')}</T>
      </View>
      <Section>{t(lang, 'wHistory')}</Section>
      {tx.length ? (
        <List>
          {tx.map((x) => (
            <ListRow
              key={x.id}
              icon={icon(x)}
              title={txName(x, lang, config, gymById)}
              sub={ago(x.at, lang)}
              right={
                <T w="bold" color={x.amount > 0 ? C.ok : C.ink}>
                  {`⁦${x.amount > 0 ? '+' : '−'}${money(Math.abs(x.amount), lang)}⁩`}
                </T>
              }
            />
          ))}
        </List>
      ) : (
        <EmptyBlock icon="wallet" title={t(lang, 'wNoTx')} sub={t(lang, 'wNoTxSub')}>
          <Btn small title={t(lang, 'wTop')} onPress={() => nav.navigate('Topup')} />
        </EmptyBlock>
      )}
    </Screen>
  );
}
