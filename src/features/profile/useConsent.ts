import { useState } from 'react';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useToast } from '../../design';

/** The email-offers choice. The server records every change; nothing is sent from the phone. */
export function useConsent() {
  const { lang, me, setMe } = useApp();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const set = async (marketing: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await client.consent({ marketing });
      setMe(r.me);
      toast(t(lang, 'cnSaved'));
    } catch (e) {
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return { supported: typeof me?.marketing === 'boolean', value: !!me?.marketing, busy, set };
}
