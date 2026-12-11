import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Btn, C, Icon, T } from '../../design';
import { t } from '../../i18n';
import { nm } from '../../format';
import { isPackage, type PlanRow, type Quote, type QuoteData } from '../../features/plans/usePlans';

const num = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });
/** EGP with Western digits; decimals only when the price has them (the website's rule). */
const egp = (v: number, lang: 'ar' | 'en') => (lang === 'ar' ? `${num(Math.round(v * 100) / 100)} ج.م` : `EGP ${num(Math.round(v * 100) / 100)}`);

/** One plan as a card, the same as the website's home page: kind, name, price, what it includes, what it costs this member for their gym and sessions, and the action.
 *  Individual is white, a package is soft lime, the lowest-price package is dark green (the website's three looks). All numbers come from the server. */
export function PlanCard({ plan, quote, lang, isTop, isBest, held, current, onBuy }: {
  plan: PlanRow; quote: QuoteData | null; lang: 'ar' | 'en'; isTop: boolean; isBest: boolean; held: boolean; current: boolean; onBuy: () => void;
}) {
  const pkg = isPackage(plan);
  const q: Quote | undefined = quote?.plans[plan.id];
  const dark = isTop, name = nm(plan, lang);
  const ink = dark ? C.bg : C.ink, soft = dark ? C.bg : C.muted;
  const facts = pkg
    ? [
        plan.credit > plan.price ? t(lang, 'pcPayGet', { a: egp(plan.price, lang), b: egp(plan.credit, lang) }) : t(lang, 'pcCreditOnly', { a: egp(plan.credit, lang) }),
        ...(plan.discountPct > 0 ? [t(lang, 'pcOff', { p: plan.discountPct })] : []),
        ...(plan.validityDays ? [t(lang, 'pcValid', { d: plan.validityDays })] : []),
      ]
    : [t(lang, 'pcF0'), t(lang, 'pcF1'), t(lang, 'pcF2')];

  return (
    <View style={[s.card, pkg && !dark && s.pkg, dark && s.dark, isBest && (dark ? s.bestDark : s.best)]}>
      {(isTop || (isBest && !!quote)) && (
        <View style={s.flags}>
          {isTop && <Badge tone="brand">{t(lang, 'pcTop')}</Badge>}
          {isBest && !!quote && <Badge tone="warm">{t(lang, 'pcBest')}</Badge>}
        </View>
      )}
      <T w="bold" size={12} color={dark ? C.lime : C.muted} style={s.kind}>{t(lang, pkg ? 'pcKindPkg' : 'pcKindFree').toUpperCase()}</T>
      <T w="bold" size={28} color={dark ? C.lime : C.brand}>{name}</T>
      <T size={14} color={soft} style={dark ? s.softOnDark : undefined}>{t(lang, pkg ? 'pcTagPkg' : 'pcTagFree')}</T>
      <T w="bold" size={34} color={dark ? C.lime : C.ink} style={s.price}>{pkg ? egp(plan.price, lang) : t(lang, 'pcFree')}</T>
      <T size={13} color={soft} style={dark ? s.softOnDark : undefined}>
        {pkg ? `${t(lang, 'pcOneOff')}${plan.validityDays ? ` · ${plan.validityDays} ${lang === 'ar' ? 'يوم' : 'days'}` : ''}` : t(lang, 'pcNoFee')}
      </T>
      <View style={[s.tear, { borderColor: dark ? C.forest2 : C.line }]} />
      {facts.map((f) => (
        <View key={f} style={s.fact}>
          <View style={[s.tick, { backgroundColor: dark ? C.lime : pkg ? C.lime : C.limeSoft }]}>
            <Icon name="check" size={13} color={C.forest} strokeWidth={3} />
          </View>
          <T size={14} color={ink} style={{ flex: 1 }}>{f}</T>
        </View>
      ))}
      {!!q && (() => {
        const [pre, post] = t(lang, 'pcPerSession', { a: '\u0001' }).split('\u0001');
        return (
          <T size={14} color={soft} style={[s.each, dark ? s.softOnDark : {}]}>{pre}<T w="bold" size={14} color={ink}>{egp(q.per, lang)}</T>{post}</T>
        );
      })()}
      {!!q && !!quote && (
        <View style={[s.month, !pkg && s.monthFree, dark && s.monthDark]}>
          <T size={12} w="semibold" color={soft} style={dark ? s.softOnDark : undefined}>{t(lang, 'pcMonthHead', { n: quote.n, gym: nm(quote.gym, lang) })}</T>
          <View style={s.totalRow}>
            <T w="bold" size={26} color={dark ? C.lime : C.ink}>{egp(q.total, lang)}</T>
            {q.saving > 0 && <T size={14} color={soft} style={s.strike}>{egp(quote.full, lang)}</T>}
          </View>
          {!q.pkg ? (
            <T size={13} color={soft} style={dark ? s.softOnDark : undefined}>{t(lang, 'pcPayOnly')}</T>
          ) : (
            <>
              {q.saving > 0 && <T w="bold" size={13} color={dark ? C.lime : C.ok}>{t(lang, 'pcSave', { a: egp(q.saving, lang) })}</T>}
              <T size={13} color={soft} style={dark ? s.softOnDark : undefined}>
                {q.rest > 0 ? t(lang, 'pcCovers', { c: q.covered, n: quote.n, p: egp(quote.gym.price, lang) }) : t(lang, 'pcCoversAll', { c: q.covered })}
              </T>
              <T size={13} color={soft} style={dark ? s.softOnDark : undefined}>{t(lang, 'pcPutIn', { a: egp(plan.price, lang) })}</T>
            </>
          )}
        </View>
      )}
      {pkg ? (
        <Btn kind={isBest || isTop ? 'primary' : 'secondary'} title={t(lang, 'pcCta', { name })} onPress={onBuy} style={s.cta} />
      ) : (
        <View style={s.curRow}>
          <Badge tone={current ? 'ok' : 'plain'} icon={current ? 'check' : undefined}>{t(lang, held ? 'pcHeld' : 'pcCurrent')}</Badge>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 22, padding: 20, marginTop: 14 },
  pkg: { backgroundColor: C.limeSoft },
  dark: { backgroundColor: C.forest, borderColor: C.forest },
  best: { borderColor: C.accent, borderWidth: 2 },
  bestDark: { borderColor: C.orange, borderWidth: 2 },
  flags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  kind: { letterSpacing: 1, marginBottom: 2 },
  price: { marginTop: 10 },
  softOnDark: { opacity: 0.8 },
  tear: { borderTopWidth: 1, borderStyle: 'dashed', marginVertical: 16 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  tick: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  each: { marginTop: 4 },
  month: { backgroundColor: C.surface, borderRadius: 16, padding: 14, marginTop: 12, gap: 4 },
  monthFree: { backgroundColor: C.surface2 },
  monthDark: { backgroundColor: C.forest2 },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  strike: { textDecorationLine: 'line-through' },
  cta: { marginTop: 14, marginBottom: 0 },
  curRow: { marginTop: 14, flexDirection: 'row' },
});
