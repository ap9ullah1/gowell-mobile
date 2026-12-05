import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { raw } from '../../api';
import { errText } from '../../i18n';
import { useApp } from '../../store';

export function useTickets() {
  const { lang } = useApp();
  const [tickets, setTickets] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const r = await raw('GET', '/support/tickets');
      setTickets(r.tickets ?? []);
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
  return { tickets, error, load };
}
