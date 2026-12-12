import React from 'react';
import { Linking } from 'react-native';
import { Text } from '../../design/text';
import { API_BASE, raw } from '../../api';
import { Btn, C, Sheet, T } from '../../design';
import { t } from '../../i18n';
import { useApp } from '../../store';

/** Asks a signed-in member to accept the terms again when they changed (the server says so in `me.terms`).
 *  There is no way to dismiss it: accept, or sign out. */
export function TermsGate() {
  const { me, lang, setMe, signOut } = useApp();
  const [busy, setBusy] = React.useState(false);
  const terms = (me as { terms?: { accepted: boolean } } | null)?.terms;
  if (!me || !terms || terms.accepted) return null;
  const accept = async () => {
    setBusy(true);
    try {
      const r = await raw('POST', '/me/terms', {});
      if (r?.me) setMe(r.me);
    } catch { /* the sheet stays; try again */ } finally { setBusy(false); }
  };
  const open = (id: string) => Linking.openURL(`${API_BASE}/${lang}/${id}/`);
  return (
    <Sheet visible title={t(lang, 'tgT')}>
      <T color={C.muted} style={{ marginBottom: 8 }}>{t(lang, 'tgP')}</T>
      <T style={{ marginBottom: 12 }}>
        <Text style={{ color: C.brand }} onPress={() => open('terms')}>{t(lang, 'agreeTerms')}</Text>
        {t(lang, 'agreeAnd')}
        <Text style={{ color: C.brand }} onPress={() => open('privacy')}>{t(lang, 'agreePriv')}</Text>
      </T>
      <Btn title={t(lang, 'tgOk')} loading={busy} onPress={accept} />
      <Btn kind="ghost" title={t(lang, 'tgOut')} onPress={() => signOut()} />
    </Sheet>
  );
}
