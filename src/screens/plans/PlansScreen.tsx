import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Btn, C, Card, ErrorState, Loading, R, Screen, T } from '../../components';
import { Badge, Section, Sheet, TopBar, useToast } from '../../ui';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { money, nm, stampDay } from '../../format';

/**
 * Plans (web SCREENS.plans): one table, Individual and each package side by side.
 * Every number is the server's: prices, days and discounts from the plans, the
 * worked example from pricing.example. One orange button: the recommended plan.
 */
export function PlansScreen() {
  const { lang, config, me, setMe, refreshAll, refreshMe } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [chosen, setChosen] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshMe();
    }, [refreshMe]),
  );

  const header = <TopBar lang={lang} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} title={t(lang, 'plTitle')} />;
  if (!me) return null;
  if (!config) {
    return (
      <Screen header={header}>
        <ErrorState lang={lang} onRetry={refreshAll} />
      </Screen>
    );
  }

  const active = me.bundle;
  const packages: any[] = (config.membershipPlans ?? []).filter((p: any) => p.kind === 'package' && p.active !== false);
  const best = (packages.find((p) => p.popular) ?? packages[packages.length - 1])?.id;
  const example = config.pricing?.example;
  const exampleYou = (id: string) => example?.plans?.find((x: any) => x.id === id)?.you;
  const cols: any[] = [{ id: 'individual', individual: true, ar: t('ar', 'plIndividual'), en: t('en', 'plIndividual') }, ...packages];
  const days = (p: any) => p.validityDays || 30;

  const rows: [string, (c: any) => string][] = [
    [t(lang, 'cmpPrice'), (c) => (c.individual ? t(lang, 'plFree') : money(c.price, lang))],
    [t(lang, 'cmpValid'), (c) => (c.individual ? t(lang, 'cmpAlways') : t(lang, 'cmpDays', { n: days(c) }))],
    [t(lang, 'cmpDiscount'), (c) => `${c.individual ? 0 : Number(c.discountPct || 0)}%`],
    ...(example
      ? ([[t(lang, 'cmpExample', { n: money(example.base, lang) }), (c: any) => {
          const you = exampleYou(c.id);
          return you != null ? money(you, lang) : c.individual ? money(example.base, lang) : '';
        }]] as [string, (c: any) => string][])
      : []),
    [t(lang, 'cmpCredit'), (c) => (c.individual ? t(lang, 'cmpPayEach') : money(c.credit ?? c.price, lang))],
    [t(lang, 'cmpLeftover'), (c) => (c.individual ? t(lang, 'cmpNothingHeld') : t(lang, 'cmpBackWallet'))],
  ];

  const choose = (p: any) => setChosen(p);
  const short = chosen ? chosen.price - me.wallet : 0;
  const need = Math.max(config.rules?.minTopupEgp ?? 50, Math.ceil(short / 50) * 50);

  const buy = async () => {
    if (!chosen || busy) return;
    setBusy(true);
    try {
      const r = await client.buyBundle(chosen.id);
      setMe(r.me);
      toast(t(lang, 'bnBought', { bundle: nm(chosen, lang) }));
    } catch (e) {
      toast(errText(lang, e));
    } finally {
      setBusy(false);
      setChosen(null);
    }
  };

  return (
    <Screen header={header} onRefresh={refreshAll}>
      <T color={C.muted}>{t(lang, 'plSub')}</T>
      {active ? (
        <Card style={s.activeCard}>
          <Badge tone="brand">{t(lang, 'bnActive')}</Badge>
          <T w="bold" size={18}>{nm(active, lang)}</T>
          <T w="bold" size={22}>{money(active.available, lang)}</T>
          <T size={13} color={C.muted}>
            {`${t(lang, 'bnLeftPct', { n: money(active.available, lang), pct: active.discountPct })} · ${t(lang, 'bnExpire', { d: stampDay(active.expiresAt, lang) })}`}
          </T>
        </Card>
      ) : (
        <View style={s.current}>
          <Badge tone="ok">{t(lang, 'plActiveNow')}</Badge>
          <T size={13}>{t(lang, 'plIndividual')}</T>
        </View>
      )}

      <Section>{t(lang, 'cmpT')}</Section>
      <View style={s.tableRow}>
        {cols.map((c) => (
          <View key={c.id} style={[s.cell, s.head, c.id === best && s.hot, c.id === best && s.hotTop]}>
            {c.id === best && <T w="bold" size={11} color={C.brand} center>{t(lang, 'cmpRecommended')}</T>}
            <T w="bold" center>{nm(c, lang)}</T>
          </View>
        ))}
      </View>
      {rows.map(([label, value], i) => (
        <View key={label} style={s.group}>
          <T w="semibold" size={12} color={C.muted} style={{ paddingHorizontal: 6, paddingTop: 8 }}>{label}</T>
          <View style={s.tableRow}>
            {cols.map((c) => (
              <View key={c.id} style={[s.cell, c.id === best && s.hot, c.id === best && i === rows.length - 1 && s.hotBottom]}>
                <T w="bold" size={14} center>{value(c)}</T>
              </View>
            ))}
          </View>
        </View>
      ))}

      <View style={{ marginTop: 14 }}>
        {packages.map((p) => (
          <Btn
            key={p.id}
            kind={p.id === best ? 'primary' : 'secondary'}
            title={`${t(lang, 'cmpBuy', { plan: nm(p, lang) })} · ${money(p.price, lang)}`}
            onPress={() => choose(p)}
          />
        ))}
      </View>
      <T size={13} color={C.muted}>{t(lang, active ? 'plIndividualWhenPkgEnds' : 'plExpireBenefit')}</T>

      {/* Money leaves the wallet only after this second tap. */}
      <Sheet
        visible={!!chosen}
        title={chosen ? (short > 0 ? t(lang, 'bnNeed') : t(lang, 'cmpBuy', { plan: nm(chosen, lang) })) : ''}
        onClose={() => !busy && setChosen(null)}
      >
        {!!chosen && short > 0 && (
          <>
            <T color={C.muted} style={{ marginBottom: 12 }}>{t(lang, 'lowBal', { n: money(short, lang) })}</T>
            <Btn
              title={t(lang, 'topUpTo', { n: money(need, lang) })}
              onPress={() => {
                setChosen(null);
                nav.navigate('Topup', { amount: need, back: 'plans' });
              }}
            />
            <Btn kind="ghost" title={t(lang, 'close')} onPress={() => setChosen(null)} />
          </>
        )}
        {!!chosen && short <= 0 && (
          <>
            <T w="bold" size={26}>{money(chosen.price, lang)}</T>
            <T color={C.muted} style={{ marginBottom: 4 }}>{t(lang, 'plPkgMeta', { pct: chosen.discountPct, days: days(chosen) })}</T>
            <T size={13} color={C.muted} style={{ marginBottom: 12 }}>{t(lang, 'payWalletSub', { b: money(me.wallet, lang) })}</T>
            <Btn title={t(lang, 'cmpBuy', { plan: nm(chosen, lang) })} loading={busy} onPress={buy} />
            <Btn kind="ghost" title={t(lang, 'cancel')} onPress={() => setChosen(null)} />
          </>
        )}
      </Sheet>
    </Screen>
  );
}

const s = StyleSheet.create({
  activeCard: { borderColor: C.brand, marginTop: 14 },
  current: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  tableRow: { flexDirection: 'row' },
  group: { borderTopWidth: 1, borderTopColor: C.line },
  cell: { flex: 1, paddingVertical: 8, paddingHorizontal: 4, justifyContent: 'center', alignItems: 'center' },
  head: { justifyContent: 'flex-end', paddingTop: 12 },
  hot: { backgroundColor: C.limeSoft },
  hotTop: { borderTopStartRadius: R.md, borderTopEndRadius: R.md },
  hotBottom: { borderBottomStartRadius: R.md, borderBottomEndRadius: R.md },
});
