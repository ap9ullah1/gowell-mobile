import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { TextInput } from '../../design/text';
import { Avatar, C, Icon, T, dirInput, useToast } from '../../design';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { ago, autoDir } from '../../format';
import { insertMention, mentionQuery, wholeDelete } from './mention';
import type { CommentBase, CommentView } from '../../../shared/api/src/index.js';

/** The comment thread, the way Instagram draws it: a face, the name and text together, the time with Reply, a heart on the side, and replies under their comment.
 *  Same data and same look as the website. The server decides every count, who may reply, and what is hidden. */
/** The comment text with each @handle in the brand colour. */
const withMentions = (text: string) =>
  text.split(/(@[a-z0-9_.]{3,20})/gi).map((part, i) =>
    part.startsWith('@') ? <T key={i} size={14} w="bold" color={C.brand}>{part}</T> : part);

export function Comments({ postId, onCount }: { postId: string; onCount: (d: number) => void }) {
  const { lang } = useApp();
  const toast = useToast();
  const [rows, setRows] = useState<CommentView[] | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [next, setNext] = useState<number | null>(null);
  const [cursor, setCursor] = useState(0);
  const [people, setPeople] = useState<{ handle: string; displayName: string }[]>([]);
  const picked = useRef(new Set<string>());
  const query = mentionQuery(text, cursor);

  useEffect(() => {
    if (!query) return; /* the list is only drawn while something is being typed after "@" */
    let live = true;
    const timer = setTimeout(() => { client.mentionSuggest(query).then((r) => { if (live) setPeople(r.items); }).catch(() => { if (live) setPeople([]); }); }, 150);
    return () => { live = false; clearTimeout(timer); };
  }, [query]);

  const type = (value: string) => {
    const next = wholeDelete(text, value, picked.current);
    setText(next);
    setCursor((c) => (next === value ? Math.max(0, c + value.length - text.length) : next.length));
  };
  const pick = (handle: string) => {
    const r = insertMention(text, cursor, handle);
    picked.current.add(handle.toLowerCase());
    setText(r.text); setCursor(r.cursor); setPeople([]);
  };

  useEffect(() => {
    let live = true;
    client.postComments(postId).then((r) => { if (live) { setRows(r.items); setNext(r.next); } }).catch((e) => { if (live) { toast(errText(lang, e)); setRows([]); } });
    return () => { live = false; };
  }, [postId, lang, toast]);

  const more = async () => {
    if (!next) return;
    try {
      const r = await client.postComments(postId, next);
      setRows((x) => (x ?? []).concat(r.items.filter((c) => !(x ?? []).some((y) => y.id === c.id))));
      setNext(r.next);
    } catch (e) { toast(errText(lang, e)); }
  };
  const patch = (id: string, fn: (c: CommentBase) => CommentBase) =>
    setRows((x) => (x ?? []).map((c) => (c.id === id ? { ...c, ...fn(c) } : { ...c, replies: c.replies.map((r) => (r.id === id ? fn(r) : r)) })));
  const like = async (c: CommentBase) => {
    const was = c.liked;
    patch(c.id, (x) => ({ ...x, liked: !was, likes: x.likes + (was ? -1 : 1) }));
    try { const r = await (was ? client.unlikeComment(c.id) : client.likeComment(c.id)); patch(c.id, (x) => ({ ...x, liked: r.liked, likes: r.likes })); }
    catch (e) { patch(c.id, (x) => ({ ...x, liked: was, likes: x.likes + (was ? 1 : -1) })); toast(errText(lang, e)); }
  };
  /** Deleting cannot be undone, so it asks, and says when the replies under a comment go with it. */
  const remove = (c: CommentBase) => {
    const replies = (rows ?? []).find((r) => r.id === c.id)?.replies.length ?? 0;
    Alert.alert(t(lang, 'pgDelQ'), replies ? t(lang, 'pgDelReplies') : undefined, [
      { text: t(lang, 'keep'), style: 'cancel' },
      { text: t(lang, 'pgDelete'), style: 'destructive', onPress: async () => {
        try {
          await client.deleteComment(c.id);
          setRows((x) => (x ?? []).filter((r) => r.id !== c.id).map((r) => ({ ...r, replies: r.replies.filter((y) => y.id !== c.id) })));
          if (replyTo?.id === c.id) setReplyTo(null);
          onCount(-(1 + replies));
        } catch (e) { toast(errText(lang, e)); }
      } },
    ]);
  };
  const send = async () => {
    const v = text.trim(); if (!v || busy) return;
    setBusy(true);
    try {
      const r = await client.addComment(postId, { body: v, ...(replyTo ? { parentId: replyTo.id } : {}) });
      if (r.comment.held) { setText(''); setReplyTo(null); toast(t(lang, 'pgHeld')); setBusy(false); return; }
      setRows((x) => {
        const list = x ?? [];
        return replyTo ? list.map((c) => (c.id === replyTo.id ? { ...c, replies: c.replies.concat(r.comment) } : c)) : list.concat(r.comment);
      });
      if (replyTo) setOpen((o) => ({ ...o, [replyTo.id]: true }));
      setText(''); setReplyTo(null); onCount(1);
    } catch (e: any) { toast(e?.code === 'comments_off' ? t(lang, 'pgCommentsOff') : errText(lang, e)); }
    setBusy(false);
  };

  const row = (c: CommentBase, top: CommentView | null) => (
    <View key={c.id} style={[s.row, top && s.reply]}>
      <Avatar src={c.avatar} name={c.name} size={top ? 26 : 34} />
      <View style={s.body}>
        <T size={14} style={autoDir(c.body)}><T w="bold" size={14}>{c.name} </T>{withMentions(c.body)}</T>
        <View style={s.meta}>
          <T size={12} color={C.muted}>{ago(c.at, lang)}</T>
          <Pressable onPress={() => setReplyTo({ id: (top ?? (c as CommentView)).id, name: c.name })} accessibilityRole="button">
            <T w="bold" size={12} color={C.muted}>{t(lang, 'pgReply')}</T>
          </Pressable>
          {c.mine && (
            <Pressable onPress={() => remove(c)} accessibilityRole="button">
              <T w="bold" size={12} color={C.muted}>{t(lang, 'pgDelete')}</T>
            </Pressable>
          )}
        </View>
        {!top && (c as CommentView).replies.length > 0 && (
          <>
            <Pressable style={s.more} onPress={() => setOpen((o) => ({ ...o, [c.id]: !o[c.id] }))} accessibilityRole="button">
              <View style={s.moreLine} />
              <T w="bold" size={12} color={C.muted}>
                {open[c.id] ? t(lang, 'pgHideReplies') : (c as CommentView).replies.length === 1 ? t(lang, 'pgViewReply') : t(lang, 'pgViewReplies', { n: (c as CommentView).replies.length })}
              </T>
            </Pressable>
            {open[c.id] && (c as CommentView).replies.map((r) => row(r, c as CommentView))}
          </>
        )}
      </View>
      <Pressable style={s.like} onPress={() => like(c)} accessibilityRole="button" accessibilityState={{ selected: c.liked }}>
        <Icon name={c.liked ? 'heartOn' : 'heart'} size={16} color={c.liked ? C.wish : C.muted} />
        {c.likes > 0 && <T size={11} color={c.liked ? C.wish : C.muted}>{c.likes}</T>}
      </Pressable>
    </View>
  );

  return (
    <View style={s.wrap}>
      {rows && rows.length === 0 && <T size={13} color={C.muted}>{t(lang, 'pgNoComments')}</T>}
      {(rows ?? []).map((c) => row(c, null))}
      {!!next && (
        <Pressable onPress={more} accessibilityRole="button">
          <T w="bold" size={13} color={C.muted}>{t(lang, 'pgMoreComments')}</T>
        </Pressable>
      )}
      {!!replyTo && (
        <View style={s.chip}>
          <T size={13} color={C.muted} style={{ flex: 1 }}>{t(lang, 'pgReplyingTo', { n: replyTo.name })}</T>
          <Pressable onPress={() => setReplyTo(null)} accessibilityRole="button" hitSlop={10}><Icon name="x" size={14} color={C.muted} /></Pressable>
        </View>
      )}
      {people.length > 0 && query !== null && (
        <View style={s.suggest}>
          {people.map((p) => (
            <Pressable key={p.handle} onPress={() => pick(p.handle)} accessibilityRole="button" style={({ pressed }) => [s.person, pressed && { backgroundColor: C.brandSoft }]}>
              <Avatar src="" name={p.displayName} size={28} />
              <T w="bold" size={14} style={{ flex: 1 }}>{p.displayName}</T>
              <T size={12} color={C.muted}>@{p.handle}</T>
            </Pressable>
          ))}
        </View>
      )}
      <View style={s.form}>
        <TextInput style={[s.input, dirInput()]} value={text} onChangeText={type} onSelectionChange={(e) => setCursor(e.nativeEvent.selection.end)} autoCorrect={query === null} placeholder={t(lang, 'pgAdd')} placeholderTextColor={C.muted} maxLength={500} />
        <Pressable onPress={send} disabled={busy || !text.trim()} accessibilityRole="button" style={{ opacity: busy || !text.trim() ? 0.45 : 1 }}>
          <T w="bold" size={14} color={C.accent}>{t(lang, 'pgPostBtn')}</T>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.surface2, gap: 12 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  reply: { marginTop: 12 },
  body: { flex: 1 },
  meta: { flexDirection: 'row', gap: 14, marginTop: 4 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  moreLine: { width: 22, height: 1, backgroundColor: C.line },
  like: { alignItems: 'center', gap: 1, padding: 4, minWidth: 26 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface },
  form: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: C.line, borderRadius: 999, backgroundColor: C.surface, paddingHorizontal: 14, paddingVertical: 4 },
  suggest: { borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: C.surface, overflow: 'hidden' },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, minHeight: 44 },
  input: { flex: 1, minHeight: 40, fontSize: 14, color: C.ink },
});
