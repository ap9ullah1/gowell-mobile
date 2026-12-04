import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Btn, C, Card, Chips, Field, Icon, Screen, Seg, SelectField, T } from '../../components';
import { Badge, BrushChip, List, ListRow, Section, Sheet, TopBar, useToast } from '../../ui';
import { raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { companyLeft, initials, money, monthYear, nm } from '../../format';
import { phoneFor, validBirthday, validPassword } from '../../../shared/core/src/validate.js';
import { GEO_DATA } from '../../../shared/core/src/geo-data.js';
import { countryOptions, hasRegions, regionOptions } from '../../geo';

import { s } from './styles';
/* ================= Profile (web SCREENS.profile) ================= */
export function ProfileScreen() {
  const { lang, setLang, me, signOut, refreshMe } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [dialog, setDialog] = useState<'' | 'leave' | 'delete'>('');
  const [busy, setBusy] = useState(false);

  if (!me) return null;
  const co = me.company;

  const leave = async () => {
    setBusy(true);
    try {
      await raw('POST', '/company/leave', {});
      setDialog('');
      await refreshMe();
    } catch (e) {
      setDialog('');
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await raw('DELETE', '/me', { confirm: true });
      setDialog('');
      toast(t(lang, 'prDeleted'));
      await signOut();
    } catch (e) {
      setDialog('');
      toast(errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen tab header={<TopBar lang={lang} title={t(lang, 'prTitle')} />} onRefresh={refreshMe}>
      <View style={s.who}>
        <View style={s.avatar}>
          <T w="bold" size={22} color={C.bg}>{initials(me.name)}</T>
        </View>
        <View style={{ flex: 1 }}>
          <T w="bold" size={18}>{me.name}</T>
          <T size={13} color={C.muted}>{`⁦${me.email}⁩`}</T>
          <T size={13} color={C.muted}>{t(lang, 'prMember', { d: monthYear(me.created, lang) })}</T>
        </View>
      </View>
      <List>
        <ListRow
          icon="user"
          chevron
          title={t(lang, 'prDetails')}
          sub={[me.name, t(lang, me.gender || 'optional'), me.phone && `⁦${me.phone}⁩`].filter(Boolean).join(' · ')}
          onPress={() => nav.navigate('EditProfile')}
        />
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
        <ListRow icon="bell" chevron title={t(lang, 'prNotifs')} onPress={() => nav.navigate('Notifications')} />
        <ListRow
          icon="crown"
          chevron
          title={t(lang, 'plTitle')}
          sub={me.bundle ? t(lang, 'bnLeftPct', { n: money(me.bundle.available, lang), pct: me.bundle.discountPct }) : t(lang, 'plStripIndividual')}
          onPress={() => nav.navigate('Plans')}
        />
        <ListRow
          icon="globe"
          title={t(lang, 'prLang')}
          sub={lang === 'ar' ? 'العربية' : 'English'}
          right={<Badge tone="brand">{t(lang, 'langSwitch')}</Badge>}
          onPress={() => setLang(lang === 'ar' ? 'en' : 'ar')}
        />
      </List>
      <Card>
        <View style={s.inline}>
          <Icon name="shield" size={18} color={C.brand} />
          <T w="bold">{t(lang, 'prPrivacy')}</T>
        </View>
        <T size={13} color={C.muted}>{t(lang, 'prPrivacyTxt')}</T>
      </Card>
      <List>
        <ListRow icon="help" chevron title={t(lang, 'prHelp')} onPress={() => nav.navigate('Support')} />
        <ListRow icon="out" title={t(lang, 'prLogout')} onPress={signOut} />
        <ListRow icon="trash" danger title={t(lang, 'prDelete')} onPress={() => setDialog('delete')} />
      </List>

      <Sheet visible={dialog === 'leave'} title={t(lang, 'leaveQ', { co: nm(co, lang) })} onClose={() => setDialog('')}>
        <T color={C.muted} style={{ marginBottom: 12 }}>{t(lang, 'leaveTxt')}</T>
        <Btn kind="danger" title={t(lang, 'prLeave')} loading={busy} onPress={leave} />
        <Btn kind="ghost" title={t(lang, 'cancel')} onPress={() => setDialog('')} />
      </Sheet>
      <Sheet visible={dialog === 'delete'} title={t(lang, 'prDeleteQ')} onClose={() => setDialog('')}>
        <T color={C.muted} style={{ marginBottom: 12 }}>{t(lang, 'prDeleteTxt', { n: money(me.wallet, lang) })}</T>
        <Btn kind="danger" title={t(lang, 'prDelete')} loading={busy} onPress={remove} />
        <Btn kind="ghost" title={t(lang, 'cancel')} onPress={() => setDialog('')} />
      </Sheet>
    </Screen>
  );
}
