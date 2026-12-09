import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { Btn, C, Card, CheckRow, DayChips, ErrorState, Icon, Loading, Screen, T, PayOption, Rule, Section, SumRow, TopBar, patterns } from '../../design';
import { t } from '../../i18n';
import { useBookDay } from '../../features/book/useBookDay';
import type { RootRoutes } from '../../navigation/types';
import { cairoWhen, dateLabel, dayName, money, nm, shortDate, winTxt } from '../../format';

/**
 * Book (web SCREENS.book): day, price, pay. One booking = one entry on one day.
 * Every state, price and rule here comes from the server (GET gyms/:id/days);
 * the screen only draws it and sends the member's choice.
 */
export function BookScreen() {
  const { id } = useRoute<RouteProp<RootRoutes, 'Book'>>().params;
  const {
    lang, me, nav, data, error, day, setDay, setAck, ack, busy, load, confirm, bookable,
    gym, d, ok, pay, setPref, quote, short, neverFree, finalNow, blocked, topUp, chipLabel, why,
  } = useBookDay(id);

  const back = () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'));
  const header = <TopBar lang={lang} onBack={back} title={t(lang, 'bkTitle', { gym: gym ? nm(gym, lang) : '' })} />;

  if (!data || !me) {
    return (
      <Screen header={header}>
        {error ? <ErrorState lang={lang} onRetry={load} message={error} /> : <Loading lang={lang} />}
      </Screen>
    );
  }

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
      <DayChips
        days={data.days.map((x: any) => {
          const label = chipLabel(x);
          const off = !(bookable(x) || x.state === 'full');
          return {
            key: x.date,
            title: dateLabel(x.date, lang),
            sub: `${dayName(x.date, lang)} ${shortDate(x.date, lang)}`,
            note: label || undefined,
            noteColor: bookable(x) ? C.warm : C.muted,
            selected: x.date === day,
            disabled: off,
            onPress: () => {
              setDay(x.date);
              setAck(false);
            },
          };
        })}
      />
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
                  : quote.kind === 'welcome' ? t(lang, 'welcomeLine', { pct: quote.pct })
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
          ) : d.bundleBlock === 'expires' ? (
            <PayOption title={t(lang, 'payBundle')} sub={t(lang, 'err_bundle_expires_before_session')} disabled icon="crown" />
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
  sessionCard: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  footBtn: { flex: 1, marginBottom: 0 },
});
