import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Linking, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useIsFocused, useRoute, type RouteProp } from '@react-navigation/native';
import QRCode from 'react-native-qrcode-svg';
import { Btn, C, Card, Icon, Loading, R, Screen, Seg, T } from '../../components';
import { Badge, CancelLine, DoneHero, EmptyBlock, KV, Photo, Sheet, SumRow, TopBar, useToast } from '../../ui';
import { client } from '../../api';
import { errText, t, type Lang } from '../../i18n';
import { useApp } from '../../store';
import { useNav, type TabRoutes } from '../../navigation/types';
import {
  bookingStart, cairoClock, cairoWhen, calendarUrl, dateLabel, entryWindows, mapsUrl, money, nm, rng, shownStatus, winTxt,
} from '../../format';
import { BRAND } from '../../../shared/core/src/brand.js';

import { STATUS_TONE, statusKey } from './status';
import { s } from './styles';
/* ================= My bookings (web SCREENS.bookings) ================= */
export function BookingsScreen() {
  const route = useRoute<RouteProp<TabRoutes, 'Bookings'>>();
  const initialTab = route.params?.tab;
  const { lang, me, setMe, gymById, refreshMe, nowMs } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [tab, setTab] = useState<'upcoming' | 'past'>(initialTab ?? 'upcoming');
  const [cancelling, setCancelling] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  useFocusEffect(
    useCallback(() => {
      refreshMe();
    }, [refreshMe]),
  );

  if (!me) return null;
  const all: any[] = me.bookings ?? [];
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

  return (
    <Screen tab header={<TopBar lang={lang} title={t(lang, 'tBookings')} />} onRefresh={refreshMe}>
      <View style={{ marginBottom: 14 }}>
        <Seg
          options={[
            { id: 'upcoming', label: `${t(lang, 'upcoming')} (${upcoming.length})` },
            { id: 'past', label: t(lang, 'past') },
          ]}
          value={tab}
          onPick={(v) => setTab(v as 'upcoming' | 'past')}
        />
      </View>
      {list.map((b) => {
        const g = gymById(b.gym);
        const status = shownStatus(b, nowMs());
        const live = status === 'upcoming';
        const name = g ? nm(g, lang) : '';
        return (
          <Card key={b.id} style={s.bkCard}>
            <Pressable
              style={s.bkTop}
              accessibilityRole="button"
              onPress={() => (live ? nav.navigate('Pass', { id: b.id }) : g && nav.navigate('Gym', { id: g.id }))}
            >
              <Photo src={g?.photos?.[0]} label={name} style={s.thumb} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <View style={s.between}>
                  <T w="bold" lines={1} style={{ flex: 1 }}>{name}</T>
                  <Badge tone={STATUS_TONE[status as keyof typeof STATUS_TONE]}>{t(lang, statusKey(status))}</Badge>
                </View>
                <T size={13} color={C.muted}>{`${dateLabel(b.date, lang)} · ${t(lang, 'sessionT')}`}</T>
                <T size={13}>{money(b.you, lang)}</T>
                {live && <CancelLine booking={b} lang={lang} when={when} />}
              </View>
            </Pressable>
            {live && (
              <View style={s.bkActs}>
                <Btn small style={s.act} title={t(lang, 'showCode')} onPress={() => nav.navigate('Pass', { id: b.id })} />
                {b.canCancel && <Btn small kind="danger" style={s.act} title={t(lang, 'cancelBk')} onPress={() => setCancelling(b)} />}
              </View>
            )}
          </Card>
        );
      })}
      {!list.length && (
        <EmptyBlock
          icon="cal"
          title={t(lang, tab === 'upcoming' ? 'noUpcoming' : 'noPast')}
          sub={t(lang, tab === 'upcoming' ? 'noUpcomingSub' : 'noPastSub')}
        >
          <Btn small title={t(lang, 'findAGym')} onPress={() => nav.navigate('Tabs', { screen: 'Home' })} />
        </EmptyBlock>
      )}

      {/* What the member paid, what comes back and where (the server refunds exactly this). */}
      <Sheet visible={!!cancelling} title={t(lang, 'cancelQ')} onClose={() => !busy && setCancelling(null)}>
        {!!cancelling && (
          <>
            <Card>
              <SumRow label={t(lang, 'cxPaid')} value={money(cancelling.you, lang)} />
              <SumRow total label={t(lang, 'cxRefund')} value={money(cancelling.you, lang)} />
            </Card>
            <T color={C.muted} style={{ marginBottom: 6 }}>{t(lang, cancelling.bundle ? 'cancelPkg' : 'cxToWallet')}</T>
            {!!cancelling.co && <T size={13} color={C.muted} style={{ marginBottom: 6 }}>{t(lang, 'cxCoBack', { n: money(cancelling.co, lang) })}</T>}
            <Btn kind="danger" title={t(lang, 'cancelYes')} loading={busy} onPress={doCancel} />
            <Btn kind="ghost" title={t(lang, 'keep')} onPress={() => setCancelling(null)} />
          </>
        )}
      </Sheet>
    </Screen>
  );
}
