import React, { useState } from 'react';
import { client } from '../../api';
import { errText, t, type Lang } from '../../i18n';
import { Btn, C, List, ListRow, T, useToast } from '../../design';
import { View } from 'react-native';
import type { Suggestion } from '../../../shared/api/src/index.js';

/** "Suggested for you": pages the server picked (GET discover), each with Follow. The server decides who and in what order. */
export function Suggestions({ lang, items, onOpen, onFollowed }: { lang: Lang; items: Suggestion[]; onOpen: (handle: string) => void; onFollowed?: () => void }) {
  const toast = useToast();
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState('');
  if (!items.length) return null;
  const follow = async (h: string) => {
    setBusy(h);
    try { await client.follow(h); setDone((d) => ({ ...d, [h]: true })); onFollowed?.(); }
    catch (e: any) { toast(e?.code === 'too_young' ? t(lang, 'pgSignInFollow') : errText(lang, e)); }
    setBusy('');
  };
  const why = { booked: 'pgSuggestBooked', saved: 'pgSuggestSaved', company: 'pgSuggestCompany', popular: 'pgSuggestPopular' } as const;
  return (
    <View style={{ gap: 10, marginTop: 18 }}>
      <View>
        <T w="semibold" size={16}>{t(lang, 'pgSuggestT')}</T>
        <T size={13} color={C.muted}>{t(lang, 'pgSuggestSub')}</T>
      </View>
      <List>
        {items.map((s) => (
          <ListRow
            key={s.page.handle}
            icon={s.page.kind === 'company' ? 'bld' : 'dumbbell'}
            title={s.page.name[lang] || s.page.name.en}
            sub={`${t(lang, why[s.reason])} · ${s.followers} ${t(lang, s.followers === 1 ? 'pgFollower' : 'pgFollowers')}`}
            onPress={() => onOpen(s.page.handle)}
            right={<Btn small kind={done[s.page.handle] ? 'secondary' : 'primary'} loading={busy === s.page.handle} title={t(lang, done[s.page.handle] ? 'pgFollowing' : 'pgFollow')} onPress={() => (done[s.page.handle] ? undefined : follow(s.page.handle))} />}
          />
        ))}
      </List>
    </View>
  );
}
