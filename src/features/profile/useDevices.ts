import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useToast } from '../../design';

/** Where this account is signed in, and signing the other places out. */
export function useDevices() {
  const { lang } = useApp();
  const toast = useToast();
  const [devices, setDevices] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await client.devices();
      setDevices(r.sessions);
      setError('');
    } catch (e) {
      setError(errText(lang, e));
    }
  }, [lang]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const logoutOthers = async () => {
    setBusy(true);
    try {
      await client.logoutOthers();
      await load();
      toast(t(lang, 'dvDone'));
    } catch (e) {
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return { lang, devices, error, load, busy, logoutOthers };
}
