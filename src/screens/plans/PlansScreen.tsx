import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Btn, C, Card, Chips, ErrorState, Screen, SelectField, Sheet, T, TopBar } from '../../design';
import { t } from '../../i18n';
import { useNav } from '../../navigation/types';
import { money, nm, stampDay } from '../../format';
import { SESSION_CHOICES, usePlans } from '../../features/plans/usePlans';
import { PlanCard } from './PlanCard';

/**
 * Plans: the website's three plan cards (Individual, and each package), for the member's gym and sessions per month.
 * Every number is the server's (plans and quote); buying a package is a second tap on a sheet, paid from the wallet.
 */
export function PlansScreen() {
  const nav = useNav();
  const { lang, config, me, refreshAll, active, plans, failed, top, best, quote, gym, n, pickable, pickGym, pickN, days, chosen, setChosen, busy, short, need, buy } = usePlans();
  const header = <TopBar lang={lang} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} title={t(lang, 'plTitle')} />;
  if (!me) return null;
  if (!config || (failed && !plans)) {
    return (
      <Screen header={header}>
        <ErrorState lang={lang} onRetry={refreshAll} message={failed ? t(lang, 'pcLoadErr') : undefined} />
      </Screen>
    );
  }

  return (
    <Screen header={header} onRefresh={refreshAll}>
      <T color={C.muted}>{t(lang, 'plSub')}</T>
      {active && (
        <Card style={s.activeCard}>
          <Badge tone="brand">{t(lang, 'bnActive')}</Badge>
          <T w="bold" size={18}>{nm(active, lang)}</T>
          <T w="bold" size={22}>{money(active.available, lang)}</T>
          <T size={13} color={C.muted}>
            {`${t(lang, 'bnLeftPct', { n: money(active.available, lang), pct: active.discountPct })} · ${t(lang, 'bnExpire', { d: stampDay(active.expiresAt, lang) })}`}
          </T>
        </Card>
      )}

      {pickable.length > 0 && (
        <View style={s.controls}>
          <SelectField
            label={t(lang, 'pcGymLabel')}
            value={gym ?? undefined}
            placeholder={t(lang, 'pcGymLabel')}
            options={pickable.map((g: any) => ({ id: g.slug, label: nm(g, lang) }))}
            onPick={pickGym}
            lang={lang}
          />
          <T w="semibold" size={13} style={s.label}>{t(lang, 'pcNLabel')}</T>
          <Chips options={SESSION_CHOICES.map((v) => ({ id: String(v), label: `${v} · ${t(lang, 'pcPerWeek', { n: v / 4 })}` }))} value={String(n)} onPick={(v) => pickN(Number(v))} />
        </View>
      )}

      {(plans ?? []).map((p) => (
        <PlanCard
          key={p.id}
          plan={p}
          quote={quote}
          lang={lang}
          isTop={p.id === top}
          isBest={p.id === best}
          held={!!active}
          current={!active}
          onBuy={() => setChosen(p)}
        />
      ))}
      <T size={13} color={C.muted} style={s.note}>{t(lang, 'pcNote')}</T>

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
  controls: { backgroundColor: C.limeSoft, borderRadius: 22, padding: 16, marginTop: 14 },
  label: { marginTop: 4, marginBottom: 8 },
  note: { marginTop: 16 },
});
