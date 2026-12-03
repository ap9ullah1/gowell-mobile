import React, { useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { Btn, Card, Chips, Field, Screen, Sub, Title } from '../components';
import { client, raw } from '../api';
import { errText, t } from '../i18n';
import { useApp } from '../store';

type Mode = 'welcome' | 'login' | 'signup' | 'verify' | 'forgot' | 'reset';

export default function Auth() {
  const { lang, config, setMe, refreshGyms } = useApp();
  const [mode, setMode] = useState<Mode>('welcome');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('male');
  const [area, setArea] = useState('');
  const [goal, setGoal] = useState('');
  const [birthday, setBirthday] = useState('');
  const [agree, setAgree] = useState(false);
  const [code, setCode] = useState('');

  const fail = (e: unknown) => Alert.alert('', errText(lang, e));

  const afterAuth = async (r: any) => {
    if (r?.me) setMe(r.me);
    await refreshGyms().catch(() => {});
  };

  const doLogin = async () => {
    setBusy(true);
    try {
      const r = await client.login({ email, pw, kind: 'member', lang });
      if (r.kind !== 'member') {
        Alert.alert('', t(lang, 'err_not_for_you'));
        return;
      }
      await afterAuth(r);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const doSignup = async () => {
    if (!agree) {
      Alert.alert('', t(lang, 'eAgree'));
      return;
    }
    setBusy(true);
    try {
      await client.signup({
        name, email, pw, phone, gender, area, goal, birthday,
        agree: true, marketing: false, lang,
      });
      setMode('verify');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const doVerify = async () => {
    setBusy(true);
    try {
      const r = await client.verify({ email, code, lang });
      await afterAuth(r);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const doForgot = async () => {
    setBusy(true);
    try {
      await raw('POST', '/auth/forgot', { email, lang });
      setMode('reset');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const doReset = async () => {
    setBusy(true);
    try {
      await raw('POST', '/auth/reset', { email, code, pw, lang });
      setMode('login');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'welcome') {
    return (
      <Screen>
        <View style={{ alignItems: 'center', paddingTop: 36, gap: 10 }}>
          <Image source={require('../../assets/brand-mark.png')} style={{ width: 120, height: 120 }} />
          <Title>{t(lang, 'wTitle')}</Title>
          <Sub>{t(lang, 'wSub')}</Sub>
        </View>
        <Btn title={t(lang, 'wCreate')} onPress={() => setMode('signup')} />
        <Btn title={t(lang, 'wLogin')} kind="secondary" onPress={() => setMode('login')} />
      </Screen>
    );
  }

  if (mode === 'login') {
    return (
      <Screen>
        <Title>{t(lang, 'liTitle')}</Title>
        <Field label={t(lang, 'fEmail')} value={email} onChangeText={setEmail} keyboard="email-address" />
        <Field label={t(lang, 'fPassword')} value={pw} onChangeText={setPw} secure />
        <Btn title={t(lang, 'wLogin')} onPress={doLogin} loading={busy} />
        <Btn title={t(lang, 'fgTitle')} kind="ghost" onPress={() => setMode('forgot')} />
        <Btn title={t(lang, 'back')} kind="ghost" onPress={() => setMode('welcome')} />
      </Screen>
    );
  }

  if (mode === 'signup') {
    const areas = (config?.areas ?? []).map((a: any) => ({ id: a.id, label: lang === 'ar' ? a.ar : a.en }));
    const goals = (config?.goals ?? []).map((g: any) => ({ id: g.id, label: lang === 'ar' ? g.ar : g.en }));
    return (
      <Screen>
        <Title>{t(lang, 'suTitle')}</Title>
        <Sub>{t(lang, 'suSub')}</Sub>
        <Field label={t(lang, 'fName')} value={name} onChangeText={setName} />
        <Field label={t(lang, 'fEmail')} value={email} onChangeText={setEmail} keyboard="email-address" />
        <Field label={t(lang, 'fPhone')} value={phone} onChangeText={setPhone} keyboard="phone-pad" />
        <Field label={t(lang, 'fPassword')} value={pw} onChangeText={setPw} secure placeholder={t(lang, 'fPwHint')} />
        <Text>{t(lang, 'fGender')}</Text>
        <Chips
          options={[
            { id: 'male', label: t(lang, 'male') },
            { id: 'female', label: t(lang, 'female') },
          ]}
          value={gender}
          onPick={setGender}
        />
        {!!areas.length && (
          <>
            <Text>{t(lang, 'fArea')}</Text>
            <Chips options={areas} value={area} onPick={setArea} />
          </>
        )}
        {!!goals.length && (
          <>
            <Text>{t(lang, 'fGoal')}</Text>
            <Chips options={goals} value={goal} onPick={setGoal} />
          </>
        )}
        <Field label={t(lang, 'fBday')} value={birthday} onChangeText={setBirthday} placeholder="YYYY-MM-DD" />
        <Card>
          <Text onPress={() => setAgree(!agree)}>
            {agree ? '☑' : '☐'} {t(lang, 'agree')}
          </Text>
        </Card>
        <Btn title={t(lang, 'vSendCode')} onPress={doSignup} loading={busy} />
        <Btn title={t(lang, 'back')} kind="ghost" onPress={() => setMode('welcome')} />
      </Screen>
    );
  }

  if (mode === 'verify') {
    return (
      <Screen>
        <Title>{t(lang, 'vTitle')}</Title>
        <Sub>{t(lang, 'vSub', { email })}</Sub>
        <Field label={t(lang, 'fgCode')} value={code} onChangeText={setCode} keyboard="numeric" />
        <Btn title={t(lang, 'continue')} onPress={doVerify} loading={busy} />
        <Btn
          title={t(lang, 'vResend')}
          kind="ghost"
          onPress={async () => {
            try {
              await raw('POST', '/auth/resend', { email, lang });
            } catch (e) {
              fail(e);
            }
          }}
        />
      </Screen>
    );
  }

  if (mode === 'forgot') {
    return (
      <Screen>
        <Title>{t(lang, 'fgTitle')}</Title>
        <Sub>{t(lang, 'fgSub')}</Sub>
        <Field label={t(lang, 'fEmail')} value={email} onChangeText={setEmail} keyboard="email-address" />
        <Btn title={t(lang, 'fgSend')} onPress={doForgot} loading={busy} />
        <Btn title={t(lang, 'back')} kind="ghost" onPress={() => setMode('login')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>{t(lang, 'fgTitle')}</Title>
      <Field label={t(lang, 'fgCode')} value={code} onChangeText={setCode} keyboard="numeric" />
      <Field label={t(lang, 'fPassword')} value={pw} onChangeText={setPw} secure />
      <Btn title={t(lang, 'save')} onPress={doReset} loading={busy} />
    </Screen>
  );
}
