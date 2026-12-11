import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useIsFocused } from '@react-navigation/native';
import { client } from '../../api';
import { errText } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { clearPending } from './pending';
import type { Method } from './pay';

/** Polls one payment until it leaves "pending", including when the member returns from checkout. */
export function useTopupResult(id: string, back?: 'book' | 'plans') {
  const { lang, me, setMe, refreshMe } = useApp();
  const nav = useNav();
  const focused = useIsFocused();
  const [payment, setPayment] = useState<any | null>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const check = useCallback(async () => {
    try {
      const r = await client.payment(id);
      if (r.me) setMe(r.me);
      else if (r.payment.status === 'succeeded') await refreshMe();
      setPayment(r.payment);
      setError('');
      if (r.payment.status !== 'pending') {
        clearPending();
        if (Platform.OS === 'ios') WebBrowser.dismissBrowser()?.catch?.(() => {});
      }
    } catch (e) {
      setError(errText(lang, e));
    }
  }, [id, lang, refreshMe, setMe]);

  const waiting = !payment || payment.status === 'pending';
  useEffect(() => {
    if (!focused || !waiting) return;
    const first = setTimeout(check, 0);
    const iv = setInterval(check, 4000);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && check());
    return () => {
      clearTimeout(first);
      clearInterval(iv);
      sub.remove();
    };
  }, [focused, waiting, check]);

  const recheck = async () => {
    setChecking(true);
    await check();
    setChecking(false);
  };
  const toWallet = () => nav.popTo('Tabs', { screen: 'Wallet' });
  const retry = (method?: Method) => nav.replace('Topup', { amount: payment.amount, back, method });
  const doneLabel = back === 'book' ? 'tuBack' : back === 'plans' ? 'tuBackPlans' : 'done';
  const finish = () => (back && nav.canGoBack() ? nav.goBack() : toWallet());

  return { lang, me, nav, payment, error, checking, check, recheck, toWallet, retry, doneLabel, finish };
}
