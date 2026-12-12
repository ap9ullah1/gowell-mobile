import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { TextInput } from '../../design/text';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { AmountChips, Btn, C, Card, Field, Icon, PayMarks, Screen, T, PayOption, Section, Sheet, TopBar } from '../../design';
import { useApp } from '../../store';
import { t } from '../../i18n';
import type { RootRoutes } from '../../navigation/types';
import { money } from '../../format';
import { offered, PRESETS, groupRef, type METHODS } from '../../features/wallet/pay';
import { useTopup } from '../../features/wallet/useTopup';
import { s } from './styles';

/** Top up (web topup). The screen draws the amount and the method; the feature charges. */
export function TopupScreen() {
  const params = useRoute<RouteProp<RootRoutes, 'Topup'>>().params;
  const {
    lang, me, amount, other, setOther, method, setMethod, vf, setVf, busy, fawry, min, max,
    pay, goBack, pickAmount, typeAmount, closeFawry, fawryPaid, fawryLater,
  } = useTopup(params?.amount, params?.back, params?.method);

  const { config } = useApp();
  const shown = offered(config);
  // The chosen method must be one the server offers (the first one, when it is not).
  const offeredIds = shown.map((m) => m.id).join();
  const fallback = shown.some((m) => m.id === method) ? null : shown[0]?.id;
  React.useEffect(() => {
    if (fallback) setMethod(fallback);
  }, [offeredIds, fallback, setMethod]);

  if (!me) return null;

  const methodRow = (m: (typeof METHODS)[number]) => (
    <PayOption
      key={m.id}
      title={t(lang, m.name)}
      sub={t(lang, m.sub)}
      selected={method === m.id}
      onPress={() => setMethod(m.id)}
      logo={<PayMarks method={m.id} />}
    />
  );

  return (
    <Screen
      header={<TopBar lang={lang} onBack={goBack} title={t(lang, 'tuTitle')} />}
      footer={<Btn title={t(lang, 'tuPay', { n: money(amount, lang) })} loading={busy} onPress={pay} style={{ marginBottom: 0 }} />}
    >
      <Card style={{ alignItems: 'center' }}>
        <T size={13} color={C.muted}>{t(lang, 'wBal')}</T>
        <T w="bold" size={22}>{money(me.wallet, lang)}</T>
      </Card>
      <Section>{t(lang, 'tuAmount')}</Section>
      <AmountChips
        amounts={PRESETS.map((a) => ({ value: a, label: money(a, lang) }))}
        selected={amount}
        other={other}
        otherLabel={t(lang, 'tuOther')}
        onPick={pickAmount}
        onOther={() => setOther(true)}
      />
      {other && (
        <TextInput
          style={s.amountInput}
          value={amount ? String(amount) : ''}
          onChangeText={typeAmount}
          keyboardType="number-pad"
          maxLength={6}
          accessibilityLabel={t(lang, 'tuAmount')}
        />
      )}
      <T size={13} color={C.muted}>{t(lang, 'tuRange', { min: money(min, lang), max: money(max, lang) })}</T>

      <Section>{t(lang, 'tuMethod')}</Section>
      {shown.some((m) => m.id !== 'fawry') && <T w="bold" size={13} color={C.muted} style={{ marginBottom: 6 }}>{t(lang, 'tuInstantT')}</T>}
      {shown.filter((m) => m.id !== 'fawry').map(methodRow)}
      {shown.some((m) => m.id === 'fawry') && <T w="bold" size={13} color={C.muted} style={{ marginVertical: 6 }}>{t(lang, 'tuLaterT')}</T>}
      {shown.filter((m) => m.id === 'fawry').map(methodRow)}
      {method === 'vf' && <Field label={t(lang, 'vfNumber')} value={vf} onChangeText={setVf} keyboard="phone-pad" placeholder="01XXXXXXXXX" ltr />}
      <View style={s.inline}>
        <Icon name="shield" size={15} color={C.muted} />
        <T size={13} color={C.muted} style={{ flex: 1 }}>{t(lang, 'tuSecure')}</T>
      </View>

      <Sheet visible={busy}>
        <ActivityIndicator size="large" color={C.brand} style={{ marginTop: 20 }} />
        <T center style={{ marginVertical: 16 }}>{t(lang, 'tuProcessing')}</T>
      </Sheet>
      <Sheet visible={!!fawry} title={t(lang, 'fawryRef')} onClose={closeFawry}>
        {!!fawry && (
          <>
            <View style={s.code}>
              <T w="bold" size={26} color={C.brand} center ltr style={{ letterSpacing: 3 }}>{groupRef(fawry.ref)}</T>
            </View>
            <T size={13} color={C.muted}>{t(lang, 'fawryHow')}</T>
            <T size={13} color={C.muted} style={{ marginVertical: 8 }}>{t(lang, 'fawryValid')}</T>
            <Btn title={t(lang, 'fawryPaid')} onPress={fawryPaid} />
            <Btn kind="ghost" title={t(lang, 'fawryLater')} onPress={fawryLater} />
          </>
        )}
      </Sheet>
    </Screen>
  );
}
