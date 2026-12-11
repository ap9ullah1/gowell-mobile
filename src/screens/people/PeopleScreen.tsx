import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Btn, Card, EmptyBlock, Field, List, ListRow, Screen, Section, Seg, T, TopBar, C, useToast } from '../../design';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import type { MyProfile, PersonRow } from '../../../shared/api/src/index.js';

const VIS = ['public', 'followers', 'private'] as const;

/** People: your profile (name, username, about, who can see it), follow requests, blocked people and a way to open a profile by username.
 *  The server decides every rule (username shape and cooldown, who may follow); this screen only shows it. */
export function PeopleScreen() {
  const { lang } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [me, setMe] = useState<MyProfile | null>(null);
  const [requests, setRequests] = useState<PersonRow[]>([]);
  const [blocked, setBlocked] = useState<{ handle: string; displayName: string }[]>([]);
  const [f, setF] = useState({ displayName: '', handle: '', bio: '', visibility: 'followers' as string });
  const [check, setCheck] = useState('');
  const [find, setFind] = useState('');
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => Date.now());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      const [p, r, b] = await Promise.all([client.myProfile(), client.followRequests(), client.blocks()]);
      setMe(p); setRequests(r.items); setBlocked(b.items);
      setF({ displayName: p.displayName, handle: p.handle, bio: p.bio, visibility: p.visibility });
    } catch (e) { toast(errText(lang, e)); }
  }, [lang, toast]);
  useEffect(() => { const first = setTimeout(load, 0); return () => clearTimeout(first); }, [load]);

  const onHandle = (v: string) => {
    const h = v.trim().toLowerCase();
    setF((x) => ({ ...x, handle: h }));
    if (timer.current) clearTimeout(timer.current);
    if (!me || h === me.handle) { setCheck(''); return; }
    timer.current = setTimeout(async () => {
      try { const r = await client.checkHandle(h); setCheck(r.available ? t(lang, 'ppHandleOk') : t(lang, r.reason === 'taken' ? 'ppHandleTaken' : 'ppHandleBad')); } catch { setCheck(''); }
    }, 350);
  };
  const save = async () => {
    if (!me) return;
    setBusy(true);
    try {
      const body: Record<string, string> = { displayName: f.displayName, bio: f.bio, visibility: f.visibility };
      if (f.handle && f.handle !== me.handle) body.handle = f.handle;
      await client.updateMyProfile(body);
      toast(t(lang, 'ppSaved')); setCheck(''); await load();
    } catch (e) { toast(errText(lang, e)); } finally { setBusy(false); }
  };
  const act = async (fn: () => Promise<unknown>) => { try { await fn(); await load(); } catch (e) { toast(errText(lang, e)); } };

  if (!me) return <Screen header={<TopBar lang={lang} title={t(lang, 'ppT')} onBack={() => nav.goBack()} />}><View /></Screen>;
  return (
    <Screen header={<TopBar lang={lang} title={t(lang, 'ppT')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />} onRefresh={load}>
      <T color={C.muted} style={{ marginBottom: 12 }}>{t(lang, 'ppSub')}</T>
      <Card>
        <T w="bold" size={17}>{t(lang, 'ppMine')}</T>
        <T color={C.muted} style={{ marginVertical: 8 }}>{`${me.followers} ${t(lang, me.followers === 1 ? 'ppFollower' : 'ppFollowers')} · ${me.following} ${t(lang, 'ppFollowing')}`}</T>
        <Field label={t(lang, 'ppName')} value={f.displayName} onChangeText={(displayName) => setF({ ...f, displayName })} maxLength={60} />
        <Field label={t(lang, 'ppHandle')} value={f.handle} onChangeText={onHandle} ltr maxLength={20} hint={check || (me.handleChangeableAt > now ? t(lang, 'ppHandleOnce') : undefined)} />
        <Field label={t(lang, 'ppBio')} value={f.bio} onChangeText={(bio) => setF({ ...f, bio })} multiline maxLength={200} hint={t(lang, 'ppBioHint')} />
        <T w="semibold" size={13} style={{ marginBottom: 6 }}>{t(lang, 'ppVis')}</T>
        <Seg options={VIS.map((v) => ({ id: v, label: t(lang, `ppVis${v[0]!.toUpperCase()}${v.slice(1)}`) }))} value={f.visibility} onPick={(visibility) => setF({ ...f, visibility })} />
        <T size={12} color={C.muted} style={{ marginVertical: 8 }}>{t(lang, `ppVisHint_${f.visibility}`)}</T>
        <Btn title={t(lang, 'ppSave')} loading={busy} onPress={save} />
        <Btn title={t(lang, 'ppOpenMine')} kind="secondary" onPress={() => nav.navigate('Person', { handle: me.handle })} />
      </Card>

      <Section>{t(lang, 'ppFindT')}</Section>
      <Card>
        <Field label={t(lang, 'ppHandle')} value={find} onChangeText={setFind} ltr placeholder={t(lang, 'ppFindHint')} />
        <Btn title={t(lang, 'ppFindGo')} kind="secondary" disabled={!find.trim()} onPress={() => nav.navigate('Person', { handle: find.trim().replace(/^@/, '').toLowerCase() })} />
      </Card>

      <Section>{t(lang, 'ppReqT')}</Section>
      {requests.length ? (
        <List>
          {requests.map((p) => (
            <ListRow key={p.handle} icon="user" title={p.displayName} sub={`@${p.handle}`} onPress={() => nav.navigate('Person', { handle: p.handle })}
              right={<View style={{ flexDirection: 'row', gap: 8 }}>
                <Btn small title={t(lang, 'ppAccept')} onPress={() => act(() => client.acceptRequest(p.handle))} />
                <Btn small kind="secondary" title={t(lang, 'ppDecline')} onPress={() => act(() => client.declineRequest(p.handle))} />
              </View>} />
          ))}
        </List>
      ) : <EmptyBlock icon="user" title={t(lang, 'ppReqNone')} />}

      <Section>{t(lang, 'ppBlockedT')}</Section>
      {blocked.length ? (
        <List>
          {blocked.map((p) => (
            <ListRow key={p.handle} icon="user" title={p.displayName} sub={`@${p.handle}`}
              right={<Btn small kind="secondary" title={t(lang, 'ppUnblock')} onPress={() => act(() => client.unblock(p.handle))} />} />
          ))}
        </List>
      ) : <EmptyBlock icon="user" title={t(lang, 'ppBlockedNone')} />}
    </Screen>
  );
}
