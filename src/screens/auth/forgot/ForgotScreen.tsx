import React from 'react';
import { Banner, Btn, Field, Screen, Sub, Title } from '../../../components';
import { t } from '../../../i18n';
import { useApp } from '../../../store';
import { useAuth } from '../../../features/auth/AuthProvider';
import { AuthTopBar } from '../chrome';

/** Ask for a reset code. */
export function ForgotScreen() {
  const { lang } = useApp();
  const { email, setEmail, errs, formErr, busy, forgot } = useAuth();
  return (
    <Screen footer={<Btn title={t(lang, 'fgSend')} onPress={forgot} loading={busy} />}>
      <AuthTopBar lang={lang} backTo="Login" />
      <Title>{t(lang, 'fgTitle')}</Title>
      <Sub>{t(lang, 'fgSub')}</Sub>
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
    </Screen>
  );
}
