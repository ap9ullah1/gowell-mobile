import { useState } from 'react';
import { raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useToast } from '../../design';

/** Leave a company, or delete the account. Both are confirmed in a sheet on the screen. */
export function useAccount() {
  const { lang, refreshMe, signOut } = useApp();
  const toast = useToast();
  const [dialog, setDialog] = useState<'' | 'leave' | 'delete'>('');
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

  const remove = async () => {
    setBusy(true);
    try {
      await raw('DELETE', '/me', { confirm: true });
      setDialog('');
      toast(t(lang, 'prDeleted'));
      await signOut();
    } catch (e) {
      setDialog('');
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return { dialog, setDialog, busy, leave, remove };
}
