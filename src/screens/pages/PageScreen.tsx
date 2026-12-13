import React, { useCallback, useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { Avatar, Badge, Btn, C, Card, EmptyBlock, Icon, Photo, Screen, Seg, T, TopBar, useToast } from '../../design';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { autoDir, nm } from '../../format';
import { useNav, type RootRoutes } from '../../navigation/types';
import { linkIcon, linkTitle } from '../../features/pages/links';
import { PostCard } from '../../features/pages/PostCard';
import type { PageResponse, PostView } from '../../../shared/api/src/index.js';


/** A gym's or a company's page: cover, logo, name with the verified tick, the numbers, Follow, links the viewer may see, and tabs for posts, about and photos.
 *  Everything (counts, who may see which link, who is verified) comes from the server. */
export function PageScreen() {
  const { lang } = useApp();
  const nav = useNav();
  const toast = useToast();
  const { handle } = useRoute<RouteProp<RootRoutes, 'Page'>>().params;
  const [d, setD] = useState<PageResponse | null>(null);
  const [gone, setGone] = useState(false);
  const [tab, setTab] = useState<'posts' | 'about' | 'photos'>('posts');
  const [posts, setPosts] = useState<PostView[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await client.page(handle); setD(r); setGone(false);
      const p = await client.pagePosts(handle); setPosts(p.items); setNext(p.next);
    } catch (e: any) { if (e?.status === 404) setGone(true); else toast(errText(lang, e)); }
  }, [handle, lang, toast]);
  useEffect(() => { const first = setTimeout(load, 0); return () => clearTimeout(first); }, [load]);
  const more = async () => { if (!next) return; try { const p = await client.pagePosts(handle, next); setPosts((x) => x.concat(p.items)); setNext(p.next); } catch (e) { toast(errText(lang, e)); } };
  const follow = async () => {
    if (!d) return; setBusy(true);
    try { if (d.relation.following) await client.unfollow(handle); else await client.follow(handle); await load(); }
    catch (e: any) { toast(e?.code === 'too_young' ? t(lang, 'pgSignInFollow') : errText(lang, e)); }
    setBusy(false);
  };

  const top = <TopBar lang={lang} title={t(lang, 'pgT')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />;
  if (gone) return <Screen header={top}><EmptyBlock icon="search" title={t(lang, 'noResults')} /></Screen>;
  if (!d) return <Screen header={top}><View /></Screen>;
  const p = d.page, name = nm(p.name, lang), isCo = p.kind === 'company';
  const tagline = p.tagline ? nm(p.tagline, lang) : '';
  const about = nm(p.bio, lang);
  const photos = (p.photos || []).filter(Boolean);
  const tabs = [{ id: 'posts', label: t(lang, 'pgTabPosts') }, { id: 'about', label: t(lang, 'pgTabAbout') }, ...(photos.length ? [{ id: 'photos', label: t(lang, 'pgTabPhotos') }] : [])];

  return (
    <Screen header={top} onRefresh={load}>
      <View style={s.cover}>
        <Photo src={p.cover} label={name} style={s.coverImg} />
      </View>
      <View style={s.headRow}>
        <View style={s.logoWrap}><Avatar src={p.logo} name={name} size={84} /></View>
        <View style={{ flex: 1 }} />
        <Btn small kind={d.relation.following ? 'secondary' : 'primary'} loading={busy} title={t(lang, d.relation.following ? 'pgFollowing' : 'pgFollow')} onPress={follow} />
      </View>
      <View style={s.nameRow}>
        <T w="bold" size={24} lines={2} style={{ flexShrink: 1 }}>{name}</T>
        {p.verified && <View style={s.tick} accessibilityLabel={t(lang, 'pgVerified')}><Icon name="check" size={14} color={C.bg} strokeWidth={3} /></View>}
      </View>
      {!!tagline && <T color={C.muted}>{tagline}</T>}
      <View style={s.stats}>
        <Badge tone="brand">{`${p.followers} ${t(lang, p.followers === 1 ? 'pgFollower' : 'pgFollowers')}`}</Badge>
        <Badge tone="brand">{`${p.posts} ${t(lang, p.posts === 1 ? 'pgPost1' : 'pgPostsN')}`}</Badge>
        {!!p.founded && <Badge tone="brand">{t(lang, 'sinceYear', { y: p.founded })}</Badge>}
        {isCo && !!p.employeesOnPlatform && <Badge tone="brand">{`${p.employeesOnPlatform} ${t(lang, 'pgTeam')}`}</Badge>}
      </View>
      {p.links.length > 0 && (
        <View style={s.links}>
          {p.links.map((l) => (
            <Btn key={l.id} small kind="secondary" icon={linkIcon(l.type)} title={linkTitle(l, lang)} onPress={() => Linking.openURL(l.href)} />
          ))}
        </View>
      )}
      <View style={{ marginTop: 14 }}>
        <Seg options={tabs} value={tab} onPick={(v) => setTab(v as typeof tab)} />
      </View>
      {tab === 'posts' && (
        <View style={{ marginTop: 12 }}>
          {posts.length ? posts.map((x) => <PostCard key={x.id} post={x} />) : <EmptyBlock icon="chat" title={t(lang, 'pgNone')} />}
          {!!next && <Btn kind="secondary" title={t(lang, 'pgMore')} onPress={more} />}
        </View>
      )}
      {tab === 'about' && <Card style={{ marginTop: 12 }}>{about ? <T style={autoDir(about)}>{about}</T> : <T color={C.muted}>{t(lang, 'pgNone')}</T>}</Card>}
      {tab === 'photos' && (
        <View style={[s.grid, { marginTop: 12 }]}>
          {photos.map((u, i) => <Photo key={u + i} src={u} label={name} style={s.gridImg} />)}
        </View>
      )}
    </Screen>
  );
}
const s = StyleSheet.create({
  cover: { height: 150, borderRadius: 16, overflow: 'hidden', backgroundColor: C.brand },
  coverImg: { width: '100%', height: 150 },
  headRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: -42, paddingHorizontal: 12 },
  logoWrap: { borderRadius: 48, borderWidth: 4, borderColor: C.surface, backgroundColor: C.surface },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  tick: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridImg: { width: '48.5%', height: 130, borderRadius: 12 },
});
