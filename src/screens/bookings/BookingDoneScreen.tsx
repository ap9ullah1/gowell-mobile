import React from 'react';
import { Linking, View } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { Btn, Loading, Screen, CancelLine, DoneHero } from '../../design';
import { t } from '../../i18n';
import { useApp } from '../../store';
import { useNav, type RootRoutes } from '../../navigation/types';
import { cairoWhen, calendarUrl } from '../../format';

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
