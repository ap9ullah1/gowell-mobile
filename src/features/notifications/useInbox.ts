import { useEffect, useState } from 'react';
import { client, raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { money, nm } from '../../format';
import { useToast } from '../../design';

const ICONS: Record<string, string> = {
  nBooked: 'ticket', nVisited: 'check', nLoyalty: 'gift', nInvite: 'bld', nJoined: 'bld', nLeft: 'bld', nRemoved: 'bld',
  nTopup: 'wallet', nTopupFailed: 'x', nBundleExpiring: 'clock', nBundleExpired: 'crown', nBundleEnded: 'crown', nCancelled: 'x', nPlan: 'crown', nBundle: 'crown', nPw: 'lock', nGymCancel: 'x', nAdjust: 'wallet', nTicket: 'help',
};

/** The server's one inbox. Opening it marks everything read. */
export function useInbox() {
  const { lang, me, config, refreshMe, setMe, gymById } = useApp();
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const [fresh] = useState(() => new Set((me?.notifs ?? []).filter((n: any) => !n.read).map((n: any) => n.id)));

  useEffect(() => {
    client.readNotifs().then(() => refreshMe()).catch(() => {});
  }, [refreshMe]);

  const textFor = (n: any) => {
    const v: Record<string, any> = { ...(n.v ?? {}) };
    if (v.gym) v.gym = nm(gymById(String(v.gym)), lang);
    if (v.co) v.co = nm(v.coName, lang) || v.co;
    if (n.k === 'nInvite') {
      v.role = t(lang, (v.type || 'employee') === 'client' || v.type === 'premium' ? 'rolePremium' : 'roleEmployee');
    }
    if (v.plan) v.plan = nm((config?.membershipPlans ?? []).find((p: any) => p.id === v.plan), lang) || v.plan;
    if (v.n) v.n = money(Number(v.n), lang);
    const text = t(lang, n.k, v);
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
    } catch (e) {
      toast(errText(lang, e));
    } finally {
      setBusy('');
    }
  };

  return { lang, me, refreshMe, busy, fresh, textFor, act, iconFor: (k: string) => ICONS[k] ?? 'bell' };
}
