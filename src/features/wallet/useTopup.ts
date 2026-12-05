import { useEffect, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { API_BASE, client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { useToast } from '../../design';
import { money } from '../../format';
import { normPhone } from '../../../shared/core/src/validate.js';
import { latin } from '../../../shared/core/src/digits.js';
import { PENDING_KEY } from './pending';
import { PRESETS, absolute, openCheckout, type Method } from './pay';

/**
 * One top-up attempt. The amount bounds, the idempotency key and the checkout
 * URL come from here; the screen only draws the choice.
 */
export function useTopup(start?: number, back?: 'book' | 'plans', startMethod?: Method) {
  const { lang, me, config } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [amount, setAmount] = useState(start ?? 200);
  const [other, setOther] = useState(!PRESETS.includes(start ?? 200));
  const [method, setMethod] = useState<Method>(startMethod ?? 'card');
  const [vf, setVf] = useState('');
  const [busy, setBusy] = useState(false);
  const [fawry, setFawry] = useState<{ ref: string; id: string; url: string } | null>(null);
  /* One key per attempt: a double tap cannot charge twice, a changed amount or method is a new attempt. */
  const key = useRef('');
  useEffect(() => {
    key.current = '';
  }, [amount, method, vf]);

  const min = config?.rules?.minTopupEgp ?? 50;
  const max = config?.rules?.maxTopupEgp ?? 20000;

  const result = (id: string, url?: string) => nav.replace('TopupResult', { id, back, url });

  const pay = async () => {
    if (busy) return;
    if (amount < min || amount > max) return toast(t(lang, 'tuRange', { min: money(min, lang), max: money(max, lang) }));
    if (method === 'vf' && !normPhone(vf)) return toast(t(lang, 'ePhone'));
    setBusy(true);
    key.current = key.current || `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      const r = await client.topup({ amount, method, key: key.current, ...(method === 'vf' ? { vf: normPhone(vf) } : {}) });
      const url = absolute(r.checkoutUrl || `/pay/${encodeURIComponent(r.payment.id)}`);
      /* Survives the checkout round-trip and an app restart: the wallet offers the check again. */
      await SecureStore.setItemAsync(PENDING_KEY, r.payment.id).catch(() => {});
      if (method === 'fawry' && r.payment.ref && url.startsWith(`${API_BASE}/pay/`)) {
        setFawry({ ref: r.payment.ref, id: r.payment.id, url });
        return;
      }
      result(r.payment.id, url);
      openCheckout(url);
    } catch (e) {
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const goBack = () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs', { screen: 'Wallet' }));
  const pickAmount = (n: number) => {
    setOther(false);
    setAmount(n);
  };
  const typeAmount = (v: string) => setAmount(Math.floor(Number(latin(v).replace(/\D/g, '')) || 0));
  const closeFawry = () => {
    if (fawry) result(fawry.id, fawry.url);
  };
  const fawryPaid = () => {
    if (!fawry) return;
    const f = fawry;
    setFawry(null);
    result(f.id, f.url);
    openCheckout(f.url);
  };
  const fawryLater = () => {
    if (!fawry) return;
    const f = fawry;
    setFawry(null);
    result(f.id, f.url);
  };

  return {
    lang, me, amount, other, setOther, method, setMethod, vf, setVf, busy, fawry, min, max,
    pay, goBack, pickAmount, typeAmount, closeFawry, fawryPaid, fawryLater,
  };
}
