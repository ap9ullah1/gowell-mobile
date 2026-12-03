import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Btn, Card, Empty, Loading, Screen, Sub, Title } from '../components';
import { client } from '../api';
import { errText, t } from '../i18n';
import { useApp } from '../store';
import { fmtEgp } from '../../shared/core/src/money.js';
import { BRAND } from '../../shared/core/src/brand.js';
import { gymName, type Go } from './Gyms';

export function Bookings({ go }: { go: Go }) {
  const { lang, me, setMe, refreshMe, gymById } = useApp();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  if (!me) return <Loading lang={lang} />;
  const upcoming = (me.bookings ?? []).filter((b: any) => b.status === 'upcoming');
  const past = (me.bookings ?? []).filter((b: any) => b.status !== 'upcoming');

  const cancel = (b: any) => {
    Alert.alert(t(lang, 'cancelQ'), b.bundle ? t(lang, 'cancelPkg') : t(lang, 'cxToWallet'), [
      { text: t(lang, 'cancel'), style: 'cancel' },
      {
        text: t(lang, 'cancelYes'),
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            const r = await client.cancelBooking(b.id);
            setMe(r.me);
          } catch (e) {
            Alert.alert('', errText(lang, e));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const render = (b: any) => {
    const g = gymById(b.gym);
    return (
      <Card key={b.id} onPress={() => b.status === 'upcoming' && go({ name: 'pass', id: b.id })}>
        <Text style={{ fontSize: 16, fontWeight: '700' }}>{g ? gymName(g, lang) : b.gym}</Text>
        <Sub>
          {b.date} · {b.opens}:00–{b.closes}:00
        </Sub>
        <Sub>
          {t(lang, `st${b.status[0].toUpperCase()}${b.status.slice(1)}`)} · {fmtEgp(b.you, lang)}
          {b.co > 0 ? ` + ${fmtEgp(b.co, lang)}` : ''}
        </Sub>
        {b.status === 'upcoming' && b.canCancel && (
          <Btn title={t(lang, 'cancelBk')} kind="danger" onPress={() => cancel(b)} loading={busy} />
        )}
      </Card>
    );
  };

  return (
    <Screen>
      <Title>{t(lang, 'tBookings')}</Title>
      {!upcoming.length && !past.length && <Empty title={t(lang, 'noUpcoming')} sub={t(lang, 'noUpcomingSub')} />}
      {upcoming.map(render)}
      {!!past.length && <Sub>{t(lang, 'past')}</Sub>}
      {past.map(render)}
    </Screen>
  );
}

export function Pass({ id, go }: { id: string; go: Go }) {
  const { lang, me, setMe, gymById } = useApp();
  const [code, setCode] = useState<any | null>(null);
  const booking = (me?.bookings ?? []).find((b: any) => b.id === id);
  const g = booking ? gymById(booking.gym) : undefined;

  const loadCode = useCallback(async () => {
    try {
      const c = await client.bookingCode(id);
      setCode(c);
    } catch {
      /* the server only issues a code when entry is allowed */
    }
  }, [id]);

  useEffect(() => {
    loadCode();
    const iv = setInterval(async () => {
      loadCode();
      try {
        const r = await client.booking(id);
        if (r.status === 'visited') {
          const m = await client.me();
          setMe(m.me);
          clearInterval(iv);
        }
      } catch {
        /* keep polling quietly */
      }
    }, 5000);
    return () => clearInterval(iv);
  }, [id, loadCode, setMe]);

  if (!booking) return <Loading lang={lang} />;
  const visited = booking.status === 'visited';

  return (
    <Screen>
      <Btn title={t(lang, 'back')} kind="ghost" onPress={() => go({ name: 'bookings' })} />
      <Title>{g ? gymName(g, lang) : booking.gym}</Title>
      <Sub>
        {booking.date} · {booking.opens}:00–{booking.closes}:00
      </Sub>
      {visited ? (
        <Card>
          <Text style={{ fontSize: 18, fontWeight: '700' }}>{t(lang, 'stVisited')}</Text>
        </Card>
      ) : code ? (
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 16 }}>
          <QRCode value={`${BRAND.qrPrefix}:${code.code}`} size={220} />
          <Text style={{ fontSize: 28, fontWeight: '700', letterSpacing: 4 }}>{code.code}</Text>
          <Sub>{t(lang, 'tkCodeLbl')}</Sub>
          <Sub>
            {code.left}s / {code.per}s
          </Sub>
        </View>
      ) : (
        <Loading lang={lang} />
      )}
      {!!booking.cancelUntil && booking.status === 'upcoming' && (
        <Sub>
          {t(lang, 'bkCancelBy', {
            when: new Date(booking.cancelUntil).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB'),
          })}
        </Sub>
      )}
      {!!g?.phone && (
        <Btn title={t(lang, 'callGym')} kind="secondary" onPress={() => Linking.openURL(`tel:${g.phone}`)} />
      )}
    </Screen>
  );
}
