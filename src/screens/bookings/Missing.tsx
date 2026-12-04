import React from 'react';
import { Btn, Screen } from '../../components';
import { EmptyBlock, TopBar } from '../../ui';
import { t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';

/** A link to a booking this account does not have. */
export function Missing() {
  const { lang } = useApp();
  const nav = useNav();
  const list = () => nav.popTo('Tabs', { screen: 'Bookings' });
  return (
    <Screen header={<TopBar lang={lang} onBack={list} />}>
      <EmptyBlock icon="cal" title={t(lang, 'noUpcoming')}>
        <Btn small title={t(lang, 'tBookings')} onPress={list} />
      </EmptyBlock>
    </Screen>
  );
}
