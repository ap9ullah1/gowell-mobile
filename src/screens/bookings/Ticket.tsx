import React from 'react';
import { View } from 'react-native';
import { C, T } from '../../components';
import { Badge, KV, Photo } from '../../ui';
import { t, type Lang } from '../../i18n';
import { dateLabel, entryWindows, money, nm, rng, winTxt } from '../../format';
import { s } from './styles';

/* ================= The ticket: shared by the confirmation and the pass ================= */
export function Ticket({ booking: b, gym: g, me, lang, children }: { booking: any; gym: any; me: any; lang: Lang; children?: React.ReactNode }) {
  const windows = entryWindows(g, me.gender, b.date);
  return (
    <View style={s.ticket}>
      <Photo src={g.photos?.[0]} label={nm(g, lang)} style={{ height: 120 }} />
      <View style={{ padding: 16 }}>
        <T w="bold" size={17}>{nm(g, lang)}</T>
        <T size={13} color={C.muted} style={{ marginBottom: 12 }}>{nm(g.area, lang)}</T>
        <KV label={t(lang, 'tkHolder')} value={(me.name || '').split(' ')[0]} />
        <KV label={t(lang, 'tkWhen')} value={dateLabel(b.date, lang)} />
        <KV label={t(lang, 'tkValid')} value={windows.length ? winTxt(windows, lang) : rng(b.opens, b.closes, lang)} />
        <KV label={t(lang, 'tkPaid')} value={money(b.you, lang)}>
          {!!b.co && !!me.company && <Badge tone="info">{t(lang, 'coLine', { co: nm(me.company, lang), share: me.company.share })}</Badge>}
        </KV>
        <KV label={t(lang, 'tkRef')} value={`⁦${b.id}⁩`} />
        {children}
      </View>
    </View>
  );
}
