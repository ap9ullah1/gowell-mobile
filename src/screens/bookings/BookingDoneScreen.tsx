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

import { Missing } from './Missing';
import { Ticket } from './Ticket';
/* ================= Booking confirmed (web SCREENS["booking-done"]) ================= */
export function BookingDoneScreen() {
  const { id } = useRoute<RouteProp<RootRoutes, 'BookingDone'>>().params;
  const { lang, me, gymById } = useApp();
  const nav = useNav();
  const b = (me?.bookings ?? []).find((x: any) => x.id === id);
  const g = b ? gymById(b.gym) : undefined;
  if (me && !b) return <Missing />;
  if (!me || !b || !g) return <Loading lang={lang} />;
  const footer = (
    <>
      <Btn icon="ticket" title={t(lang, 'showCode')} onPress={() => nav.replace('Pass', { id: b.id })} />
      <Btn kind="secondary" icon="cal" title={t(lang, 'tkAddCal')} onPress={() => Linking.openURL(calendarUrl(b, g, lang))} />
      <Btn kind="ghost" title={t(lang, 'toHome')} style={{ marginBottom: 0 }} onPress={() => nav.popTo('Tabs', { screen: 'Home' })} />
    </>
  );
  return (
    <Screen footer={footer}>
      <DoneHero icon="check" tone="ok" title={t(lang, 'okTitle')} sub={t(lang, 'okSub')} />
      <Ticket booking={b} gym={g} me={me} lang={lang}>
        <View style={{ marginTop: 8 }}>
          <CancelLine booking={b} lang={lang} when={(ms) => cairoWhen(ms, lang)} />
        </View>
      </Ticket>
    </Screen>
  );
}
