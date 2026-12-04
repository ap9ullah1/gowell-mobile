import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRoute, type RouteProp } from '@react-navigation/native';
import { Btn, C, Card, CheckRow, ErrorState, Icon, Loading, R, Screen, T } from '../../components';
import { PayOption, Rule, Section, SumRow, TopBar, patterns, useToast } from '../../ui';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav, type RootRoutes } from '../../navigation/types';
import { cairoWhen, dateLabel, dayName, money, nm, shortDate, winTxt } from '../../format';

/**
 * Book (web SCREENS.book): day, price, pay. One booking = one entry on one day.
 * Every state, price and rule here comes from the server (GET gyms/:id/days);
 * the screen only draws it and sends the member's choice.
 */
export function BookScreen() {
  const { id } = useRoute<RouteProp<RootRoutes, 'Book'>>().params;
  const { lang, me, setMe, config, gymById, refreshMe, nowMs } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState('');
  const [day, setDay] = useState('');
  /* The member's choice (the package by default). A day the package cannot cover falls back to the wallet without changing it. */
  const [pref, setPref] = useState<'bundle' | 'wallet'>('bundle');
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);

  const bookable = (d: any) => !!d && d.state === 'ok' && !d.mine;

  const load = useCallback(async () => {
    try {
      const r = await client.gymDays(id);
      setData(r);
      setError('');
      setDay((cur) => (r.days.some((d: any) => d.date === cur) ? cur : (r.days.find(bookable) ?? r.days[0])?.date ?? ''));
    } catch (e) {
      setError(errText(lang, e));
    }
  }, [id, lang]);

  /* Reloads on return from a top-up or the plans screen. */
  useFocusEffect(
    useCallback(() => {
      load();
      refreshMe();
    }, [load, refreshMe]),
  );

  const back = () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'));
  const gym = data?.gym ?? gymById(id);
  const header = <TopBar lang={lang} onBack={back} title={t(lang, 'bkTitle', { gym: gym ? nm(gym, lang) : '' })} />;

  if (!data || !me) {
    return (
      <Screen header={header}>
        {error ? <ErrorState lang={lang} onRetry={load} message={error} /> : <Loading lang={lang} />}
      </Screen>
    );
  }

  const d = data.days.find((x: any) => x.date === day) ?? { windows: [] };
  const ok = bookable(d);
  const pay: 'bundle' | 'wallet' = pref === 'bundle' && d.bundle ? 'bundle' : 'wallet';
  const quote = ok ? (pay === 'bundle' ? d.bundle : d.price) : null;
  /* Shown only to offer a top-up; the server refuses a booking the wallet cannot pay. */
  const short = quote && pay === 'wallet' && quote.you > me.wallet ? Math.round((quote.you - me.wallet) * 100) / 100 : 0;
  const neverFree = d.cancelUntil == null;
  const finalNow = ok && (neverFree || d.cancelUntil < nowMs());
  const blocked = !quote || short > 0 || (finalNow && !ack);
  const topUp = Math.max(config?.rules?.minTopupEgp ?? 50, Math.ceil(short / 50) * 50);

  const chipLabel = (x: any) =>
    x.mine ? t(lang, 'slotMine')
      : x.state === 'full' ? t(lang, 'slotFull')
      : x.state === 'past' ? t(lang, 'slotPast')
      : x.state === 'gender' ? t(lang, 'slotGender')
      : x.state === 'closed' ? t(lang, 'closedDay')
      : x.price?.kind === 'offer' ? t(lang, 'slotOffer', { pct: x.price.pct })
      : '';
  const why = d.mine ? t(lang, 'err_overlap')
    : d.state === 'full' ? t(lang, 'err_slot_full')
    : d.state === 'past' ? t(lang, 'err_slot_past')
    : d.state === 'gender' ? t(lang, 'err_slot_gender')
    : d.state === 'closed' ? t(lang, 'noEntry')
    : '';

  const confirm = async () => {
    if (busy || !ok) return;
    setBusy(true);
    try {
      const r = await client.book({ gym: id, date: d.date, pay });
      setMe(r.me);
      nav.replace('BookingDone', { id: r.booking.id });
    } catch (e) {
      await Promise.all([load(), refreshMe()]);
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const footer = (
    <View style={patterns.footerRow}>
      <View>
        <T size={13} color={C.muted}>{t(lang, 'youPay')}</T>
        <T w="bold" size={20}>{quote ? money(quote.you, lang) : '—'}</T>
      </View>
      <Btn style={s.footBtn} title={t(lang, 'confirm')} disabled={blocked} loading={busy} onPress={confirm} />
    </View>
  );

  return (
    <Screen header={header} footer={footer} onRefresh={load}>
      <Section first>{t(lang, 'whenT')}</Section>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.daysBar} contentContainerStyle={s.days}>
        {data.days.map((x: any) => {
          const label = chipLabel(x);
          const off = !(bookable(x) || x.state === 'full');
          const on = x.date === day;
          return (
            <Pressable
              key={x.date}
              style={[s.day, off && s.dayOff, on && s.dayOn]}
              disabled={off}
              onPress={() => {
                setDay(x.date);
                setAck(false);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: off }}
            >
              <T w="bold" size={14} color={off ? C.muted : C.ink}>{dateLabel(x.date, lang)}</T>
              <T size={12} color={C.muted}>{`${dayName(x.date, lang)} ${shortDate(x.date, lang)}`}</T>
              {!!label && <T size={12} color={bookable(x) ? C.warm : C.muted}>{label}</T>}
            </Pressable>
          );
        })}
      </ScrollView>
      {data.days.length < 15 && <T size={13} color={C.muted}>{t(lang, 'aheadNote', { n: data.days.length - 1 })}</T>}
      {!!quote && <T size={14} color={C.muted} style={{ marginTop: 4 }}>{t(lang, 'bkLine', { n: money(quote.you, lang) })}</T>}

      <Section>{t(lang, 'sessionT')}</Section>
      <Card style={s.sessionCard}>
        <Icon name="clock" size={20} color={C.brand} />
        <View style={{ flex: 1 }}>
          <T w="bold">{d.windows.length ? t(lang, 'entryWin', { r: winTxt(d.windows, lang) }) : t(lang, 'noEntry')}</T>
          <T size={13} color={C.muted}>{t(lang, 'sessionNote')}</T>
          {!!why && <T size={13} color={C.bad} style={{ marginTop: 6 }}>{why}</T>}
        </View>
      </Card>

      {!!quote && (
        <>
          <Section>{t(lang, 'sumT')}</Section>
          <Card>
            <SumRow label={t(lang, 'sessionPriceLine')} value={money(quote.base, lang)} />
            {!!quote.pct && (
              <SumRow
                good
                label={pay === 'bundle' ? t(lang, 'pkgDiscLine', { pct: quote.pct })
                  : quote.kind === 'offer' ? t(lang, 'offerLine', { pct: quote.pct })
                  : t(lang, 'loyLine', { pct: quote.pct })}
                value={`⁦−${money(quote.base - quote.you - quote.co, lang)}⁩`}
              />
            )}
            {!!quote.co && (
              <SumRow
                good
                label={t(lang, 'coLine', { co: nm(me.company, lang), share: me.company?.share })}
                value={`⁦−${money(quote.co, lang)}⁩`}
              />
            )}
            <SumRow total label={t(lang, 'youPay')} value={money(quote.you, lang)} />
          </Card>

          <Rule
            final={finalNow}
            text={neverFree ? t(lang, 'finalNone') : finalNow ? t(lang, 'bkFinalNow') : t(lang, 'bkFreeUntil', { when: cairoWhen(d.cancelUntil, lang) })}
          >
            {finalNow && (
              <CheckRow checked={ack} onToggle={() => setAck(!ack)}>
                {t(lang, 'bkAck')}
              </CheckRow>
            )}
          </Rule>

          <Section>{t(lang, 'payT')}</Section>
          {d.bundle ? (
            <PayOption
              title={t(lang, 'payBundle')}
              sub={t(lang, 'payBundleSubPct', { pct: d.bundle.pct, n: money(me.bundle?.available ?? 0, lang) })}
              selected={pay === 'bundle'}
              onPress={() => setPref('bundle')}
              icon="crown"
            />
          ) : me.bundle ? (
            <PayOption title={t(lang, 'payBundle')} sub={t(lang, 'err_no_bundle')} disabled icon="crown" />
          ) : (
            <PayOption title={t(lang, 'plTitle')} sub={t(lang, 'bnSub')} radio={false} chevron onPress={() => nav.navigate('Plans')} />
          )}
          <PayOption
            title={t(lang, 'payWallet')}
            sub={t(lang, 'payWalletSub', { b: money(me.wallet, lang) })}
            selected={pay === 'wallet'}
            onPress={() => setPref('wallet')}
            icon="wallet"
          />
          {!!short && (
            <>
              <T size={13} color={C.bad} style={{ marginVertical: 6 }}>{t(lang, 'lowBal', { n: money(short, lang) })}</T>
              <Btn
                kind="secondary"
                title={t(lang, 'topUpTo', { n: money(topUp, lang) })}
                onPress={() => {
                  setPref('wallet');
                  nav.navigate('Topup', { amount: topUp, back: 'book' });
                }}
              />
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  daysBar: { marginHorizontal: -18, flexGrow: 0, marginBottom: 6 },
  days: { paddingHorizontal: 18, gap: 10, paddingVertical: 2 },
  day: { minWidth: 112, borderWidth: 2, borderColor: C.line, backgroundColor: C.surface, borderRadius: R.md, padding: 11 },
  dayOn: { borderColor: C.brand },
  dayOff: { backgroundColor: C.surface2, opacity: 0.7 },
  sessionCard: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  footBtn: { flex: 1, marginBottom: 0 },
});
