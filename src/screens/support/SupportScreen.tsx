import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { Btn, C, Chips, Field, Icon, Screen, T } from '../../components';
import { Badge, List, ListRow, Section, TopBar, useToast } from '../../ui';
import { raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav, type RootRoutes } from '../../navigation/types';
import { FAQ, TOPICS, tone } from './constants';
import { useTickets } from './useTickets';

/* ================= Help centre (web SCREENS.support) ================= */
export function SupportScreen() {
  const params = useRoute<RouteProp<RootRoutes, 'Support'>>().params;
  const startTopic = params?.topic;
  const booking = params?.booking;
  const { lang } = useApp();
  const nav = useNav();
  const toast = useToast();
  const { tickets, load } = useTickets();
  const [open, setOpen] = useState('');
  const [topic, setTopic] = useState(startTopic ?? '');
  const [about, setAbout] = useState(booking ?? '');
  const [message, setMessage] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!topic) return setErr(t(lang, 'spPickTopic'));
    if (message.trim().length < 5) return setErr(t(lang, 'spShort'));
    setBusy(true);
    setErr('');
    try {
      const r = await raw('POST', '/support/tickets', { topic, bookingId: about || undefined, message: message.trim() });
      setMessage('');
      setTopic('');
      setAbout('');
      toast(t(lang, 'spSent'));
      nav.navigate('Ticket', { id: r.ticket.id });
    } catch (e) {
      setErr((e as { code?: string }).code === 'message_too_short' ? t(lang, 'spShort') : errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      header={<TopBar lang={lang} title={t(lang, 'prHelp')} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />}
      onRefresh={load}
    >
      <Section first>{t(lang, 'spFaq')}</Section>
      <List>
        {FAQ.map((q) => (
          <Pressable key={q} style={s.faq} onPress={() => setOpen(open === q ? '' : q)} accessibilityRole="button" accessibilityState={{ expanded: open === q }}>
            <View style={s.faqHead}>
              <T w="bold" style={{ flex: 1 }}>{t(lang, q)}</T>
              <View style={open === q ? { transform: [{ rotate: '180deg' }] } : undefined}>
                <Icon name="chevD" size={16} color={C.muted} />
              </View>
            </View>
            {open === q && <T size={13} color={C.muted} style={{ marginTop: 8 }}>{t(lang, `${q}A`)}</T>}
          </Pressable>
        ))}
      </List>

      <Section>{t(lang, 'spNew')}</Section>
      <Chips options={TOPICS.map((k) => ({ id: k, label: t(lang, `sp_${k}`) }))} value={topic} onPick={setTopic} />
      {!!about && <T size={13} color={C.muted} style={{ marginBottom: 8 }}>{`${t(lang, 'spAbout')} ⁦${about}⁩`}</T>}
      <Field label={t(lang, 'spMsg')} value={message} onChangeText={setMessage} placeholder={t(lang, 'spMsgPh')} multiline maxLength={2000} capitalize="sentences" />
      {!!err && <T size={13} color={C.bad} style={{ marginBottom: 8 }}>{err}</T>}
      <Btn title={t(lang, 'spSend')} loading={busy} onPress={send} />

      {!!tickets?.length && (
        <>
          <Section>{t(lang, 'spMine')}</Section>
          <List>
            {tickets.map((x) => (
              <ListRow
                key={x.id}
                title={t(lang, `sp_${x.topic}`)}
                sub={String(x.messages?.[x.messages.length - 1]?.body ?? '').slice(0, 60)}
                right={<Badge tone={tone(x.status)}>{t(lang, `tks_${x.status}`)}</Badge>}
                onPress={() => nav.navigate('Ticket', { id: x.id })}
              />
            ))}
          </List>
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  faq: { paddingVertical: 14, paddingHorizontal: 16 },
  faqHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
