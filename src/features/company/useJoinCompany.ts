import { useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { nm } from '../../format';
import { useNav } from '../../navigation/types';
import { useToast } from '../../design';

/** Join with an invite code. The code from the link is cleared once this step opens. */
export function useJoinCompany(given?: string) {
  const { lang, me, setMe } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [code, setCode] = useState((given ?? '').toUpperCase());
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const [asked, setAsked] = useState(given);
  if (given !== asked) {
    setAsked(given);
    if (given) setCode(given.toUpperCase());
  }
  useEffect(() => {
    SecureStore.deleteItemAsync('pending-invite').catch(() => {});
  }, [given]);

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

  return { lang, me, nav, code, setCode, err, busy, join };
}
