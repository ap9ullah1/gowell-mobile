import { useState } from 'react';
import { raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { useToast } from '../../design';
import { validPassword } from '../../../shared/core/src/validate.js';

/** Change the password: checked on the phone first, then by the server. */
export function usePassword() {
  const { lang } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [old, setOld] = useState('');
  const [pw, setPw] = useState('');
  const [errs, setErrs] = useState<{ old?: string; pw?: string }>({});
  const [busy, setBusy] = useState(false);
  const back = () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs', { screen: 'Profile' }));

  const save = async () => {
    const e: { old?: string; pw?: string } = {};
    if (!old) e.old = t(lang, 'required');
    if (!validPassword(pw)) e.pw = t(lang, 'ePw');
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await raw('POST', '/me/password', { old, pw });
      toast(t(lang, 'epSaved'));
      back();
    } catch (x) {
      if ((x as { code?: string }).code === 'wrong_password') setErrs({ old: t(lang, 'epPwWrong') });
      else toast(errText(lang, x));
    } finally {
      setBusy(false);
    }
  };

  return { lang, old, setOld, pw, setPw, errs, busy, save, back };
}
