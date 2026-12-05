import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Btn, C, Card, ErrorState, PlanCompare, Screen, T, Badge, Section, Sheet, TopBar } from '../../design';
import { t } from '../../i18n';
import { useNav } from '../../navigation/types';
import { money, nm, stampDay } from '../../format';
import { usePlans } from '../../features/plans/usePlans';

/**
 * Plans (web SCREENS.plans): one table, Individual and each package side by side.
 * Every number is the server's: prices, days and discounts from the plans, the
 * worked example from pricing.example. One orange button: the recommended plan.
 */
export function PlansScreen() {
  const nav = useNav();
  const { lang, config, me, refreshAll, active, best, cols, rows, days, chosen, setChosen, busy, short, need, buy, packages } = usePlans();
  const header = <TopBar lang={lang} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} title={t(lang, 'plTitle')} />;
  if (!me) return null;
  if (!config) {
    return (
      <Screen header={header}>
        <ErrorState lang={lang} onRetry={refreshAll} />
      </Screen>
    );
  }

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
      <PlanCompare
        recommended={t(lang, 'cmpRecommended')}
        bestId={best}
        columns={cols.map((c) => ({ id: c.id, title: nm(c, lang) }))}
        rows={rows.map(([label, value]) => ({ label, cells: cols.map((c) => value(c)) }))}
      />

      <View style={{ marginTop: 14 }}>
        {packages.map((p) => (
          <Btn
            key={p.id}
            kind={p.id === best ? 'primary' : 'secondary'}
            title={`${t(lang, 'cmpBuy', { plan: nm(p, lang) })} · ${money(p.price, lang)}`}
            onPress={() => setChosen(p)}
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
});
