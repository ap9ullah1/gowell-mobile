import React from 'react';
import { Text } from '../../../design/text';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Banner, Btn, Field, Screen, Sub, Title } from '../../../design';
import { t } from '../../../i18n';
import { useApp } from '../../../store';
import { useAuth } from '../../../features/auth/AuthProvider';
import type { AuthRoutes } from '../../../features/auth/types';
import { AuthTopBar, authStyles } from '../chrome';

/** Email and password. */
export function LoginScreen() {
  const { lang } = useApp();
  const { email, setEmail, pw, setPw, errs, formErr, notice, busy, login, clearFeedback } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<AuthRoutes>>();
  const open = (step: keyof AuthRoutes) => {
    clearFeedback();
    nav.navigate(step);
  };
  return (
    <Screen footer={<Btn title={t(lang, 'liBtn')} onPress={login} loading={busy} />}>
      <AuthTopBar lang={lang} backTo="Welcome" />
      <Title>{t(lang, 'liTitle')}</Title>
      <Sub>{t(lang, 'liSub')}</Sub>
      {!!notice && <Banner tone="ok">{notice}</Banner>}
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
      <Field
        label={t(lang, 'fPassword')}
        value={pw}
        onChangeText={setPw}
        secure
        ltr
        autoComplete="current-password"
        textContentType="password"
        error={errs.pw}
      />
      <Btn title={t(lang, 'forgot')} kind="ghost" onPress={() => open('Forgot')} />
      <Text style={authStyles.centerSmall}>
        {t(lang, 'noAcc')}{' '}
        <Text style={authStyles.link} onPress={() => open('Signup')}>
          {t(lang, 'wCreate')}
        </Text>
      </Text>
    </Screen>
  );
}
