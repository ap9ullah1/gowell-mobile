import React, { useCallback, useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { Btn, Card, EmptyBlock, List, ListRow, Screen, Seg, Sheet, T, TopBar, C, useToast } from '../../design';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav, type RootRoutes } from '../../navigation/types';
import type { PersonProfile, PersonRow, Relation } from '../../../shared/api/src/index.js';

const REASONS = ['spam', 'harassment', 'nudity', 'violence', 'fake', 'privacy', 'other'];

/** One person's profile: follow, follow back, requests, followers and following lists, mute, block and report.
 *  The server decides what is visible (access full or header) and every rule; a profile the viewer cannot see answers 404. */
export function PersonScreen() {
  const { lang } = useApp();
  const nav = useNav();
  const toast = useToast();
  const { handle } = useRoute<RouteProp<RootRoutes, 'Person'>>().params;
  const [p, setP] = useState<PersonProfile | null>(null);
  const [gone, setGone] = useState(false);
  const [tab, setTab] = useState<'followers' | 'following'>('followers');
  const [rows, setRows] = useState<PersonRow[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [menu, setMenu] = useState<'more' | 'report' | null>(null);

  const loadList = useCallback(async (which: 'followers' | 'following', more = false, cursor?: number | null) => {
    try {
      const r = await (which === 'followers' ? client.followers(handle, more ? cursor ?? undefined : undefined) : client.following(handle, more ? cursor ?? undefined : undefined));
      setRows((x) => (more ? x.concat(r.items) : r.items)); setNext(r.next);
    } catch (e) { toast(errText(lang, e)); }
  }, [handle, lang, toast]);
  const load = useCallback(async () => {
    try {
      const r = await client.profile(handle);
      setP(r); setGone(false);
      if (r.access === 'full') await loadList(tab);
    } catch (e: any) { if (e?.status === 404) setGone(true); else toast(errText(lang, e)); }
  }, [handle, tab, lang, toast, loadList]);
  useEffect(() => { const first = setTimeout(load, 0); return () => clearTimeout(first); }, [load]);

  const run = async (fn: () => Promise<unknown>) => { try { await fn(); await load(); } catch (e) { toast(errText(lang, e)); } };
  const confirm = (msg: string, ok: string, fn: () => void) => Alert.alert(msg, undefined, [{ text: t(lang, 'back2'), style: 'cancel' }, { text: ok, style: 'destructive', onPress: fn }]);

  const followBtn = (rel: Relation, back: boolean, h: string, small = false) =>
    rel.following || rel.requested
      ? <Btn small={small} kind="secondary" title={rel.following ? t(lang, 'ppFollowingBtn') : t(lang, 'ppRequested')}
          onPress={() => confirm(t(lang, 'ppUnfollowQ', { h }), t(lang, 'ppUnfollowYes'), () => run(() => client.unfollow(h)))} />
      : <Btn small={small} kind={small ? 'secondary' : 'primary'} title={back ? t(lang, 'ppFollowBack') : t(lang, 'ppFollow')} onPress={() => run(() => client.follow(h))} />;

  const top = <TopBar lang={lang} title={t(lang, 'ppT')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />;
  if (gone) return <Screen header={top}><EmptyBlock icon="user" title={t(lang, 'ppSuspendedNone')} /></Screen>;
  if (!p) return <Screen header={top}><View /></Screen>;
  const rel = p.relation;
  return (
    <Screen header={top} onRefresh={load}>
      <Card>
        <T w="bold" size={20} center>{p.displayName}</T>
        <T color={C.muted} center ltr>{`@${p.handle}`}</T>
        {rel?.followsYou ? <T size={12} color={C.muted} center>{t(lang, 'ppFollowsYou')}</T> : null}
        {p.bio ? <T center style={{ marginTop: 8 }}>{p.bio}</T> : null}
        {p.access === 'full'
          ? <T center style={{ marginVertical: 10 }}>{`${p.followers} ${t(lang, p.followers === 1 ? 'ppFollower' : 'ppFollowers')} · ${p.following} ${t(lang, 'ppFollowing')}`}</T>
          : <View style={{ marginVertical: 10 }}><T w="bold" center>{t(lang, 'ppLockedT')}</T><T color={C.muted} center>{rel?.requested ? t(lang, 'ppRequestedNote') : t(lang, 'ppLockedSub')}</T></View>}
        {p.you
          ? <Btn title={t(lang, 'ppEditProfile')} kind="secondary" onPress={() => nav.navigate('People')} />
          : <>{followBtn(rel!, p.followBack, p.handle)}<Btn small kind="ghost" title={t(lang, 'ppMore')} onPress={() => setMenu('more')} /></>}
      </Card>

      {p.access === 'full' && (
        <View style={{ marginTop: 12 }}>
          <Seg options={[{ id: 'followers', label: t(lang, 'ppFollowers') }, { id: 'following', label: t(lang, 'ppFollowing') }]} value={tab} onPick={(v) => { setTab(v as 'followers' | 'following'); loadList(v as 'followers' | 'following'); }} />
          {rows.length ? (
            <List>
              {rows.map((r) => (
                <ListRow key={r.handle} icon="user" title={r.displayName} sub={`@${r.handle}${r.followsYou && !r.you ? ` · ${t(lang, 'ppFollowsYou')}` : ''}`}
                  onPress={() => nav.push('Person', { handle: r.handle })}
                  right={r.you ? undefined : followBtn({ following: !!r.following, requested: false, followsYou: !!r.followsYou, muted: false, blocked: false }, !!r.followBack, r.handle, true)} />
              ))}
            </List>
          ) : <EmptyBlock icon="user" title={t(lang, 'ppListNone')} />}
          {next ? <Btn kind="secondary" title={t(lang, 'ppShowMore')} onPress={() => loadList(tab, true, next)} /> : null}
        </View>
      )}

      <Sheet visible={menu === 'more'} onClose={() => setMenu(null)} title={`@${p.handle}`}>
        <Btn kind="ghost" title={rel?.muted ? t(lang, 'ppUnmute') : t(lang, 'ppMute')} onPress={() => { setMenu(null); run(() => (rel?.muted ? client.unmute(handle) : client.mute(handle))); }} />
        <Btn kind="ghost" title={t(lang, 'ppReport')} onPress={() => setMenu('report')} />
        <Btn kind="danger" title={t(lang, 'ppBlock')} onPress={() => { setMenu(null); confirm(t(lang, 'ppBlockQ', { h: handle }), t(lang, 'ppBlockYes'), async () => { try { await client.block(handle); toast(t(lang, 'ppBlockedDone')); nav.navigate('People'); } catch (e) { toast(errText(lang, e)); } }); }} />
      </Sheet>
      <Sheet visible={menu === 'report'} onClose={() => setMenu(null)} title={t(lang, 'ppReportT')}>
        {REASONS.map((r) => (
          <Btn key={r} kind="secondary" title={t(lang, `ppR_${r}`)} onPress={async () => { setMenu(null); try { await client.report({ targetKind: 'profile', targetId: handle, reason: r }); toast(t(lang, 'ppReportSent')); } catch (e) { toast(errText(lang, e)); } }} />
        ))}
      </Sheet>
    </Screen>
  );
}
