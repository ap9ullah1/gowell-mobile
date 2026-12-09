import { useState } from 'react';
import { raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useToast } from '../../design';

/** Leave a company, or delete the account. Both are confirmed in a sheet on the screen. */
export function useAccount() {
  const { lang, refreshMe, signOut } = useApp();
  const toast = useToast();
  const [dialog, setDialog] = useState<'' | 'leave' | 'delete' | 'giveup'>('');
  const [left, setLeft] = useState(0);   // what the wallet still holds, as the server reported it
  const [busy, setBusy] = useState(false);

  const leave = async () => {
    setBusy(true);
    try {
      await raw('POST', '/company/leave', {});
      setDialog('');
      await refreshMe();
    } catch (e) {
      setDialog('');
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  /** Wallet money is app credit and is never paid out: with a leftover the member must confirm giving up that exact amount. */
  const remove = async (giveUp = false) => {
    setBusy(true);
    try {
      await raw('DELETE', '/me', giveUp ? { confirm: true, giveUpPc: Math.round(left * 100) } : { confirm: true });
      setDialog('');
      toast(t(lang, 'prDeleted'));
      await signOut();
    } catch (e) {
      const c = e as { code?: string; body?: { amount?: number } };
      if (!giveUp && c.code === 'account_has_balance' && Number(c.body?.amount) > 0) {
        setLeft(Number(c.body!.amount));
        setDialog('giveup');
      } else {
        setDialog('');
        toast(errText(lang, e));
      }
    } finally {
      setBusy(false);
    }
  };

  return { dialog, setDialog, busy, leave, remove, left };
}
