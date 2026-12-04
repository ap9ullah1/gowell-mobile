import React, { useEffect, useState } from 'react';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { StyleSheet, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Btn, C, Card, Field, Icon, Screen, T } from '../../components';
import { BrushChip, TopBar, useToast } from '../../ui';
import { raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav, type RootRoutes } from '../../navigation/types';
import { companyLeft, nm } from '../../format';

/* ================= Join a company (web SCREENS["join-company"]) ================= */
export function CompanyScreen() {
  const given = useRoute<RouteProp<RootRoutes, 'Company'>>().params?.code;
  const { lang, me, setMe } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [code, setCode] = useState((given ?? '').toUpperCase());
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (given) setCode(given.toUpperCase());
    SecureStore.deleteItemAsync('pending-invite').catch(() => {});
  }, [given]);

  if (!me) return null;
  const back = () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'));

  const join = async () => {
    if (!code.trim()) return setErr(t(lang, 'required'));
    setBusy(true);
    setErr('');
    try {
      const r = await raw('POST', '/company/join', { code: code.trim() });
      setMe(r.me);
      toast(t(lang, 'jDone', { co: nm(r.me?.company, lang) }));
      nav.popTo('Tabs', { screen: 'Home' });
    } catch (e) {
      setErr((e as { code?: string }).code === 'wrong_code' ? t(lang, 'jWrong') : errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      header={<TopBar lang={lang} onBack={back} />}
      footer={
        me.company ? undefined : (
          <>
            <Btn title={t(lang, 'jBtn')} loading={busy} onPress={join} />
            <Btn kind="ghost" title={t(lang, 'jSkip')} style={{ marginBottom: 0 }} onPress={back} />
          </>
        )
      }
    >
      <View style={{ alignItems: 'flex-start', marginBottom: 8 }}>
        <BrushChip icon="bld" />
      </View>
      {me.company ? (
        <>
          <T w="bold" size={26}>{t(lang, 'jDone', { co: nm(me.company, lang) })}</T>
          <Card style={{ marginTop: 12 }}>
            <T size={14}>{t(lang, 'coStrip', { co: nm(me.company, lang), share: me.company.share, left: companyLeft(me), cap: me.company.cap })}</T>
            <T size={13} color={C.muted}>{t(lang, 'jPrivacy')}</T>
          </Card>
        </>
      ) : (
        <>
          <T w="bold" size={26}>{t(lang, 'jTitle')}</T>
          <T color={C.muted} style={{ marginBottom: 18 }}>{t(lang, 'jSub')}</T>
          <Field
            label={t(lang, 'jCode')}
            value={code}
            onChangeText={(v) => setCode(v.toUpperCase())}
            capitalize="characters"
            ltr
            error={err}
          />
          <Card>
            <T size={14}>{t(lang, 'jWhat2')}</T>
            <View style={s.inline}>
              <Icon name="shield" size={15} color={C.muted} />
              <T size={13} color={C.muted} style={{ flex: 1 }}>{t(lang, 'jPrivacy')}</T>
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
