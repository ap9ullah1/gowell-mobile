import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { useToast } from '../../design';

const bookable = (d: any) => !!d && d.state === 'ok' && !d.mine;

/** One day, the server's price, and the booking call. The screen only draws the choice. */
export function useBookDay(id: string) {
  const { lang, me, setMe, config, gymById, refreshMe, nowMs } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState('');
  const [day, setDay] = useState('');
  const [pref, setPref] = useState<'bundle' | 'wallet'>('bundle');
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);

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

  useFocusEffect(
    useCallback(() => {
      load();
      refreshMe();
    }, [load, refreshMe]),
  );

  const gym = data?.gym ?? gymById(id);
  const d = data?.days?.find((x: any) => x.date === day) ?? { windows: [] };
  const ok = bookable(d);
  const pay: 'bundle' | 'wallet' = pref === 'bundle' && d.bundle ? 'bundle' : 'wallet';
  const quote = ok ? (pay === 'bundle' ? d.bundle : d.price) : null;
  const short = quote && pay === 'wallet' && me && quote.you > me.wallet ? Math.round((quote.you - me.wallet) * 100) / 100 : 0;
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

  return {
    lang, me, nav, data, error, day, setDay, setAck, ack, busy, load, confirm, bookable,
    gym, d, ok, pay, setPref, quote, short, neverFree, finalNow, blocked, topUp, chipLabel, why,
  };
}
