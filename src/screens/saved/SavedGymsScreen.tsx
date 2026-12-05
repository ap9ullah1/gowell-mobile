import React from 'react';
import { Btn, EmptyBlock, GymCard, Screen, TopBar } from '../../design';
import { t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { useSaved } from '../../features/saved/useSaved';

/** The gyms the member saved, newest first. */
export function SavedGymsScreen() {
  const { lang, me, gyms, refreshGyms, refreshMe } = useApp();
  const nav = useNav();
  const saved = useSaved();
  if (!me) return null;
  const list = saved.ids.map((id) => gyms.find((g) => g.id === id)).filter(Boolean) as any[];
  return (
    <Screen
      header={<TopBar lang={lang} title={t(lang, 'svTitle')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />}
      onRefresh={async () => {
        await Promise.all([refreshGyms(), refreshMe()]);
      }}
    >
      {list.map((g) => (
        <GymCard
          key={g.id}
          gym={g}
          me={me}
          lang={lang}
          saved={saved.has(g.id)}
          onToggleSave={() => saved.toggle(g.id)}
          onPress={() => nav.navigate('Gym', { id: g.id })}
        />
      ))}
      {!list.length && (
        <EmptyBlock icon="heart" title={t(lang, 'svEmpty')} sub={t(lang, 'svEmptySub')}>
          <Btn small title={t(lang, 'findAGym')} onPress={() => nav.popTo('Tabs', { screen: 'Home' })} />
        </EmptyBlock>
      )}
    </Screen>
  );
}
