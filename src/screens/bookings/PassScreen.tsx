import React from 'react';
import { Animated, Linking, View, useWindowDimensions } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import QRCode from 'react-native-qrcode-svg';
import { Btn, C, Icon, Loading, Screen, T, Badge, CancelLine, TopBar } from '../../design';
import { t } from '../../i18n';
import type { RootRoutes } from '../../navigation/types';
import { cairoClock, cairoWhen, calendarUrl, mapsUrl } from '../../format';
import { BRAND } from '../../../shared/core/src/brand.js';
import { STATUS_TONE, statusKey } from '../../features/bookings/status';
import { useEntryPass } from '../../features/bookings/useEntryPass';
import { s } from './styles';
import { Missing } from './Missing';
import { Ticket } from './Ticket';
/* ================= Session pass (web SCREENS.ticket) =================
 * A rotating code the gym scans or types. The live clock shows the screen is
 * live (a screenshot freezes it); the screen leaves by itself once reception
 * confirms the visit. */
export function PassScreen() {
  const { id } = useRoute<RouteProp<RootRoutes, 'Pass'>>().params;
  const { width } = useWindowDimensions();
  const { lang, me, config, nowMs, nav, booking, gym, live, failed, current, left, pulse } = useEntryPass(id);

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

  const qr = Math.min(244, width * 0.68);
  /* A code past its window is not shown: the gym would refuse it. */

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
