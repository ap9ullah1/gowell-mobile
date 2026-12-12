import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { Btn, EmptyBlock, ErrorState, Screen, TopBar, useToast } from '../../design';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { PostCard } from '../../features/pages/PostCard';
import { Suggestions } from '../../features/pages/Suggestions';
import type { PostView, Suggestion } from '../../../shared/api/src/index.js';

const POLL_MS = 60_000;

/** Following: the newest posts from the gyms and companies this member follows. Server: GET feed. Empty: pages to follow (GET discover). A "New posts" button appears when followed pages posted since this list loaded (GET feed/new). */
export function FeedScreen() {
  const { lang } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [items, setItems] = useState<PostView[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [suggest, setSuggest] = useState<Suggestion[]>([]);
  const [fresh, setFresh] = useState(false);
  const [error, setError] = useState('');
  const newest = useRef(0);

  const load = useCallback(async () => {
    try {
      const r = await client.feed();
      setItems(r.items); setNext(r.next); setFresh(false); setError('');
      newest.current = Math.max(0, ...r.items.map((p) => p.at));
      setSuggest(r.items.length ? [] : (await client.discover()).items);
    } catch (e) { setError(errText(lang, e)); setItems(null); }
  }, [lang]);
  useEffect(() => { const first = setTimeout(load, 0); return () => clearTimeout(first); }, [load]);

  // The "New posts" button: ask once a minute while the app is open and this list has posts.
  useEffect(() => {
    const check = async () => {
      if (!newest.current || AppState.currentState !== 'active') return;
      try { if ((await client.feedNew(newest.current)).n > 0) setFresh(true); } catch { /* a nicety: stay quiet */ }
    };
    const timer = setInterval(check, POLL_MS);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void check(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, []);

  const more = async () => { if (!next) return; try { const r = await client.feed(next); setItems((x) => (x ?? []).concat(r.items)); setNext(r.next); } catch (e) { toast(errText(lang, e)); } };
  const top = <TopBar lang={lang} title={t(lang, 'pgFeedT')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />;
  return (
    <Screen header={top} onRefresh={load}>
      {fresh && <Btn small kind="secondary" title={t(lang, 'pgNewPosts')} onPress={load} style={{ alignSelf: 'center', marginBottom: 10 }} />}
      {!!error && !items && <ErrorState lang={lang} message={error} onRetry={load} />}
      {items && items.length === 0 && (
        <EmptyBlock icon="star" title={t(lang, 'pgFeedEmpty')} sub={t(lang, 'pgFeedEmptySub')}><Btn title={t(lang, 'pgFindGyms')} onPress={() => nav.navigate('Tabs', { screen: 'Home' })} /></EmptyBlock>
      )}
      <Suggestions lang={lang} items={suggest} onOpen={(h) => nav.navigate('Page', { handle: h })} onFollowed={load} />
      <View>{(items ?? []).map((p) => <PostCard key={p.id} post={p} withAuthor onOpenAuthor={(h) => nav.navigate('Page', { handle: h })} />)}</View>
      {!!next && <Btn kind="secondary" title={t(lang, 'pgMore')} onPress={more} />}
    </Screen>
  );
}
