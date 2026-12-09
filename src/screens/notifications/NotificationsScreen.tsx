import React from 'react';
import { View } from 'react-native';
import { Btn, CatChips, EmptyBlock, ErrorState, IconButton, Loading, NotifRow, Screen, Section, TopBar } from '../../design';
import { t } from '../../i18n';
import { useNav } from '../../navigation/types';
import { ago } from '../../format';
import { useInbox } from '../../features/notifications/useInbox';
import { openNotice } from '../../features/notifications/open';
import { categoriesFor } from '../../../shared/core/src/notifications.js';

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** The notification centre: by category, newest first, grouped Today / Earlier. Settings are behind the gear. */
export function NotificationsScreen() {
  const nav = useNav();
  const { lang, me, busy, textFor, act, stop, cat, setCat, items, next, unread, loaded, error, load, readAll } = useInbox();
  if (!me) return null;

  const chips = [{ id: '', label: t(lang, 'ncAll'), n: unread.total }, ...categoriesFor('member').map((c) => ({ id: c.id, label: t(lang, `ncat_${c.id}`), n: unread.byCat[c.id] || 0 }))];
  const cut = startOfToday();
  const groups = [
    { label: t(lang, 'ncToday'), rows: items.filter((n) => n.at >= cut) },
    { label: t(lang, 'ncEarlier'), rows: items.filter((n) => n.at < cut) },
  ].filter((g) => g.rows.length);

  const row = (n: any) => {
    const actionable = n.k === 'nInvite' && !me.company && !n.done && !n.declined;
    return (
      <NotifRow
        key={n.id}
        cat={n.cat}
        catLabel={n.cat ? t(lang, `ncat_${n.cat}`) : undefined}
        text={textFor(n)}
        time={ago(n.at, lang)}
        unread={!n.read}
        important={n.level === 'important'}
        onPress={actionable || n.k === 'nCampaign' ? undefined : () => openNotice(nav, n.open, n.v)}
      >
        {n.k === 'nTopupFailed' && (
          <Btn small kind="secondary" title={t(lang, 'tuRetry')} onPress={() => nav.navigate('Topup', { amount: Number(n.v?.n) || undefined })} style={{ marginTop: 8, marginBottom: 0 }} />
        )}
        {n.k === 'nCampaign' && (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <Btn small kind="secondary" title={t(lang, 'nCampStopGym')} loading={busy === `${n.id}:stop`} onPress={() => stop(n, false)} style={{ marginBottom: 0 }} />
            <Btn small kind="secondary" title={t(lang, 'nCampStopAll')} loading={busy === `${n.id}:stop`} onPress={() => stop(n, true)} style={{ marginBottom: 0 }} />
          </View>
        )}
        {actionable && (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <Btn small title={t(lang, 'nAccept')} loading={busy === `${n.id}:accept`} onPress={() => act(n, 'accept')} style={{ marginBottom: 0 }} />
            <Btn small kind="secondary" title={t(lang, 'nDecline')} loading={busy === `${n.id}:decline`} onPress={() => act(n, 'decline')} style={{ marginBottom: 0 }} />
          </View>
        )}
      </NotifRow>
    );
  };

  return (
    <Screen
      header={
        <View>
          <TopBar
            lang={lang}
            title={t(lang, 'nTitle')}
            onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))}
            right={
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {unread.total > 0 && <IconButton icon="check" label={t(lang, 'ncMarkAll')} onPress={readAll} />}
                <IconButton icon="gear" label={t(lang, 'ncSettings')} onPress={() => nav.navigate('NotificationSettings')} />
              </View>
            }
          />
          <CatChips options={chips} value={cat} onPick={setCat} />
        </View>
      }
      onRefresh={() => load(true)}
    >
      {!loaded ? (
        <Loading lang={lang} />
      ) : error && !items.length ? (
        <ErrorState lang={lang} onRetry={() => load(true)} />
      ) : items.length ? (
        <View>
          {groups.map((g, i) => (
            <View key={g.label}>
              <Section first={i === 0}>{g.label}</Section>
              <View style={{ marginHorizontal: -18 }}>{g.rows.map(row)}</View>
            </View>
          ))}
          {!!next && <Btn small kind="secondary" title={t(lang, 'ncMore')} onPress={() => load(false)} style={{ alignSelf: 'center', marginTop: 12 }} />}
        </View>
      ) : (
        <EmptyBlock icon="bell" title={t(lang, cat ? 'ncEmptyCat' : 'nEmpty')} sub={cat ? undefined : t(lang, 'nEmptySub')} />
      )}
    </Screen>
  );
}
