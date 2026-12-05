import { useState } from 'react';
import { raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';

/** Add a message to a ticket the member already opened. */
export function useReply(id: number, reload: () => Promise<void> | void) {
  const { lang } = useApp();
  const [reply, setReply] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (reply.trim().length < 2) return setErr(t(lang, 'spShort'));
    setBusy(true);
    setErr('');
    try {
      await raw('POST', `/support/tickets/${id}/messages`, { body: reply.trim() });
      setReply('');
      await reload();
    } catch (e) {
      setErr(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return { reply, setReply, err, busy, send };
}
