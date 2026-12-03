import React, { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Btn, Card, Chips, Empty, Field, GymPhoto, Loading, Screen, Sub, Title } from '../components';
import { client } from '../api';
import { errText, t } from '../i18n';
import { useApp } from '../store';
import { fmtEgp } from '../../shared/core/src/money.js';

export type Go = (route: any) => void;

export function gymName(g: any, lang: string) {
  return lang === 'ar' ? g.ar : g.en;
}
export function l10n(v: any, lang: string) {
  if (!v) return '';
  return lang === 'ar' ? (v.ar ?? v.en ?? '') : (v.en ?? v.ar ?? '');
}

export function Home({ go }: { go: Go }) {
  const { lang, gyms, config } = useApp();
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return gyms.filter((g) => {
      if (type !== 'all' && g.type !== type) return false;
      if (!needle) return true;
      return (
        g.ar.toLowerCase().includes(needle) ||
        g.en.toLowerCase().includes(needle) ||
        l10n(g.area, 'ar').includes(needle) ||
        l10n(g.area, 'en').toLowerCase().includes(needle)
      );
    });
  }, [gyms, q, type]);

  return (
    <Screen>
      <Title>{t(lang, 'findAGym')}</Title>
      <Field value={q} onChangeText={setQ} placeholder={t(lang, 'findGym')} />
      <Chips
        options={[
          { id: 'all', label: t(lang, 'fAll') },
          { id: 'mixed', label: t(lang, 'tMixed') },
          { id: 'men', label: t(lang, 'tMen') },
          { id: 'women', label: t(lang, 'tWomen') },
        ]}
        value={type}
        onPick={setType}
      />
      {!list.length && <Empty title={t(lang, 'findAGym')} sub={t(lang, 'tuTryOne')} />}
      {list.map((g) => (
        <Card key={g.id} onPress={() => go({ name: 'gym', id: g.id })}>
          <GymPhoto photo={g.photos?.[0]} />
          <Text style={{ fontSize: 17, fontWeight: '700' }}>{gymName(g, lang)}</Text>
          <Sub>
            {l10n(g.area, lang)} · ★ {g.rating} ({g.reviews})
          </Sub>
          <Text>
            {t(lang, 'from')} {fmtEgp(g.listMin, lang)} {t(lang, 'perSession')}
          </Text>
          {!!g.offer && <Text>{t(lang, 'offerTag', { pct: g.offer.pct })}</Text>}
        </Card>
      ))}
      {!!config?.facilities && <Sub>{t(lang, 'sessionNote')}</Sub>}
    </Screen>
  );
}

export function GymDetail({ id, go }: { id: string; go: Go }) {
  const { lang, me, setMe } = useApp();
  const [data, setData] = useState<any | null>(null);
  const [day, setDay] = useState<any | null>(null);
  const [pay, setPay] = useState<'wallet' | 'bundle'>('wallet');
  const [busy, setBusy] = useState(false);

  React.useEffect(() => {
    client
      .gymDays(id)
      .then((r) => {
        setData(r);
        const first = (r.days ?? []).find((d: any) => d.state === 'ok' && !d.mine);
        if (first) setDay(first);
      })
      .catch((e) => Alert.alert('', errText(lang, e)));
  }, [id, lang]);

  if (!data) return <Loading lang={lang} />;
  const g = data.gym;

  const book = async () => {
    if (!day) return;
    setBusy(true);
    try {
      const r = await client.book({ gym: id, date: day.date, pay });
      setMe(r.me);
      go({ name: 'pass', id: r.booking.id });
    } catch (e) {
      Alert.alert('', errText(lang, e));
    } finally {
      setBusy(false);
    }
  };

  const price = day ? (pay === 'bundle' ? day.bundle : day.price) : null;

  return (
    <Screen>
      <Btn title={t(lang, 'back')} kind="ghost" onPress={() => go({ name: 'home' })} />
      <GymPhoto photo={g.photos?.[0]} />
      <Title>{gymName(g, lang)}</Title>
      <Sub>
        {l10n(g.area, lang)} · {l10n(g.address, lang)}
      </Sub>
      <Sub>
        ★ {g.rating} · {t(lang, 'reviews', { n: g.reviews })}
      </Sub>
      {!!l10n(g.desc, lang) && <Text>{l10n(g.desc, lang)}</Text>}
      <Text style={{ fontWeight: '700' }}>{t(lang, 'upcoming')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(data.days ?? []).map((d: any) => (
          <DayChip key={d.date} d={d} lang={lang} on={day?.date === d.date} onPick={() => setDay(d)} />
        ))}
      </View>
      {!!day && day.state === 'ok' && !day.mine && (
        <Card>
          {!!day.bundle && (
            <Chips
              options={[
                { id: 'wallet', label: t(lang, 'payWallet') },
                { id: 'bundle', label: t(lang, 'payBundle') },
              ]}
              value={pay}
              onPick={(v) => setPay(v as 'wallet' | 'bundle')}
            />
          )}
          {!!price && (
            <>
              <Text>
                {t(lang, 'sessionPriceLine')}: {fmtEgp(price.base, lang)}
              </Text>
              {price.pct > 0 && (
                <Text>
                  −{price.pct}% → {fmtEgp(price.you, lang)}
                </Text>
              )}
              {price.co > 0 && me?.company && (
                <Text>
                  {t(lang, 'coLine', { co: lang === 'ar' ? me.company.ar : me.company.en, share: me.company.share })} ·{' '}
                  {fmtEgp(price.co, lang)}
                </Text>
              )}
              {!!day.cancelUntil && (
                <Sub>{t(lang, 'bkCancelBy', { when: new Date(day.cancelUntil).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB') })}</Sub>
              )}
              {!day.cancelUntil && <Sub>{t(lang, 'bkFinalBadge')}</Sub>}
            </>
          )}
          <Btn title={t(lang, 'bookBtn')} onPress={book} loading={busy} disabled={!price} />
        </Card>
      )}
      {!!day && day.mine && <Sub>{t(lang, 'slotMine')}</Sub>}
      {!!me?.bundle && (
        <Sub>
          {t(lang, 'payBundleSubPct', { pct: me.bundle.discountPct, n: fmtEgp(me.bundle.available, lang) })}
        </Sub>
      )}
    </Screen>
  );
}

function DayChip({ d, lang, on, onPick }: { d: any; lang: any; on: boolean; onPick: () => void }) {
  const date = new Date(`${d.date}T12:00:00`);
  const label = date.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const off = d.state !== 'ok' || d.mine;
  return (
    <Btn
      title={label}
      kind={on ? 'primary' : 'secondary'}
      disabled={off}
      onPress={onPick}
    />
  );
}
