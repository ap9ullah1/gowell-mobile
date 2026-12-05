import React from 'react';
import { Btn, Field, Screen, TopBar } from '../../design';
import { t } from '../../i18n';
import { usePassword } from '../../features/profile/usePassword';

/** Change password (the web keeps these fields under "My details"). */
export function PasswordScreen() {
  const { lang, old, setOld, pw, setPw, errs, busy, save, back } = usePassword();
  return (
    <Screen
      header={<TopBar lang={lang} onBack={back} title={t(lang, 'epPwT')} />}
      footer={<Btn title={t(lang, 'epSave')} loading={busy} onPress={save} style={{ marginBottom: 0 }} />}
    >
      <Field label={t(lang, 'epPwOld')} value={old} onChangeText={setOld} secure ltr autoComplete="current-password" error={errs.old} />
      <Field label={t(lang, 'fgPw')} value={pw} onChangeText={setPw} secure ltr autoComplete="new-password" hint={t(lang, 'fPwHint')} error={errs.pw} />
    </Screen>
  );
}
