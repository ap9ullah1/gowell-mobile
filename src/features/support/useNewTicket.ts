import { useState } from 'react';
import { raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { useToast } from '../../design';

/** Open a support ticket. The screen only collects the topic and the message. */
export function useNewTicket(startTopic?: string, booking?: string) {
  const { lang } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [topic, setTopic] = useState(startTopic ?? '');
  const [about, setAbout] = useState(booking ?? '');
  const [message, setMessage] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!topic) return setErr(t(lang, 'spPickTopic'));
    if (message.trim().length < 5) return setErr(t(lang, 'spShort'));
    setBusy(true);
    setErr('');
    try {
      const r = await raw('POST', '/support/tickets', { topic, bookingId: about || undefined, message: message.trim() });
      setMessage('');
      setTopic('');
      setAbout('');
      toast(t(lang, 'spSent'));
      nav.navigate('Ticket', { id: r.ticket.id });
    } catch (e) {
      setErr((e as { code?: string }).code === 'message_too_short' ? t(lang, 'spShort') : errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return { lang, nav, topic, setTopic, about, message, setMessage, err, busy, send };
}
