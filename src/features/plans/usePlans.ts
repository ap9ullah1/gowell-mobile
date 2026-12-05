import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { money, nm } from '../../format';
import { useToast } from '../../design';

/** Plan columns and the purchase. Every number is the server's. */
export function usePlans() {
  const { lang, config, me, setMe, refreshAll, refreshMe } = useApp();
  const toast = useToast();
  const [chosen, setChosen] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshMe();
    }, [refreshMe]),
  );

  const active = me?.bundle;
  const packages: any[] = (config?.membershipPlans ?? []).filter((p: any) => p.kind === 'package' && p.active !== false);
  const best = (packages.find((p) => p.popular) ?? packages[packages.length - 1])?.id;
  const example = config?.pricing?.example;
  const exampleYou = (id: string) => example?.plans?.find((x: any) => x.id === id)?.you;
  const cols: any[] = config
    ? [{ id: 'individual', individual: true, ar: t('ar', 'plIndividual'), en: t('en', 'plIndividual') }, ...packages]
    : [];
  const days = (p: any) => p.validityDays || 30;
  const short = chosen && me ? chosen.price - me.wallet : 0;
  const need = Math.max(config?.rules?.minTopupEgp ?? 50, Math.ceil(short / 50) * 50);

  const rows: [string, (c: any) => string][] = config
    ? [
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
      ]
    : [];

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

  return { lang, config, me, refreshAll, active, best, cols, rows, days, chosen, setChosen, busy, short, need, buy, packages };
}
