import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { bookingStart, cairoWhen, money, shownStatus } from '../../format';
import { useToast } from '../../design';

/** Upcoming and past lists, and the cancel call. Refund amounts come back from the server. */
export function useBookings(initialTab?: 'upcoming' | 'past') {
  const { lang, me, setMe, gymById, refreshMe, nowMs } = useApp();
  const toast = useToast();
  const [tab, setTab] = useState<'upcoming' | 'past'>(initialTab ?? 'upcoming');
  const [cancelling, setCancelling] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  const [asked, setAsked] = useState(initialTab);
  if (initialTab !== asked) {
    setAsked(initialTab);
    if (initialTab) setTab(initialTab);
  }
  useFocusEffect(
    useCallback(() => {
      refreshMe();
    }, [refreshMe]),
  );

  const all: any[] = me?.bookings ?? [];
  const upcoming = all.filter((b) => shownStatus(b, nowMs()) === 'upcoming').sort((a, b) => bookingStart(a) - bookingStart(b));
  const past = all.filter((b) => shownStatus(b, nowMs()) !== 'upcoming');
  const list = tab === 'upcoming' ? upcoming : past;
  const when = (ms: number) => cairoWhen(ms, lang);

  const doCancel = async () => {
    if (!cancelling || busy) return;
    setBusy(true);
    try {
      const r = await client.cancelBooking(cancelling.id);
      setMe(r.me);
      setCancelling(null);
      toast(r.refunded > 0 ? t(lang, 'refunded', { n: money(r.refunded, lang) }) : t(lang, 'cancelled'));
    } catch (e) {
      setCancelling(null);
      await refreshMe();
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return { lang, me, gymById, refreshMe, nowMs, tab, setTab, cancelling, setCancelling, busy, upcoming, list, when, doCancel };
}
