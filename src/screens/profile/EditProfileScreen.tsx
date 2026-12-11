import React from 'react';
import { Btn, C, Chips, DateField, Field, Screen, Seg, SelectField, T, TopBar } from '../../design';
import { t } from '../../i18n';
import { countryOptions } from '../../geo';
import { useEditProfile } from '../../features/profile/useEditProfile';
import { s } from './styles';

/** My details (web edit-profile). */
export function EditProfileScreen() {
  const profile = useEditProfile();
  const { lang, me, f, set, errs, busy, save, back, goals, areas, governorates, regions, cairo } = profile;
  if (!me) return null;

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
      <DateField
        label={`${t(lang, 'fBday')} (${t(lang, 'optional')})`}
        value={f.bday}
        onChange={(bday) => set({ bday })}
        lang={lang}
        minYear={new Date().getFullYear() - 100}
        maxYear={new Date().getFullYear() - 13}
        hint={t(lang, 'bdayWhy')}
        error={errs.bday}
      />
    </Screen>
  );
}
