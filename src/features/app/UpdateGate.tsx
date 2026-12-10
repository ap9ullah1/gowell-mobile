import React from 'react';
import Constants from 'expo-constants';
import { Sheet, T, C } from '../../design';
import { t } from '../../i18n';
import { useApp } from '../../store';

/** True when `have` is older than `min` (both "1.2.3"). An empty or unreadable minimum never blocks. */
export function isOlder(have: string, min: string): boolean {
  const a = have.split('.').map(Number), b = min.split('.').map(Number);
  if (b.length !== 3 || b.some((x) => !Number.isFinite(x)) || a.some((x) => !Number.isFinite(x))) return false;
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== b[i]) return (a[i] ?? 0) < b[i]!;
  return false;
}

/** When the server's minimum app version (set by the admin) is newer than this install, a screen that cannot be dismissed asks for an update.
 *  It never shows on a failed or missing config, so an outage cannot lock people out. */
export function UpdateGate() {
  const { config, lang } = useApp();
  const min = String((config as { minAppVersion?: string } | null)?.minAppVersion || '');
  const have = String(Constants.expoConfig?.version || '');
  if (!min || !have || !isOlder(have, min)) return null;
  return (
    <Sheet visible title={t(lang, 'updT')}>
      <T color={C.muted}>{t(lang, 'updP')}</T>
    </Sheet>
  );
}
