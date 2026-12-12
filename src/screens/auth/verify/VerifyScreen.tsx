import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../../design/text';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Banner, Btn, C, F, Field, OtpInput, Screen, Sub, Title } from '../../../design';
import { t } from '../../../i18n';
import { useApp } from '../../../store';
import { useAuth } from '../../../features/auth/AuthProvider';
import type { AuthRoutes } from '../../../features/auth/types';
import { AuthTopBar, authStyles } from '../chrome';

/** The 6-digit code. With no email on this device, ask for it first. */
export function VerifyScreen() {
  const { lang } = useApp();
  const { email, setEmail, code, setCode, devCode, errs, formErr, notice, busy, resendIn, verify, resend, clearFeedback } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<AuthRoutes>>();
  const openSignup = () => {
    clearFeedback();
    nav.navigate('Signup');
  };

  if (!email) {
    return (
      <Screen footer={<Btn title={t(lang, 'vSendCode')} onPress={resend} loading={busy} />}>
        <AuthTopBar lang={lang} backTo="Signup" />
        <Title>{t(lang, 'vTitle')}</Title>
        <Sub>{t(lang, 'vNoPend')}</Sub>
        {!!formErr && <Banner tone="bad">{formErr}</Banner>}
        <Field
          label={t(lang, 'fEmail')}
          value={email}
          onChangeText={setEmail}
          keyboard="email-address"
          ltr
          autoComplete="email"
          textContentType="emailAddress"
          error={errs.email}
        />
        <Text style={authStyles.centerSmall}>
          {t(lang, 'noAcc')}{' '}
          <Text style={authStyles.link} onPress={openSignup}>
            {t(lang, 'wCreate')}
          </Text>
        </Text>
      </Screen>
    );
  }

  return (
    <Screen footer={<Btn title={t(lang, 'vBtn')} onPress={() => verify()} loading={busy} />}>
      <AuthTopBar lang={lang} backTo="Signup" />
      <Title>{t(lang, 'vTitle')}</Title>
      <Sub>{t(lang, 'vSub', { email })}</Sub>
      {!!formErr && <Banner tone="bad">{formErr}</Banner>}
      {!!notice && <Banner tone="ok">{notice}</Banner>}
      <OtpInput value={code} onChange={setCode} invalid={!!errs.code} onComplete={(c) => verify(c)} />
      {!!errs.code && <Text style={[authStyles.errText, authStyles.centerText]}>{errs.code}</Text>}
      <Btn
        title={resendIn > 0 ? t(lang, 'vResendIn', { s: resendIn }) : t(lang, 'vResend')}
        kind="ghost"
        onPress={resend}
        disabled={resendIn > 0 || busy}
      />
      <View style={styles.helpCard}>
        <Text style={styles.helpTitle}>{t(lang, 'vHelpT')}</Text>
        <Text style={styles.helpText}>{t(lang, 'vHelp')}</Text>
      </View>
      {!!devCode && (
        <View style={styles.devCard}>
          <Text style={styles.helpText}>{t(lang, 'vDevCode')}</Text>
          <Text style={styles.devCode}>{devCode}</Text>
          <Btn
            title={t(lang, 'vDevFill')}
            small
            onPress={() => {
              setCode(devCode);
              verify(devCode);
            }}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  helpCard: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
    padding: 16,
    marginTop: 14,
  },
  helpTitle: { fontFamily: F.bold, fontSize: 14, color: C.ink },
  helpText: { fontFamily: F.regular, fontSize: 13, color: C.muted, marginTop: 4, lineHeight: 20 },
  devCard: {
    backgroundColor: C.surface,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: C.accent,
    borderRadius: 16,
    padding: 16,
    marginTop: 14,
    alignItems: 'center',
  },
  devCode: { fontFamily: F.bold, fontSize: 34, letterSpacing: 8, color: C.ink, marginVertical: 8, direction: 'ltr' },
});
