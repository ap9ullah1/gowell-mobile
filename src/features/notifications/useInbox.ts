import { useCallback, useEffect, useState } from 'react';
import { setBadge } from './push';
import { client, raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { money, nm } from '../../format';
import { useToast } from '../../design';


/** The member's notification centre: pages of notices from the server, filtered by category. What is shown is marked
 *  read (it stays highlighted until the next visit); the badge on Home and the app icon follow. */
export function useInbox() {
  const { lang, me, config, refreshMe, setMe, gymById } = useApp();
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const [cat, setCat] = useState('');
  const [items, setItems] = useState<any[]>([]);
  /* Where the next page starts: the last notice's time and id (same-millisecond notices are never skipped). */
  const [next, setNext] = useState<{ at: number; id: string | null } | null>(null);
  const [unread, setUnread] = useState<{ total: number; byCat: Record<string, number> }>({ total: 0, byCat: {} });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  const fetchPage = (c: string, before: { at: number; id: string | null } | null) => {
    const q = new URLSearchParams({ limit: '30' });
    if (c) q.set('cat', c);
    if (before) {
      q.set('before', String(before.at));
      if (before.id) q.set('beforeId', before.id);
    }
    return raw('GET', `/notifications?${q}`);
  };

  /** Puts a page on screen; what was shown is marked read (the badge clears, the rows stay highlighted). */
  const apply = useCallback((f: any, reset: boolean) => {
    setItems((old) => (reset ? f.items : old.concat(f.items)));
    setNext(f.next != null ? { at: f.next, id: f.nextId ?? null } : null);
    setUnread(f.unread);
    setError(false);
    setLoaded(true);
    const shown = f.items.filter((n: any) => !n.read).map((n: any) => n.id);
    if (shown.length) {
      client.readNotifs({ ids: shown }).then((r: any) => { if (r?.unread) { setUnread(r.unread); void setBadge(r.unread.total); } }).catch(() => {});
      refreshMe().catch(() => {});
    }
  }, [refreshMe]);
  const failed = () => { setError(true); setLoaded(true); };

  const load = useCallback((reset: boolean) => fetchPage(cat, reset ? null : next).then((f) => apply(f, reset), failed), [cat, next, apply]);

  useEffect(() => {
    let live = true;
    fetchPage(cat, null).then((f) => { if (live) apply(f, true); }, () => { if (live) failed(); });
    return () => { live = false; };
  }, [cat]); // eslint-disable-line react-hooks/exhaustive-deps

  const readAll = async () => {
    await client.readNotifs({}).catch(() => {});
    setUnread({ total: 0, byCat: {} });
    setItems((old) => old.map((n) => ({ ...n, read: true })));
    setBadge(0);
    refreshMe().catch(() => {});
  };

  const textFor = (n: any) => {
    const v: Record<string, any> = { ...(n.v ?? {}) };
    if (v.gym) v.gym = nm(v.gymName, lang) || nm(gymById(String(v.gym)), lang) || v.gym;
    if (v.discountPct != null && v.pct == null) v.pct = v.discountPct;
    if (v.co) v.co = nm(v.coName, lang) || v.co;
    if (n.k === 'nInvite') {
      v.role = t(lang, (v.type || 'employee') === 'client' || v.type === 'premium' ? 'rolePremium' : 'roleEmployee');
    }
    if (v.plan) v.plan = nm((config?.membershipPlans ?? []).find((p: any) => p.id === v.plan), lang) || v.plan;
    /* A check-in notice carries the amount used and what is left (since 2026-12-08); older notices have only the gym. */
    const key = n.k === 'nVisited' && v.n != null && v.left != null ? (v.bundle ? 'nVisitedPaid' : 'nVisitedPaidW') : n.k;
    if (v.n != null) v.n = money(Number(v.n), lang);
    if (v.left != null) v.left = money(Number(v.left), lang);
    const text = t(lang, n.k === 'nCampaign' ? `nCampaign_${v.offer}` : key, v);
    /* A failed top-up also says what to do, by the reason the payment failed. */
    return n.k === 'nTopupFailed' ? `${text} ${t(lang, `nFix_${n.v?.reason || 'declined'}`)}` : text;
  };

  const act = async (n: any, kind: 'accept' | 'decline') => {
    setBusy(`${n.id}:${kind}`);
    try {
      const r = await raw('POST', `/notifications/${encodeURIComponent(n.id)}/${kind}`, {});
      if (r.me) {
        setMe(r.me);
        if (kind === 'accept' && r.me.company) toast(t(lang, 'jDone', { co: nm(r.me.company, lang) }));
      } else await refreshMe();
      await load(true);
    } catch (e) {
      toast(errText(lang, e));
    } finally {
      setBusy('');
    }
  };

  /** Stop offers from one gym, or all offers (the same switch as in settings). */
  const stop = async (n: any, all: boolean) => {
    setBusy(`${n.id}:stop`);
    try {
      if (all) await client.consent({ marketing: false }); else await client.stopGymOffers({ gym: String(n.v?.gym) });
      toast(t(lang, 'nCampStopped'));
      await refreshMe();
    } catch (e) {
      toast(errText(lang, e));
    } finally {
      setBusy('');
    }
  };

  return { lang, me, busy, textFor, act, stop, cat, setCat, items, next, unread, loaded, error, load, readAll };
}
