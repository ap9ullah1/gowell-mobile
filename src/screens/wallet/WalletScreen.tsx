import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useFocusEffect } from '@react-navigation/native';
import { Btn, C, Card, Icon, Screen, T, BalanceButton, BalanceCard, EmptyBlock, List, ListRow, Section, Strip, TopBar } from '../../design';
import { t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { ago, companyUsed, money, nm } from '../../format';
import { PENDING_KEY } from '../../features/wallet/pending';
import { txName } from '../../features/wallet/txName';
import { s } from './styles';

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
    <Screen tab header={<TopBar lang={lang} title={t(lang, 'tWallet')} onBack={() => nav.navigate('Tabs', { screen: 'Home' })} />} onRefresh={refreshMe}>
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
