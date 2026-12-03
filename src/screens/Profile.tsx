import React, { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import { Btn, Card, Chips, Field, Row, Screen, Sub, Title } from '../components';
import { raw } from '../api';
import { errText, t } from '../i18n';
import { useApp } from '../store';

export function Profile() {
  const { lang, setLang, me, setMe, config, signOut } = useApp();
  const [name, setName] = useState(me?.name ?? '');
  const [phone, setPhone] = useState(me?.phone ?? '');
  const [goal, setGoal] = useState(me?.goal ?? '');
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    raw('GET', '/support/tickets')
      .then((r) => setTickets(r.tickets ?? []))
      .catch(() => {});
  }, []);

  if (!me) return null;
  const goals = (config?.goals ?? []).map((g: any) => ({ id: g.id, label: lang === 'ar' ? g.ar : g.en }));

  const saveProfile = async () => {
    setBusy(true);
    try {
      const r = await raw('PATCH', '/me', { name, phone, goal, gender: me.gender, area: me.area, birthday: me.birthday });
      setMe(r.me);
      Alert.alert('', t(lang, 'epSaved'));
    } catch (e) {
      Alert.alert('', errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const changePw = async () => {
    setBusy(true);
    try {
      await raw('POST', '/me/password', { old: oldPw, pw: newPw });
      setOldPw('');
      setNewPw('');
      Alert.alert('', t(lang, 'epSaved'));
    } catch (e) {
      Alert.alert('', errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const join = async () => {
    setBusy(true);
    try {
      const r = await raw('POST', '/company/join', { code: joinCode });
      if (r.me) setMe(r.me);
    } catch (e) {
      Alert.alert('', errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    setBusy(true);
    try {
      const r = await raw('POST', '/company/leave', {});
      if (r.me) setMe(r.me);
    } catch (e) {
      Alert.alert('', errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const sendTicket = async () => {
    setBusy(true);
    try {
      const r = await raw('POST', '/support/tickets', { topic: topic || 'general', message });
      setTickets([r.ticket, ...tickets]);
      setMessage('');
      setTopic('');
    } catch (e) {
      Alert.alert('', errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const del = () => {
    Alert.alert(t(lang, 'prDeleteQ'), t(lang, 'prDeleteTxt', { n: String(me.wallet ?? 0) }), [
      { text: t(lang, 'cancel'), style: 'cancel' },
      {
        text: t(lang, 'prDelete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await raw('DELETE', '/me', { confirm: true });
            await signOut();
          } catch (e) {
            Alert.alert('', errText(lang, e));
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <Title>{t(lang, 'prTitle')}</Title>
      <Card>
        <Row label={t(lang, 'fName')} value={me.name} />
        <Row label={t(lang, 'fEmail')} value={me.email} />
        {!!me.company && (
          <Row label={t(lang, 'prCompany')} value={lang === 'ar' ? me.company.ar : me.company.en} />
        )}
      </Card>

      <Sub>{t(lang, 'epSave')}</Sub>
      <Field label={t(lang, 'fName')} value={name} onChangeText={setName} />
      <Field label={t(lang, 'fPhone')} value={phone} onChangeText={setPhone} keyboard="phone-pad" />
      {!!goals.length && <Chips options={goals} value={goal} onPick={setGoal} />}
      <Btn title={t(lang, 'save')} onPress={saveProfile} loading={busy} />

      <Sub>{t(lang, 'prCompany')}</Sub>
      {me.company ? (
        <Btn title={t(lang, 'prLeave')} kind="danger" onPress={leave} loading={busy} />
      ) : (
        <>
          <Field label={t(lang, 'jCode')} value={joinCode} onChangeText={setJoinCode} />
          <Btn title={t(lang, 'prJoin')} kind="secondary" onPress={join} loading={busy} />
        </>
      )}

      <Sub>{t(lang, 'spNew')}</Sub>
      <Field label={t(lang, 'spPickTopic')} value={topic} onChangeText={setTopic} />
      <Field label={t(lang, 'spMsg')} value={message} onChangeText={setMessage} multiline />
      <Btn title={t(lang, 'spSend')} kind="secondary" onPress={sendTicket} loading={busy} />
      {tickets.map((tk: any) => (
        <Card key={tk.id}>
          <Text style={{ fontWeight: '700' }}>#{tk.id} · {tk.topic}</Text>
          {(tk.messages ?? []).map((m: any, i: number) => (
            <Text key={i}>
              {m.author}: {m.body}
            </Text>
          ))}
        </Card>
      ))}

      <Sub>{t(lang, 'epPwT')}</Sub>
      <Field label={t(lang, 'epPwOld')} value={oldPw} onChangeText={setOldPw} secure />
      <Field label={t(lang, 'fgPw')} value={newPw} onChangeText={setNewPw} secure />
      <Btn title={t(lang, 'save')} kind="secondary" onPress={changePw} loading={busy} />

      <Sub>{t(lang, 'prLang')}</Sub>
      <Chips
        options={[
          { id: 'ar', label: 'العربية' },
          { id: 'en', label: 'English' },
        ]}
        value={lang}
        onPick={(v) => setLang(v as 'ar' | 'en')}
      />

      <Btn title={t(lang, 'prLogout')} kind="secondary" onPress={signOut} />
      <Btn title={t(lang, 'prDelete')} kind="danger" onPress={del} />
    </Screen>
  );
}
