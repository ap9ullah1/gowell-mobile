import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { useToast } from '../../design';

/**
 * The rotating entry code. The screen draws the QR; this keeps the code,
 * the countdown and the moment reception confirms the visit.
 */
export function useEntryPass(id: string) {
  const { lang, me, gymById, config, refreshMe, nowMs } = useApp();
  const nav = useNav();
  const toast = useToast();
  const focused = useIsFocused();
  const [code, setCode] = useState<{ code: string; until: number } | null>(null);
  const [failed, setFailed] = useState('');
  const [left, setLeft] = useState(0);
  const expires = useRef(0);
  const leaving = useRef(false);
  const fetching = useRef(false);
  const [pulse] = useState(() => new Animated.Value(1));

  const booking = (me?.bookings ?? []).find((x: any) => x.id === id);
  const gym = booking ? gymById(booking.gym) : undefined;
  const live = !!booking && booking.status === 'upcoming';

  const leave = useCallback(async () => {
    if (leaving.current) return;
    leaving.current = true;
    const fresh = await refreshMe();
    const now = (fresh?.bookings ?? []).find((x: any) => x.id === id);
    toast(t(lang, now?.status === 'visited' ? 'tkVisited' : 'cancelled'));
    nav.popTo('Tabs', { screen: 'Bookings', params: { tab: 'past' } });
  }, [id, lang, nav, refreshMe, toast]);

  const fetchCode = useCallback(async () => {
    if (fetching.current) return;
    fetching.current = true;
    try {
      const c = await client.bookingCode(id);
      expires.current = Date.now() + c.left * 1000;
      setCode({ code: c.code, until: expires.current });
      setLeft(Math.max(0, Math.round(c.left)));
      setFailed('');
    } catch (e) {
      if ((e as { code?: string }).code === 'not_active') await leave();
      else setFailed(errText(lang, e));
    } finally {
      fetching.current = false;
    }
  }, [id, lang, leave]);

  useEffect(() => {
    if (!focused || !live) return;
    expires.current = 0;
    const first = setTimeout(fetchCode, 0);
    const clock = setInterval(() => {
      if (Date.now() >= expires.current - 200) fetchCode();
      setLeft(Math.max(0, Math.round((expires.current - Date.now()) / 1000)));
      /* A code the server could not refresh is not shown after it expired. */
      setCode((x) => (x && x.until <= Date.now() - 1500 ? null : x));
    }, 1000);
    const status = setInterval(async () => {
      try {
        const r = await client.booking(id);
        if (r.status !== 'upcoming') leave();
      } catch {
        /* keep polling quietly */
      }
    }, 3000);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.25, duration: 600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      clearTimeout(first);
      clearInterval(clock);
      clearInterval(status);
      loop.stop();
    };
  }, [focused, live, id, fetchCode, leave, pulse]);

  const current = code?.code ?? '';

  return { lang, me, config, nowMs, nav, booking, gym, live, failed, current, left, pulse };
}
