import { useState } from 'react';
import * as Sharing from 'expo-sharing';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useToast } from '../../design';
import { dataFile } from './dataFile';

/** "Download my data": the server builds the copy, the phone's share sheet lets the member keep it where they like. */
export function useExport() {
  const { lang } = useApp();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (busy) return;
    setBusy(true);
    toast(t(lang, 'exBusy'));
    try {
      const data = await client.exportData();
      const file = dataFile();
      file.create({ overwrite: true });
      await file.write(JSON.stringify(data, null, 2));
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
    } catch (e) {
      toast((e as { status?: number }).status !== undefined ? errText(lang, e) : t(lang, 'exFail'));
    } finally {
      setBusy(false);
    }
  };

  return { busy, run };
}
