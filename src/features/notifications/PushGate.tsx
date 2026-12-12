import React, { useCallback, useEffect, useRef, useState } from 'react';
import { client } from '../../api';
import { Btn, C, Sheet, T } from '../../design';
import { t } from '../../i18n';
import { useApp } from '../../store';
import { openNotice } from './open';
import { askPush, Notifications, pushState, registerPush, setBadge, setupChannels } from './push';

/** Push for a signed-in member: channels, the phone's token, a one-time explanation before the system question,
 *  opening the right screen when a notice is tapped, and the app-icon badge. Renders only the explanation sheet. */
export function PushGate({ navRef }: { navRef: any }) {
  const { me, lang, refreshMe } = useApp();
  const [ask, setAsk] = useState(false);
  const signedIn = !!me;
  const done = useRef(false);

  useEffect(() => {
    if (!signedIn || done.current) return;
    done.current = true;
    (async () => {
      await setupChannels(lang);
      const s = await pushState();
      if (s === 'granted') await registerPush(lang).catch(() => {});
      // Ask once, a moment after the home screen settles, never on top of the sign-in.
      else if (s === 'ask') setTimeout(() => setAsk(true), 2500);
    })().catch(() => {});
  }, [signedIn, lang]);
  useEffect(() => { if (!signedIn) done.current = false; }, [signedIn]);

  /* A tap opens the notice's screen and marks it read. One handler for a running app and for a tap that started the
     app (the last response, read once the member is signed in and navigation is ready); each notice opens once. */
  const opened = useRef(new Set<string>());
  const openTap = useCallback((r: Notifications.NotificationResponse | null) => {
    if (!r || !navRef?.isReady?.()) return false;
    const d: any = r.notification.request.content.data || {};
    const key = String(d.id || r.notification.request.identifier);
    if (opened.current.has(key)) return true;
    opened.current.add(key);
    openNotice(navRef, d.open, { gym: d.gym, ...(d.v || {}) });
    if (d.id) client.readNotifs({ ids: [String(d.id)] }).then(() => refreshMe()).catch(() => {});
    return true;
  }, [navRef, refreshMe]);

  useEffect(() => {
    if (!signedIn) return;
    let tries = 0;
    const timer = setInterval(() => {
      // Navigation mounts a moment after sign-in; wait for it (up to 5 s), then open the tap that started the app.
      if (navRef?.isReady?.() || ++tries > 25) {
        clearInterval(timer);
        openTap(Notifications.getLastNotificationResponse());
        Notifications.clearLastNotificationResponse();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [signedIn, navRef, openTap]);

  useEffect(() => {
    const tap = Notifications.addNotificationResponseReceivedListener((r) => { openTap(r); });
    const got = Notifications.addNotificationReceivedListener(() => { refreshMe().catch(() => {}); });
    return () => { tap.remove(); got.remove(); };
  }, [openTap, refreshMe]);

  const unread = (me?.notifs ?? []).filter((n: any) => !n.read).length;
  useEffect(() => { if (signedIn) void setBadge(unread); else void setBadge(0); }, [signedIn, unread]);

  if (!ask || !signedIn) return null;
  return (
    <Sheet visible title={t(lang, 'npAskT')} onClose={() => setAsk(false)}>
      <T color={C.muted} style={{ marginBottom: 14 }}>{t(lang, 'npAskP')}</T>
      <Btn title={t(lang, 'npAskYes')} onPress={async () => { setAsk(false); await askPush(lang).catch(() => false); }} />
      <Btn kind="ghost" title={t(lang, 'npAskNo')} onPress={() => setAsk(false)} />
    </Sheet>
  );
}
