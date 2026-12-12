import React from 'react';
import { Text } from '../../../design/text';
import { Banner, Btn, Field, OtpInput, Screen, Sub, Title } from '../../../design';
import { t } from '../../../i18n';
import { useApp } from '../../../store';
import { useAuth } from '../../../features/auth/AuthProvider';
import { AuthTopBar, authStyles } from '../chrome';

/** Enter the reset code and a new password. */
export function ResetScreen() {
  const { lang } = useApp();
  const { email, pw, setPw, code, setCode, errs, formErr, notice, busy, reset } = useAuth();
  return (
    <Screen footer={<Btn title={t(lang, 'fgSave')} onPress={reset} loading={busy} />}>
      <AuthTopBar lang={lang} backTo="Login" />
      <Title>{t(lang, 'fgNewTitle')}</Title>
      <Sub>{t(lang, 'fgNewSub', { email })}</Sub>
      {!!notice && <Banner tone="ok">{notice}</Banner>}
      {!!formErr && <Banner tone="bad">{formErr}</Banner>}
      <OtpInput value={code} onChange={setCode} invalid={!!errs.code} />
      {!!errs.code && <Text style={[authStyles.errText, authStyles.centerText]}>{errs.code}</Text>}
      <Field
        label={t(lang, 'fgPw')}
        value={pw}
        onChangeText={setPw}
        secure
        ltr
        autoComplete="new-password"
        textContentType="newPassword"
        error={errs.pw}
        hint={t(lang, 'fPwHint')}
      />
    </Screen>
  );
}
