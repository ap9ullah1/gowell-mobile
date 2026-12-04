import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Linking, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useIsFocused, useRoute, type RouteProp } from '@react-navigation/native';
import QRCode from 'react-native-qrcode-svg';
import { Btn, C, Card, Icon, Loading, R, Screen, Seg, T } from '../../components';
import { Badge, CancelLine, DoneHero, EmptyBlock, KV, Photo, Sheet, SumRow, TopBar, useToast } from '../../ui';
import { client } from '../../api';
import { errText, t, type Lang } from '../../i18n';
import { useApp } from '../../store';
import { useNav, type RootRoutes } from '../../navigation/types';
import {
  bookingStart, cairoClock, cairoWhen, calendarUrl, dateLabel, entryWindows, mapsUrl, money, nm, rng, shownStatus, winTxt,
} from '../../format';
import { BRAND } from '../../../shared/core/src/brand.js';

import { STATUS_TONE, statusKey } from './status';
import { s } from './styles';
import { Missing } from './Missing';
import { Ticket } from './Ticket';
/* ================= Session pass (web SCREENS.ticket) =================
 * A rotating code the gym scans or types. The live clock shows the screen is
 * live (a screenshot freezes it); the screen leaves by itself once reception
 * confirms the visit. */
export function PassScreen() {
  const { id } = useRoute<RouteProp<RootRoutes, 'Pass'>>().params;
  const { lang, me, gymById, config, refreshMe, nowMs } = useApp();
  const nav = useNav();
  const toast = useToast();
  const focused = useIsFocused();
  const { width } = useWindowDimensions();
  const [code, setCode] = useState<{ code: string; until: number } | null>(null);
  const [failed, setFailed] = useState('');
  const [, setTick] = useState(0);
  const expires = useRef(0);
  const leaving = useRef(false);
  const fetching = useRef(false);
  const pulse = useRef(new Animated.Value(1)).current;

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
    fetchCode();
    const clock = setInterval(() => {
      if (Date.now() >= expires.current - 200) fetchCode();
      setTick((n) => n + 1);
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
      clearInterval(clock);
      clearInterval(status);
      loop.stop();
    };
  }, [focused, live, id, fetchCode, leave, pulse]);

  const back = () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs', { screen: 'Bookings' }));
  const header = <TopBar lang={lang} onBack={back} title={t(lang, 'tkTitle')} />;
  if (me && !booking) return <Missing />;
  if (!me || !booking || !gym) {
    return (
      <Screen header={header}>
        <Loading lang={lang} />
      </Screen>
    );
  }

  const left = Math.max(0, Math.round((expires.current - Date.now()) / 1000));
  const qr = Math.min(244, width * 0.68);
  /* A code past its window is not shown: the gym would refuse it. */
  const current = code && code.until > Date.now() - 1500 ? code.code : '';

  return (
    <Screen header={header}>
      {live && (
        <>
          <T color={C.muted} center style={{ marginBottom: 8 }}>{t(lang, 'tkSub')}</T>
          <View style={s.qrBox}>
            <View style={{ width: qr, height: qr, alignItems: 'center', justifyContent: 'center' }}>
              {current ? (
                <QRCode value={`${BRAND.qrPrefix}:${current}`} size={qr} />
              ) : failed ? (
                <T size={14} color={C.bad} center>{failed}</T>
              ) : (
                <Loading lang={lang} />
              )}
            </View>
          </View>
          <T size={12} color={C.muted} center>{t(lang, 'tkCodeLbl')}</T>
          <T w="bold" size={28} center ltr style={{ letterSpacing: 4 }}>
            {current ? `${current.slice(0, 3)} ${current.slice(3)}` : '— — —'}
          </T>
          <View style={s.clock} accessible accessibilityLabel={t(lang, 'tkLiveT')}>
            <Animated.View style={[s.pulse, { opacity: pulse }]} />
            <T w="bold" size={26} ltr>{cairoClock(nowMs())}</T>
          </View>
          {!!current && (
            <View style={s.timer}>
              <Icon name="clock" size={16} color={C.muted} />
              <T size={13} color={C.muted}>{t(lang, 'tkIn', { s: left })}</T>
            </View>
          )}
          <T size={13} color={C.muted} center style={{ marginVertical: 8 }}>{t(lang, 'tkOnline', { s: config?.rules?.qrSeconds ?? 20 })}</T>
        </>
      )}
      <Ticket booking={booking} gym={gym} me={me} lang={lang}>
        <View style={s.perf} />
        {live ? (
          <CancelLine booking={booking} lang={lang} when={(ms) => cairoWhen(ms, lang)} />
        ) : (
          <Badge tone={STATUS_TONE[booking.status as keyof typeof STATUS_TONE]}>{t(lang, statusKey(booking.status))}</Badge>
        )}
        <View style={[s.bkActs, { paddingHorizontal: 0, paddingBottom: 0, paddingTop: 10 }]}>
          {gym.lat != null && (
            <Btn small kind="secondary" icon="nav" style={s.act} title={t(lang, 'directions')} onPress={() => Linking.openURL(mapsUrl(gym))} />
          )}
          {live && (
            <Btn small kind="secondary" icon="cal" style={s.act} title={t(lang, 'tkAddCal')} onPress={() => Linking.openURL(calendarUrl(booking, gym, lang))} />
          )}
        </View>
        {!!gym.phone && (
          <Btn small kind="secondary" icon="phone" style={[s.act, { marginTop: 8, alignSelf: 'stretch' }]} title={t(lang, 'callGym')} onPress={() => Linking.openURL(`tel:${gym.phone}`)} />
        )}
      </Ticket>
      <Btn kind="ghost" icon="help" title={t(lang, 'reportIssue')} onPress={() => nav.navigate('Support', { booking: booking.id, topic: 'booking' })} />
    </Screen>
  );
}
