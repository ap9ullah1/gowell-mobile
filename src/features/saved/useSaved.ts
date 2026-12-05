import { client } from '../../api';
import { errText } from '../../i18n';
import { useApp } from '../../store';
import { useToast } from '../../design';

/** The member's saved gyms (the heart). The server holds the list; the heart moves at once and the answer confirms it. */
export function useSaved() {
  const { lang, me, setMe } = useApp();
  const toast = useToast();
  /* An older server does not send the list: then there is no heart to offer. */
  const supported = Array.isArray(me?.savedGyms);
  const ids: string[] = supported ? me.savedGyms : [];

  const toggle = async (gym: string) => {
    if (!supported) return;
    const saved = !ids.includes(gym);
    const before = me;
    setMe({ ...me, savedGyms: saved ? [gym, ...ids] : ids.filter((x) => x !== gym) });
    try {
      const r = await client.savedGyms({ gym, saved });
      setMe(r.me);
    } catch (e) {
      setMe(before);
      toast(errText(lang, e));
    }
  };

  return { supported, ids, has: (gym: string) => ids.includes(gym), toggle };
}
