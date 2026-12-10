import React, { useEffect, useState } from 'react';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { StyleSheet, View } from 'react-native';
import { Btn, C, Card, Field, Icon, Screen, T, BrushChip, TopBar } from '../../design';
import { t } from '../../i18n';
import type { RootRoutes } from '../../navigation/types';
import { companyLeft, nm } from '../../format';
import { client } from '../../api';
import { useJoinCompany } from '../../features/company/useJoinCompany';

/* ================= Join a company (web SCREENS["join-company"]) ================= */
export function CompanyScreen() {
  const given = useRoute<RouteProp<RootRoutes, 'Company'>>().params?.code;
  const { lang, me, nav, code, setCode, err, busy, join } = useJoinCompany(given);

  /* The company's page (follow, posts) and the links it shares with its employees. */
  const [handle, setHandle] = useState<string | null>(null);
  const coId = me?.company?.id;
  useEffect(() => { if (coId) client.pageFor('company', coId).then((h) => setHandle(h.handle)).catch(() => {}); }, [coId]);
  if (!me) return null;
  const back = () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'));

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
          {!!handle && <Btn kind="secondary" icon="bld" title={t(lang, 'pgCoPage')} style={{ marginTop: 12 }} onPress={() => nav.navigate('Page', { handle })} />}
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
