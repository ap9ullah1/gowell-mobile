import React from 'react';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { Btn, C, Card, ErrorState, Field, Loading, Screen, T, Badge, TopBar } from '../../design';
import { t } from '../../i18n';
import { useApp } from '../../store';
import { useNav, type RootRoutes } from '../../navigation/types';
import { ago } from '../../format';
import { tone } from '../../features/support/constants';
import { useTickets } from '../../features/support/useTickets';
import { useReply } from '../../features/support/useReply';

/* ================= One ticket and its replies ================= */
export function TicketScreen() {
  const { id } = useRoute<RouteProp<RootRoutes, 'Ticket'>>().params;
  const { lang } = useApp();
  const nav = useNav();
  const { tickets, error, load } = useTickets();
  const { reply, setReply, err, busy, send } = useReply(id, load);
  const ticket = tickets?.find((x) => x.id === id);
  const header = (
    <TopBar lang={lang} title={`${t(lang, 'tkNo')} ${id}`} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Support'))} />
  );

  if (!ticket) {
    return (
      <Screen header={header}>
        {error ? <ErrorState lang={lang} onRetry={load} message={error} /> : <Loading lang={lang} />}
      </Screen>
    );
  }

  return (
    <Screen header={header} onRefresh={load} footer={<Btn title={t(lang, 'spSend')} loading={busy} onPress={send} style={{ marginBottom: 0 }} />}>
      <Card>
        <T w="bold">{t(lang, `sp_${ticket.topic}`)}{ticket.bookingId ? ` · ⁦${ticket.bookingId}⁩` : ''}</T>
        <Badge tone={tone(ticket.status)}>{t(lang, `tks_${ticket.status}`)}</Badge>
      </Card>
      {(ticket.messages ?? []).map((m: any, i: number) => (
        <Card key={i} style={m.author === 'support' ? { backgroundColor: C.brandSoft } : undefined}>
          <T size={12} color={C.muted}>{`${t(lang, m.author === 'support' ? 'spTeam' : 'spYou')} · ${ago(m.at, lang)}`}</T>
          <T>{m.body}</T>
        </Card>
      ))}
      <Field label={t(lang, 'spReply')} value={reply} onChangeText={setReply} multiline maxLength={2000} capitalize="sentences" error={err} />
    </Screen>
  );
}
