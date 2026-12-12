import React from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Text } from '../../../design/text';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Banner, Btn, C, CheckRow, Chips, DateField, F, Field, Loading, Screen, Seg, SelectField, Sub, Title } from '../../../design';
import { t } from '../../../i18n';
import { useApp } from '../../../store';
import { useAuth } from '../../../features/auth/AuthProvider';
import type { AuthRoutes } from '../../../features/auth/types';
import { countryOptions, hasRegions, regionOptions } from '../../../geo';
import { API_BASE } from '../../../api';
import { GEO_DATA } from '../../../../shared/core/src/geo-data.js';
import { AuthTopBar, authStyles } from '../chrome';

/** Create an account. The lists (areas, goals, governorates) come from the server. */
export function SignupScreen() {
  const { lang, config } = useApp();
  const auth = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<AuthRoutes>>();
  const openLogin = () => {
    auth.clearFeedback();
    nav.navigate('Login');
  };

  if (!config) {
    return (
      <Screen>
        <AuthTopBar lang={lang} backTo="Welcome" />
        <Title>{t(lang, 'suTitle')}</Title>
        <Sub>{t(lang, 'suSub')}</Sub>
        {auth.cfgBusy ? (
          <Loading lang={lang} />
        ) : (
          <>
            <Banner tone="bad">{t(lang, 'err_network')}</Banner>
            {__DEV__ && <Text style={styles.hostLine}>{API_BASE}</Text>}
            {__DEV__ && auth.cfgFails > 1 && <Text style={styles.hostLine}>{auth.cfgFails} ×</Text>}
            <Btn title={t(lang, 'tuRetry')} kind="secondary" onPress={auth.retryConfig} loading={auth.cfgBusy} />
          </>
        )}
      </Screen>
    );
  }

  const areas = (config.areas ?? []).map((a: any) => ({
    id: a.id,
    label: lang === 'ar' ? a.ar : a.en,
    alt: `${a.en} ${a.ar}`,
  }));
  const goals = (config.goals ?? []).map((g: any) => ({ id: g.id, label: lang === 'ar' ? g.ar : g.en }));
  const governorates = (config.governorates ?? GEO_DATA.governorates).map((g: any) => ({
    id: g.id,
    label: lang === 'ar' ? g.ar : g.en,
    alt: `${g.en} ${g.ar}`,
  }));
  const regions = auth.country !== 'EG' && hasRegions(auth.country) ? regionOptions(auth.country, lang) : [];

  return (
    <Screen footer={<Btn title={t(lang, 'suBtn')} onPress={auth.signup} loading={auth.busy} />}>
      <AuthTopBar lang={lang} backTo="Welcome" />
      <Title>{t(lang, 'suTitle')}</Title>
      <Sub>{t(lang, 'suSub')}</Sub>
      {!!auth.formErr && <Banner tone="bad">{auth.formErr}</Banner>}
      <Field label={t(lang, 'fName')} value={auth.name} onChangeText={auth.setName} autoComplete="name" textContentType="name" error={auth.errs.name} />
      <Field
        label={t(lang, 'fEmail')}
        value={auth.email}
        onChangeText={auth.setEmail}
        keyboard="email-address"
        ltr
        autoComplete="email"
        textContentType="emailAddress"
        error={auth.errs.email}
      />
      <Field
        label={t(lang, 'fPhone')}
        value={auth.phone}
        onChangeText={auth.setPhone}
        keyboard="phone-pad"
        ltr
        placeholder={auth.country === 'EG' ? '01XXXXXXXXX' : '+44 7700 900123'}
        autoComplete="tel"
        textContentType="telephoneNumber"
        error={auth.errs.phone}
        hint={t(lang, 'phoneWhy')}
      />
      <Field
        label={t(lang, 'fPassword')}
        value={auth.pw}
        onChangeText={auth.setPw}
        secure
        ltr
        autoComplete="new-password"
        textContentType="newPassword"
        error={auth.errs.pw}
        hint={t(lang, 'fPwHint')}
      />
      <View style={authStyles.fieldGap}>
        <Text style={authStyles.label}>{t(lang, 'fGender')}</Text>
        <Seg
          options={[
            { id: 'female', label: t(lang, 'female') },
            { id: 'male', label: t(lang, 'male') },
          ]}
          value={auth.gender}
          onPick={auth.setGender}
        />
        {!!auth.errs.gender && <Text style={authStyles.errText}>{auth.errs.gender}</Text>}
        {!auth.errs.gender && <Text style={authStyles.hintText}>{t(lang, 'genderWhy')}</Text>}
      </View>
      <SelectField
        label={t(lang, 'fCountry')}
        value={auth.country}
        placeholder={t(lang, 'fCountry')}
        options={countryOptions(lang)}
        onPick={auth.pickCountry}
        error={auth.errs.country}
        hint={auth.showDetectedHint ? t(lang, 'cDetected') : undefined}
        lang={lang}
      />
      {auth.country === 'EG' && (
        <SelectField
          label={t(lang, 'fGov')}
          value={auth.gov}
          placeholder={t(lang, 'pickGov')}
          options={governorates}
          onPick={auth.pickGovernorate}
          error={auth.errs.gov}
          lang={lang}
        />
      )}
      {auth.country !== 'EG' && regions.length > 0 && (
        <SelectField
          label={`${t(lang, 'fRegion')} (${t(lang, 'optional')})`}
          value={auth.gov}
          placeholder={t(lang, 'pickRegion')}
          options={regions}
          onPick={auth.setGov}
          error={auth.errs.gov}
          lang={lang}
        />
      )}
      {auth.country === 'EG' && auth.gov === 'cairo' && (
        <SelectField
          label={t(lang, 'fArea')}
          value={auth.area}
          placeholder={t(lang, 'pickArea')}
          options={areas}
          onPick={auth.setArea}
          error={auth.errs.area}
          hint={t(lang, 'areaWhy')}
          lang={lang}
        />
      )}
      <View style={authStyles.fieldGap}>
        <Text style={authStyles.label}>{t(lang, 'fGoal')}</Text>
        <Chips options={goals} value={auth.goal} onPick={auth.setGoal} />
        {!!auth.errs.goal && <Text style={authStyles.errText}>{auth.errs.goal}</Text>}
      </View>
      <DateField
        label={t(lang, 'fBday')}
        value={auth.birthday}
        onChange={auth.setBirthday}
        lang={lang}
        minYear={new Date().getFullYear() - 100}
        maxYear={new Date().getFullYear() - 13}
        error={auth.errs.bday}
        hint={t(lang, 'bdayWhy')}
      />
      <CheckRow checked={auth.agree} onToggle={() => auth.setAgree(!auth.agree)} error={auth.errs.agree}>
        {t(lang, 'agreePre')}
        <Text style={authStyles.link} onPress={() => Linking.openURL(`${API_BASE}/${lang}/terms/`)}>{t(lang, 'agreeTerms')}</Text>
        {t(lang, 'agreeAnd')}
        <Text style={authStyles.link} onPress={() => Linking.openURL(`${API_BASE}/${lang}/privacy/`)}>{t(lang, 'agreePriv')}</Text>
      </CheckRow>
      <Text style={authStyles.centerSmall}>
        {t(lang, 'haveAcc')}{' '}
        <Text style={authStyles.link} onPress={openLogin}>
          {t(lang, 'loginLink')}
        </Text>
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hostLine: { fontFamily: F.regular, fontSize: 12, color: C.muted, textAlign: 'center', direction: 'ltr', marginBottom: 10 },
});
