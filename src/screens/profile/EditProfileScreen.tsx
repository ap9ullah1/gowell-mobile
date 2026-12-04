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
/* ================= My details (web SCREENS["edit-profile"]) ================= */
const FIELD_MSG: Record<string, string> = { invalid_phone: 'ePhone', invalid_birthday: 'eBday', required: 'required' };

export function EditProfileScreen() {
  const { lang, me, setMe, config } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [f, setF] = useState(() => ({
    name: me?.name ?? '',
    phone: me?.phone ?? '',
    gender: me?.gender ?? '',
    country: me?.country || 'EG',
    gov: me?.governorate ?? '',
    area: me?.area && me.area !== 'other' ? me.area : '',
    goal: me?.goal ?? '',
    bday: me?.birthday ?? '',
    old: '',
    pw: '',
  }));
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));

  if (!me) return null;
  const goals = (config?.goals ?? []).map((g: any) => ({ id: g.id, label: nm(g, lang) }));
  const areas = (config?.areas ?? []).map((a: any) => ({ id: a.id, label: nm(a, lang), alt: `${a.en} ${a.ar}` }));
  const governorates = (config?.governorates ?? GEO_DATA.governorates).map((g: any) => ({ id: g.id, label: nm(g, lang), alt: `${g.en} ${g.ar}` }));
  const regions = f.country !== 'EG' && hasRegions(f.country) ? regionOptions(f.country, lang) : [];
  const cairo = f.country === 'EG' && f.gov === 'cairo';
  const back = () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs', { screen: 'Profile' }));

  const save = async () => {
    // Same checks as sign-up, on the phone first (the server runs them too).
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = t(lang, 'required');
    if (!phoneFor(f.country, f.phone)) e.phone = t(lang, 'ePhone');
    if (f.country === 'EG' && !f.gov) e.gov = t(lang, 'required');
    if (cairo && !f.area) e.area = t(lang, 'required');
    if (config?.goals?.length && !f.goal) e.goal = t(lang, 'required');
    if (!validBirthday(f.bday)) e.bday = t(lang, 'eBday');
    if ((f.pw || f.old) && !validPassword(f.pw)) e.pw = t(lang, 'ePw');
    if (f.pw && !f.old) e.old = t(lang, 'required');
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const r = await raw('PATCH', '/me', {
        name: f.name.trim(),
        gender: f.gender,
        phone: phoneFor(f.country, f.phone),
        country: f.country,
        governorate: f.gov,
        area: cairo ? f.area : '',
        goal: f.goal,
        birthday: f.bday,
      });
      setMe(r.me);
      if (f.pw || f.old) await raw('POST', '/me/password', { old: f.old, pw: f.pw });
      toast(t(lang, 'epSaved'));
      back();
    } catch (x) {
      const code = (x as { code?: string }).code;
      const fields = (x as { body?: { fields?: Record<string, string> } }).body?.fields;
      if (code === 'wrong_password') setErrs({ old: t(lang, 'epPwWrong') });
      else if (code === 'validation' && fields) {
        const alias: Record<string, string> = { birthday: 'bday', governorate: 'gov' };
        setErrs(Object.fromEntries(Object.entries(fields).map(([k, v]) => [alias[k] ?? k, t(lang, FIELD_MSG[v] ?? 'required')])));
      } else toast(errText(lang, x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      header={<TopBar lang={lang} onBack={back} title={t(lang, 'prDetails')} />}
      footer={<Btn title={t(lang, 'epSave')} loading={busy} onPress={save} style={{ marginBottom: 0 }} />}
    >
      <Field label={t(lang, 'fName')} value={f.name} onChangeText={(name) => set({ name })} capitalize="words" error={errs.name} />
      <Field label={t(lang, 'fEmail')} value={me.email} onChangeText={() => {}} editable={false} ltr hint={t(lang, 'epEmailNote')} />
      <Field
        label={t(lang, 'fPhone')}
        value={f.phone}
        onChangeText={(phone) => set({ phone })}
        keyboard="phone-pad"
        ltr
        placeholder={f.country === 'EG' ? '01XXXXXXXXX' : '+44 7700 900123'}
        hint={t(lang, 'phoneWhy')}
        error={errs.phone}
      />
      <T w="semibold" size={13} style={s.label}>{t(lang, 'fGender')}</T>
      <Seg
        options={[
          { id: 'female', label: t(lang, 'female') },
          { id: 'male', label: t(lang, 'male') },
        ]}
        value={f.gender}
        onPick={(gender) => set({ gender })}
      />
      <T size={12} color={C.muted} style={s.hint}>{t(lang, 'genderWhy')}</T>
      {f.gender !== me.gender && (me.bookings ?? []).some((b: any) => b.status === 'upcoming') && (
        <T size={13} color={C.bad} style={{ marginBottom: 12 }}>{t(lang, 'epGenderWarn')}</T>
      )}
      <SelectField
        label={t(lang, 'fCountry')}
        value={f.country}
        placeholder={t(lang, 'fCountry')}
        options={countryOptions(lang)}
        onPick={(country) => set({ country, gov: '', area: '' })}
        error={errs.country}
        lang={lang}
      />
      {f.country === 'EG' && (
        <SelectField
          label={t(lang, 'fGov')}
          value={f.gov}
          placeholder={t(lang, 'pickGov')}
          options={governorates}
          onPick={(gov) => set({ gov, area: gov === 'cairo' ? f.area : '' })}
          error={errs.gov}
          lang={lang}
        />
      )}
      {f.country !== 'EG' && regions.length > 0 && (
        <SelectField
          label={`${t(lang, 'fRegion')} (${t(lang, 'optional')})`}
          value={f.gov}
          placeholder={t(lang, 'pickRegion')}
          options={regions}
          onPick={(gov) => set({ gov })}
          error={errs.gov}
          lang={lang}
        />
      )}
      {cairo && (
        <SelectField
          label={t(lang, 'fArea')}
          value={f.area}
          placeholder={t(lang, 'pickArea')}
          options={areas}
          onPick={(area) => set({ area })}
          hint={t(lang, 'areaWhy')}
          error={errs.area}
          lang={lang}
        />
      )}
      {!!goals.length && (
        <>
          <T w="semibold" size={13} style={s.label}>{t(lang, 'fGoal')}</T>
          <Chips options={goals} value={f.goal} onPick={(goal) => set({ goal })} />
          {!!errs.goal && <T size={13} color={C.bad} style={s.hint}>{errs.goal}</T>}
        </>
      )}
      <Field
        label={`${t(lang, 'fBday')} (${t(lang, 'optional')})`}
        value={f.bday}
        onChangeText={(v) => {
          const d = v.replace(/\D/g, '').slice(0, 8);
          set({ bday: d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4, 6)}${d.length > 6 ? `-${d.slice(6)}` : ''}` : d });
        }}
        keyboard="numeric"
        placeholder="YYYY-MM-DD"
        ltr
        hint={t(lang, 'bdayWhy')}
        error={errs.bday}
      />
      <Section>{t(lang, 'epPwT')}</Section>
      <Field label={t(lang, 'epPwOld')} value={f.old} onChangeText={(old) => set({ old })} secure ltr autoComplete="current-password" error={errs.old} />
      <Field label={t(lang, 'fgPw')} value={f.pw} onChangeText={(pw) => set({ pw })} secure ltr autoComplete="new-password" hint={t(lang, 'epPwHint')} error={errs.pw} />
    </Screen>
  );
}
