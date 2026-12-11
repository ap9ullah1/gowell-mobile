import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Avatar, C, Icon, T, useToast, Photo } from '../../design';
import { Comments } from './Comments';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { autoDir, nm, shortDay } from '../../format';
import type { PostView } from '../../../shared/api/src/index.js';

const REASONS = ['spam', 'harassment', 'nudity', 'violence', 'fake', 'privacy', 'other'];

/** One post by a gym or a company page: author line, text, photos, like, comments (inline) and report. The server decides every count and rule. */
export function PostCard({ post, withAuthor, onOpenAuthor }: { post: PostView; withAuthor?: boolean; onOpenAuthor?: (handle: string) => void }) {
  const { lang } = useApp();
  const toast = useToast();
  const nav = useNavigation<any>();
  const [liked, setLiked] = useState(!!post.liked);
  const [likes, setLikes] = useState(post.likes);
  const [count, setCount] = useState(post.comments);
  const [open, setOpen] = useState(false);
  const a = post.author;

  const like = async () => {
    const was = liked;
    setLiked(!was); setLikes((n) => n + (was ? -1 : 1));
    try { const r = await (was ? client.unlikePost(post.id) : client.likePost(post.id)); setLiked(r.liked); setLikes(r.likes); }
    catch (e) { setLiked(was); setLikes((n) => n + (was ? 1 : -1)); toast(errText(lang, e)); }
  };
  const toggle = () => setOpen((o) => !o);
  const report = () => Alert.alert(t(lang, 'pgReport'), undefined, [
    ...REASONS.map((r) => ({ text: t(lang, 'pgR_' + r), onPress: async () => { try { await client.report({ targetKind: 'post', targetId: post.id, reason: r }); toast(t(lang, 'pgReported')); } catch (e: any) { toast(e?.code === 'report_duplicate' ? t(lang, 'pgReported') : errText(lang, e)); } } })),
    { text: t(lang, 'back2'), style: 'cancel' as const },
  ]);

  return (
    <View style={s.card}>
      {withAuthor && (
        <Pressable style={s.head} onPress={() => onOpenAuthor?.(a.handle)} accessibilityRole="button">
          <Avatar src={a.logo} name={nm(a.name, lang)} size={40} />
          <View style={{ flex: 1 }}>
            <View style={s.nameRow}><T w="bold" size={15} lines={1}>{nm(a.name, lang)}</T>{a.verified && <Icon name="check" size={14} color={C.brand} strokeWidth={3} />}</View>
            <T size={12} color={C.muted}>{shortDay(post.at, lang)}</T>
          </View>
        </Pressable>
      )}
      {!!post.body && <T style={[s.body, autoDir(post.body)]}>{post.body}</T>}
      {post.tag && (
        <Pressable onPress={() => nav.navigate('Gym', { id: post.tag!.id })} accessibilityRole="link" style={({ pressed }) => [s.tag, pressed && { backgroundColor: C.brandSoft }]}>
          <T size={13} w="bold" color={C.brand}>{nm(post.tag.name, lang)}</T>
        </Pressable>
      )}
      {post.photos.length > 0 && (
        <View style={s.photos}>
          {post.photos.slice(0, 4).map((p, i) => (
            <Photo key={p + i} src={p} label={nm(a.name, lang)} style={[s.ph, post.photos.length === 1 ? s.phOne : s.phMany]} />
          ))}
        </View>
      )}
      <View style={s.bar}>
        <Pressable style={s.act} onPress={like} accessibilityRole="button" accessibilityState={{ selected: liked }}>
          <Icon name={liked ? 'heartOn' : 'heart'} size={20} color={liked ? C.wish : C.muted} />
          <T size={14} color={liked ? C.wish : C.muted}>{likes}</T>
        </Pressable>
        {post.commentsOn && (
          <Pressable style={s.act} onPress={toggle} accessibilityRole="button" accessibilityLabel={t(lang, 'pgComments')}>
            <Icon name="chat" size={20} color={C.muted} />
            <T size={14} color={C.muted}>{count}</T>
          </Pressable>
        )}
        <Pressable style={[s.act, { marginStart: 'auto' }]} onPress={report} accessibilityRole="button" accessibilityLabel={t(lang, 'pgReport')}>
          <T size={12} color={C.muted}>{t(lang, 'pgReport')}</T>
        </Pressable>
      </View>
      {open && <Comments postId={post.id} onCount={(d) => setCount((n) => Math.max(0, n + d))} />}
    </View>
  );
}
const s = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, marginBottom: 12, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  body: { paddingHorizontal: 14, paddingBottom: 12 },
  tag: { alignSelf: 'flex-start', marginHorizontal: 14, marginBottom: 12, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: C.brandSoft },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, backgroundColor: C.line },
  ph: { borderRadius: 0 },
  phOne: { width: '100%', height: 220 },
  phMany: { width: '49.7%', height: 150 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 4, borderTopWidth: 1, borderTopColor: C.line },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 10 },
});
