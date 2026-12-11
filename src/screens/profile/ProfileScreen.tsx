import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Constants from 'expo-constants';
import { Avatar, Badge, Btn, C, Card, Icon, List, ListRow, PayOption, PhotoViewer, Screen, Section, Sheet, T, Toggle, TopBar } from '../../design';
import { t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { money, monthYear, nm } from '../../format';
import { useAccount } from '../../features/profile/useAccount';
import { usePhoto } from '../../features/profile/usePhoto';
import { useConsent } from '../../features/profile/useConsent';
import { useExport } from '../../features/profile/useExport';
import { useSaved } from '../../features/saved/useSaved';
import { profileStats } from '../../features/profile/stats';

import { s } from './styles';

type Open = '' | 'photo' | 'language' | 'logout';

/** Profile: who the member is, what they have done, and everything about the account. */
export function ProfileScreen() {
  const { lang, setLang, me, signOut, refreshMe } = useApp();
  const nav = useNav();
  const { dialog, setDialog, busy, leave, remove, left } = useAccount();
  const picture = usePhoto();
  const consent = useConsent();
  const copy = useExport();
  const saved = useSaved();
  const [open, setOpen] = useState<Open>('');
  const [viewing, setViewing] = useState(false);

  if (!me) return null;
  const co = me.company;
  const stats = profileStats(me);
  const version = Constants.expoConfig?.version;
  const close = () => setOpen('');
  const choose = (from: 'camera' | 'library') => {
    close();
    picture.pick(from);
  };

  return (
    <Screen tab header={<TopBar lang={lang} title={t(lang, 'prTitle')} onBack={() => nav.navigate('Tabs', { screen: 'Home' })} />} onRefresh={refreshMe}>
      <View style={s.head}>
        <View>
          <Avatar
            src={picture.photo}
            name={me.name}
            size={104}
            editable={picture.supported}
            label={t(lang, 'phTitle')}
            onPress={picture.supported ? () => setOpen('photo') : undefined}
          />
          {picture.busy && (
            <View style={s.uploading}>
              <ActivityIndicator color={C.bg} />
            </View>
          )}
        </View>
        <T w="bold" size={22} center style={s.name}>{me.name}</T>
        <T size={13} color={C.muted} center ltr>{me.email}</T>
        <T size={13} color={C.muted} center>{t(lang, 'prMember', { d: monthYear(me.created, lang) })}</T>
      </View>

      <Card style={s.stats}>
        {(
          [
            ['attended', 'statAttended'],
            ['upcoming', 'upcoming'],
            ['gyms', 'statGyms'],
          ] as const
        ).map(([k, label], i) => (
          <View key={k} style={[s.stat, i > 0 && s.statLine]}>
            <T w="bold" size={22} color={C.brand} center>{String(stats[k])}</T>
            <T size={12} color={C.muted} center>{t(lang, label)}</T>
          </View>
        ))}
      </Card>

      <Section first>{t(lang, 'prAccount')}</Section>
      <List>
        <ListRow
          icon="user"
          chevron
          title={t(lang, 'prDetails')}
          sub={[me.gender && t(lang, me.gender), me.phone && `⁦${me.phone}⁩`].filter(Boolean).join(' · ')}
          onPress={() => nav.navigate('EditProfile')}
        />
        <ListRow icon="heart" chevron title={t(lang, 'pgFeedRow')} sub={t(lang, 'pgFeedRowSub')} onPress={() => nav.navigate('Feed')} />
        <ListRow icon="lock" chevron title={t(lang, 'prPassword')} onPress={() => nav.navigate('Password')} />
        {saved.supported && <ListRow icon="phone" chevron title={t(lang, 'dvTitle')} onPress={() => nav.navigate('Devices')} />}
        {co ? (
          <ListRow
            icon="bld"
            title={t(lang, 'prCompany')}
            sub={`${nm(co, lang)} · ${co.share}%`}
            right={<T size={13} color={C.bad}>{t(lang, 'prLeave')}</T>}
            onPress={() => setDialog('leave')}
          />
        ) : (
          <ListRow icon="bld" chevron title={t(lang, 'prJoin')} onPress={() => nav.navigate('Company')} />
        )}
      </List>

      <Section>{t(lang, 'prActivity')}</Section>
      <List>
        <ListRow icon="cal" chevron title={t(lang, 'tBookings')} onPress={() => nav.navigate('Tabs', { screen: 'Bookings' })} />
        {saved.supported && (
          <ListRow
            icon="heart"
            chevron
            title={t(lang, 'svTitle')}
            right={saved.ids.length ? <Badge>{String(saved.ids.length)}</Badge> : undefined}
            onPress={() => nav.navigate('SavedGyms')}
          />
        )}
        <ListRow
          icon="wallet"
          chevron
          title={t(lang, 'tWallet')}
          sub={money(me.wallet, lang)}
          onPress={() => nav.navigate('Tabs', { screen: 'Wallet' })}
        />
        <ListRow
          icon="crown"
          chevron
          title={t(lang, 'plTitle')}
          sub={me.bundle ? t(lang, 'bnLeftPct', { n: money(me.bundle.available, lang), pct: me.bundle.discountPct }) : t(lang, 'plStripIndividual')}
          onPress={() => nav.navigate('Plans')}
        />
        <ListRow icon="user" chevron title={t(lang, 'ppT')} sub={t(lang, 'ppSub')} onPress={() => nav.navigate('People')} />
        <ListRow
          icon="bell"
          chevron
          title={t(lang, 'prNotifs')}
          right={stats.unread ? <Badge tone="warm">{String(stats.unread)}</Badge> : undefined}
          onPress={() => nav.navigate('Notifications')}
        />
        <ListRow icon="gear" chevron title={t(lang, 'ncSettings')} onPress={() => nav.navigate('NotificationSettings')} />
      </List>

      <Section>{t(lang, 'prPrefs')}</Section>
      <List>
        <ListRow icon="globe" chevron title={t(lang, 'prLang')} sub={lang === 'ar' ? 'العربية' : 'English'} onPress={() => setOpen('language')} />
        {consent.supported && (
          <ListRow
            icon="mail"
            title={t(lang, 'cnOffers')}
            sub={t(lang, 'cnOffersSub')}
            right={<Toggle value={consent.value} disabled={consent.busy} onChange={consent.set} label={t(lang, 'cnOffers')} />}
          />
        )}
      </List>

      <Section>{t(lang, 'prSupport')}</Section>
      <List>
        <ListRow icon="help" chevron title={t(lang, 'spFaq')} sub={t(lang, 'spMine')} onPress={() => nav.navigate('Support')} />
      </List>
      <Card>
        <View style={s.inline}>
          <Icon name="shield" size={18} color={C.brand} />
          <T w="bold">{t(lang, 'prPrivacy')}</T>
        </View>
        <T size={13} color={C.muted}>{t(lang, 'prPrivacyTxt')}</T>
      </Card>

      <List>
        {saved.supported && <ListRow icon="image" title={t(lang, 'exTitle')} sub={t(lang, 'exSub')} onPress={copy.busy ? undefined : copy.run} />}
        <ListRow icon="out" title={t(lang, 'prLogout')} onPress={() => setOpen('logout')} />
        <ListRow icon="trash" danger title={t(lang, 'prDelete')} onPress={() => setDialog('delete')} />
      </List>
      {!!version && <T size={12} color={C.muted} center>{t(lang, 'prVersion', { v: version })}</T>}

      <Sheet visible={open === 'photo'} title={t(lang, 'phTitle')} onClose={close}>
        <List>
          {!!picture.photo && (
            <ListRow
              icon="image"
              title={t(lang, 'phView')}
              onPress={() => {
                close();
                setTimeout(() => setViewing(true), 400);
              }}
            />
          )}
          <ListRow icon="camera" title={t(lang, 'phTake')} onPress={() => choose('camera')} />
          <ListRow icon="image" title={t(lang, 'phChoose')} onPress={() => choose('library')} />
          {!!picture.photo && (
            <ListRow
              icon="trash"
              danger
              title={t(lang, 'phRemove')}
              onPress={() => {
                close();
                picture.remove();
              }}
            />
          )}
        </List>
        <Btn kind="ghost" title={t(lang, 'cancel')} onPress={close} />
      </Sheet>
      <PhotoViewer photos={picture.photo ? [picture.photo] : []} label={me.name} visible={viewing && !!picture.photo} lang={lang} onClose={() => setViewing(false)} />
      <Sheet visible={picture.noCamera} title={t(lang, 'phTake')} onClose={picture.closeNoCamera}>
        <T color={C.muted} style={{ marginBottom: 12 }}>{t(lang, 'phNoCamera')}</T>
        <Btn title={t(lang, 'phSettings')} onPress={picture.openSettings} />
        <Btn kind="ghost" title={t(lang, 'cancel')} onPress={picture.closeNoCamera} />
      </Sheet>
      <Sheet visible={open === 'language'} title={t(lang, 'prLang')} onClose={close}>
        {(['ar', 'en'] as const).map((l) => (
          <PayOption
            key={l}
            title={l === 'ar' ? 'العربية' : 'English'}
            selected={lang === l}
            onPress={() => {
              close();
              if (l !== lang) setLang(l);
            }}
          />
        ))}
      </Sheet>
      <Sheet visible={open === 'logout'} title={t(lang, 'logoutQ')} onClose={close}>
        <Btn kind="danger" title={t(lang, 'prLogout')} onPress={signOut} />
        <Btn kind="ghost" title={t(lang, 'cancel')} onPress={close} />
      </Sheet>
      <Sheet visible={dialog === 'leave'} title={t(lang, 'leaveQ', { co: nm(co, lang) })} onClose={() => setDialog('')}>
        <T color={C.muted} style={{ marginBottom: 12 }}>{t(lang, 'leaveTxt')}</T>
        <Btn kind="danger" title={t(lang, 'prLeave')} loading={busy} onPress={leave} />
        <Btn kind="ghost" title={t(lang, 'cancel')} onPress={() => setDialog('')} />
      </Sheet>
      <Sheet visible={dialog === 'delete'} title={t(lang, 'prDeleteQ')} onClose={() => setDialog('')}>
        <T color={C.muted} style={{ marginBottom: 12 }}>{t(lang, 'prDeleteTxt', { n: money(me.wallet, lang) })}</T>
        <Btn kind="danger" title={t(lang, 'prDelete')} loading={busy} onPress={() => remove()} />
        <Btn kind="ghost" title={t(lang, 'cancel')} onPress={() => setDialog('')} />
      </Sheet>
      <Sheet visible={dialog === 'giveup'} title={t(lang, 'prDeleteQ')} onClose={() => setDialog('')}>
        <T color={C.muted} style={{ marginBottom: 12 }}>{t(lang, 'dlGive', { amount: String(left) })}</T>
        <Btn kind="danger" title={t(lang, 'dlGiveYes')} loading={busy} onPress={() => remove(true)} />
        <Btn kind="ghost" title={t(lang, 'cancel')} onPress={() => setDialog('')} />
      </Sheet>
    </Screen>
  );
}
