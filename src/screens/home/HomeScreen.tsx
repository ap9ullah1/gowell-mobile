import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View, Pressable } from 'react-native';
import { theme } from '../../../shared/design/tokens.native.js';
import { Btn, C, ErrorState, F, Icon, Loading, R, Screen, T, dirInput } from '../../components';
import { EmptyBlock, GymCard, IconButton, Section, Strip, WalletPill } from '../../ui';
import { t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { companyLeft, isOpenNow, money, nm, visibleTo } from '../../format';

/** Home: greeting, search, company and wallet strips, filters and the gym list (web SCREENS.home). */
export function HomeScreen() {
  const { lang, me, config, gyms, gymsFailed, refreshGyms, refreshMe } = useApp();
  const nav = useNav();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');

  const area = (config?.areas ?? []).find((a: any) => a.id === me?.area)?.en;
  const list = useMemo(() => {
    if (!me) return [];
    const needle = q.trim().toLowerCase();
    return gyms
      .filter((g) => visibleTo(g, me.gender))
      .filter((g) => !needle || `${g.ar} ${g.en} ${g.area.ar} ${g.area.en}`.toLowerCase().includes(needle))
      .filter(
        (g) =>
          filter === 'all' ||
          (filter === 'open' && isOpenNow(g)) ||
          (filter === 'offers' && g.offer) ||
          (filter === 'mixed' && g.type === 'mixed') ||
          (filter === 'women' && (g.type === 'women' || g.womenHours)) ||
          (filter === 'men' && g.type === 'men'),
      )
      .sort((a, b) => Number(a.area.en !== area) - Number(b.area.en !== area) || (a.km ?? 0) - (b.km ?? 0));
  }, [gyms, q, filter, me, area]);

  if (!me) return null;
  const filters = ['all', 'open', 'offers', 'mixed', me.gender === 'female' ? 'women' : 'men'];
  const unread = (me.notifs ?? []).some((n: any) => !n.read);
  const hour = new Date().getHours();
  const co = me.company;

  const header = (
    <View style={s.hello}>
      <View style={{ flex: 1 }}>
        <T color={C.muted} size={13}>{t(lang, hour < 12 ? 'hello' : 'helloE')}</T>
        <T w="bold" size={19} lines={1}>{me.name.split(' ')[0]}</T>
      </View>
      <IconButton icon="bell" label={t(lang, 'nTitle')} dot={unread} onPress={() => nav.navigate('Notifications')} />
    </View>
  );

  return (
    <Screen
      tab
      header={header}
      onRefresh={async () => {
        await Promise.all([refreshGyms(), refreshMe()]);
      }}
    >
      <View style={s.search}>
        <Icon name="search" size={19} color={C.muted} />
        <TextInput
          style={[s.searchInput, dirInput()]}
          value={q}
          onChangeText={setQ}
          placeholder={t(lang, 'findGym')}
          placeholderTextColor={C.muted}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel={t(lang, 'findGym')}
        />
      </View>
      {!!co && (
        <Strip icon="bld">{t(lang, 'coStrip', { co: nm(co, lang), share: co.share, left: companyLeft(me), cap: co.cap })}</Strip>
      )}
      <WalletPill
        label={t(lang, 'balance')}
        amount={money(me.wallet, lang)}
        action={t(lang, 'topUp')}
        onPress={() => nav.navigate('Tabs', { screen: 'Wallet' })}
        onAction={() => nav.navigate('Topup')}
      />
      <Strip icon="crown" tone={me.bundle ? 'brand' : 'plain'} onPress={() => nav.navigate('Plans')}>
        {me.bundle
          ? t(lang, 'bnLeftPct', { n: money(me.bundle.available, lang), pct: me.bundle.discountPct })
          : t(lang, 'plStripIndividual')}
      </Strip>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipsBar} contentContainerStyle={s.chips}>
        {filters.map((k) => (
          <Pressable
            key={k}
            style={[s.chip, filter === k && s.chipOn]}
            onPress={() => setFilter(k)}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === k }}
          >
            <T w="semibold" size={14} color={filter === k ? C.bg : C.ink}>
              {t(lang, `f${k[0].toUpperCase()}${k.slice(1)}`)}
            </T>
          </Pressable>
        ))}
      </ScrollView>

      {!gyms.length ? (
        gymsFailed ? <ErrorState lang={lang} onRetry={refreshGyms} /> : <Loading lang={lang} />
      ) : (
        <>
          <View style={s.resultsHead}>
            <Section>{t(lang, 'nearby')}</Section>
            <T size={13} color={C.muted}>{t(lang, 'results', { n: list.length })}</T>
          </View>
          {list.map((g) => (
            <GymCard key={g.id} gym={g} me={me} lang={lang} onPress={() => nav.navigate('Gym', { id: g.id })} />
          ))}
          {!list.length && (
            <EmptyBlock icon="search" title={t(lang, 'noResults')}>
              <Btn
                small
                kind="secondary"
                title={t(lang, 'clearFilters')}
                onPress={() => {
                  setQ('');
                  setFilter('all');
                }}
              />
            </EmptyBlock>
          )}
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  hello: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingTop: 4, paddingBottom: 12 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, marginBottom: 12 },
  searchInput: { flex: 1, minWidth: 0, fontFamily: F.regular, fontSize: 15, color: C.ink, padding: 0, height: theme.control.touchMin },
  chipsBar: { marginHorizontal: -18, marginTop: 4, flexGrow: 0 },
  chips: { paddingHorizontal: 18, gap: 8, paddingVertical: 2 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: R.pill, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  resultsHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: -6 },
});
