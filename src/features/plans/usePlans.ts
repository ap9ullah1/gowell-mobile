import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { client, raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { nm } from '../../format';
import { useToast } from '../../design';

export type PlanRow = { id: string; ar: string; en: string; kind: string; price: number; credit: number; discountPct: number; validityDays: number; popular?: boolean };
export type Quote = { pkg: boolean; per: number; total: number; covered: number; rest: number; used: number; saving: number };
export type QuoteData = { gym: { slug: string; ar: string; en: string; price: number }; n: number; full: number; plans: Record<string, Quote> };

export const SESSION_CHOICES = [4, 8, 12, 20];
export const isPackage = (p: PlanRow) => p.kind !== 'free' && p.price > 0;

/** The plans screen's data: the plans, the member's gym and monthly sessions, and what each plan costs for that choice.
 *  Every number is the server's (`GET public/plans`, `GET public/plans/quote`); the phone does no price arithmetic. */
export function usePlans() {
  const { lang, config, me, gyms, setMe, refreshAll, refreshMe } = useApp();
  const toast = useToast();
  const [chosen, setChosen] = useState<PlanRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [plans, setPlans] = useState<PlanRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [gymSlug, setGymSlug] = useState<string | null>(null);
  const [n, setN] = useState(8);
  const [quote, setQuote] = useState<QuoteData | null>(null);
  const wanted = useRef('');

  const pickable = useMemo(
    () => gyms.filter((g: any) => g.slug && g.price > 0).slice().sort((a: any, b: any) => a.price - b.price || String(a.en).localeCompare(String(b.en))),
    [gyms],
  );
  const gym = gymSlug ?? pickable[0]?.slug ?? null;

  const loadPlans = useCallback(async () => {
    try {
      const r = await raw('GET', '/public/plans');
      setPlans(r.plans ?? []); setFailed(false);
    } catch { setFailed(true); }
  }, []);
  const loadQuote = useCallback(async (g: string | null, count: number) => {
    if (!g) return;
    wanted.current = `${g}:${count}`;
    try {
      const q = (await raw('GET', `/public/plans/quote?gym=${encodeURIComponent(g)}&n=${count}`)) as QuoteData;
      if (wanted.current === `${g}:${count}`) setQuote(q);
    } catch { /* keep the numbers already shown */ }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshMe();
      loadPlans();
    }, [refreshMe, loadPlans]),
  );
  useFocusEffect(
    useCallback(() => {
      loadQuote(gym, n);
    }, [gym, n, loadQuote]),
  );

  const pickGym = (slug: string) => { setGymSlug(slug); setQuote(null); };
  const pickN = (count: number) => { setN(count); setQuote(null); };

  const active = me?.bundle;
  /** The package with the strictly highest discount gets the "lowest price per session" flag. */
  const top = useMemo(() => {
    const pk = (plans ?? []).filter(isPackage).sort((a, b) => b.discountPct - a.discountPct);
    return pk.length && pk[0]!.discountPct > 0 && (pk.length === 1 || pk[0]!.discountPct > pk[1]!.discountPct) ? pk[0]!.id : null;
  }, [plans]);
  /** The plan with the lowest total for this gym and session count (the server's totals). */
  const best = useMemo(() => {
    if (!quote || !plans || plans.length < 2) return null;
    const rows = plans.flatMap((p) => (quote.plans[p.id] ? [{ p, q: quote.plans[p.id]! }] : []));
    return rows.sort((a, b) => a.q.total - b.q.total || a.p.price - b.p.price)[0]?.p.id ?? null;
  }, [quote, plans]);

  const days = (p: PlanRow) => p.validityDays || 30;
  const short = chosen && me ? chosen.price - me.wallet : 0;
  const need = Math.max(config?.rules?.minTopupEgp ?? 50, Math.ceil(short / 50) * 50);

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

  return { lang, config, me, refreshAll: async () => { await refreshAll(); await loadPlans(); await loadQuote(gym, n); }, active, plans, failed, top, best, quote, gym, n, pickable, pickGym, pickN, days, chosen, setChosen, busy, short, need, buy };
}
