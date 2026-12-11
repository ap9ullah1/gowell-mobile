import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Btn, EmptyBlock, Screen, TopBar, useToast } from '../../design';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { PostCard } from '../../features/pages/PostCard';
import type { PostView } from '../../../shared/api/src/index.js';

/** Following: the newest posts from the gyms and companies this member follows. Server: GET feed. */
export function FeedScreen() {
  const { lang } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [items, setItems] = useState<PostView[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const load = useCallback(async () => { try { const r = await client.feed(); setItems(r.items); setNext(r.next); } catch (e) { toast(errText(lang, e)); setItems([]); } }, [lang, toast]);
  useEffect(() => { const first = setTimeout(load, 0); return () => clearTimeout(first); }, [load]);
  const more = async () => { if (!next) return; try { const r = await client.feed(next); setItems((x) => (x ?? []).concat(r.items)); setNext(r.next); } catch (e) { toast(errText(lang, e)); } };
  const top = <TopBar lang={lang} title={t(lang, 'pgFeedT')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />;
  return (
    <Screen header={top} onRefresh={load}>
      {items && items.length === 0 && (
        <EmptyBlock icon="star" title={t(lang, 'pgFeedEmpty')} sub={t(lang, 'pgFeedEmptySub')}><Btn title={t(lang, 'pgFindGyms')} onPress={() => nav.navigate('Tabs', { screen: 'Home' })} /></EmptyBlock>
      )}
      <View>{(items ?? []).map((p) => <PostCard key={p.id} post={p} withAuthor onOpenAuthor={(h) => nav.navigate('Page', { handle: h })} />)}</View>
      {!!next && <Btn kind="secondary" title={t(lang, 'pgMore')} onPress={more} />}
    </Screen>
  );
}
