import React, { useCallback, useEffect, useState } from 'react';
import { EmptyBlock, List, ListRow, Screen, TopBar, useToast } from '../../design';
import { client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { nm, dateLabel } from '../../format';
import { useNav } from '../../navigation/types';

type Offer = { gym: { id: string; ar: string; en: string; area: { ar: string; en: string } }; kind: 'quiet' | 'welcome' | 'loyalty'; pct: number; nextDate?: string; visits?: number; period?: string; done?: number };

/** Every offer the member can use now, nearest first. The server decides who is eligible; shown inside the app, so no marketing consent is needed. */
export function OffersScreen() {
  const { lang } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [offers, setOffers] = useState<Offer[] | null>(null);

  const load = useCallback(async () => {
    try {
      setOffers(((await client.offers()) as { offers: Offer[] }).offers);
    } catch (e) {
      toast(errText(lang, e));
      setOffers([]);
    }
  }, [lang, toast]);
  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  const line = (o: Offer) =>
    o.kind === 'quiet'
      ? `${t(lang, 'ofQuiet', { pct: o.pct })}${o.nextDate ? ` · ${t(lang, 'ofQuietNext', { date: dateLabel(o.nextDate, lang) })}` : ''}`
      : o.kind === 'welcome'
        ? t(lang, 'ofWelcome', { pct: o.pct })
        : `${t(lang, 'ofLoyal', { pct: o.pct })} · ${t(lang, 'ofLoyalHow', { visits: o.visits ?? 0, per: t(lang, o.period === 'week' ? 'ofWeek' : 'ofMonth'), done: o.done ?? 0 })}`;

  return (
    <Screen
      header={<TopBar lang={lang} title={t(lang, 'ofT')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />}
      onRefresh={load}
    >
      {offers && offers.length > 0 ? (
        <List>
          {offers.map((o, i) => (
            <ListRow
              key={`${o.gym.id}-${o.kind}-${i}`}
              icon={o.kind === 'loyalty' ? 'gift' : 'tag'}
              title={nm(o.gym, lang)}
              sub={line(o)}
              chevron
              onPress={() => nav.navigate('Gym', { id: o.gym.id })}
            />
          ))}
        </List>
      ) : offers ? (
        <EmptyBlock icon="tag" title={t(lang, 'ofEmpty')} sub={t(lang, 'ofSub')} />
      ) : null}
    </Screen>
  );
}
