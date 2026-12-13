import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, C, Card, ErrorState, Icon, Loading, R, Screen, T, Badge, EmptyBlock, IconButton, Photo, Rating, Section, Strip, TopBar, gymTypeKey, patterns, Pager, PhotoViewer, SaveButton } from '../../design';
import { t, tList } from '../../i18n';
import { client } from '../../api';
import { linkIcon, linkTitle } from '../../features/pages/links';
import { useGymQuote } from '../../features/gym/useGymQuote';
import { useSaved } from '../../features/saved/useSaved';
import { useApp } from '../../store';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { useNav, type RootRoutes } from '../../navigation/types';
import {
  dateLabel, dayName, hoursOn, isOpenNow, loyaltyPct, loyaltyVisits, mapsUrl, money, nm, rng, todayKey, visibleTo,
} from '../../format';
import { addDaysKey } from '../../../shared/core/src/time.js';

/** Gym page (web SCREENS.gym): gallery, price, offer, loyalty, hours, facilities, address and cancellation. */
export function GymScreen() {
  const { id } = useRoute<RouteProp<RootRoutes, 'Gym'>>().params;
  const { lang, me, config, gyms, gymById, refreshGyms } = useApp();
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const g = gymById(id);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [viewing, setViewing] = useState(false);
  const saved = useSaved();
  const [scrolled, setScrolled] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const ok = !!g && !!me && visibleTo(g, me.gender);
  /* The member's own price comes from the server (first bookable day: discount, company share, package). */
  const mine = useGymQuote(id, ok, me?.bundle?.id, me?.company?.id);
  /* The gym's page (follow, posts) and the contact links this member may see; the server filters by audience. */
  const [page, setPage] = useState<{ handle: string; followers: number; posts: number } | null>(null);
  const [links, setLinks] = useState<{ id: number; type: string; label: string; href: string }[]>([]);
  useEffect(() => {
    let live = true;
    client.pageFor('gym', id).then((h) => live && setPage(h)).catch(() => {});
    client.gymLinks(id).then((r) => live && setLinks(r.links)).catch(() => {});
    return () => { live = false; };
  }, [id]);

  const load = useCallback(async () => {
    setLoadFailed(false);
    await refreshGyms().catch(() => setLoadFailed(true));
  }, [refreshGyms]);
  useEffect(() => {
    if (g) return;
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [g, load]);

  if (!g && gyms.length) {
    return (
      <Screen header={<TopBar lang={lang} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />}>
        <EmptyBlock icon="search" title={t(lang, 'noResults')} />
      </Screen>
    );
  }
  if (!g || !me) {
    return loadFailed ? <ErrorState lang={lang} onRetry={load} /> : <Loading lang={lang} />;
  }

  const name = nm(g, lang);
  const open = isOpenNow(g);
  const visits = loyaltyVisits(me, g);
  const loyal = loyaltyPct(me, g);
  const today = todayKey();
  const week = [0, 1, 2, 3, 4, 5, 6].map((i) => addDaysKey(today, i));
  const packages = (config?.membershipPlans ?? []).filter((p: any) => p.kind === 'package');
  const quote = mine ? mine.bundle || mine.price : null;
  const freeHours = config?.rules?.cancelFreeHours;
  const shown = [...new Set([g.cover, ...(g.photos || [])].filter((x): x is string => !!x))];
  const photos: string[] = shown.length ? shown : [''];
  const photoAt = Math.min(photoIndex, photos.length - 1);
  const real = photos.filter(Boolean);

  const footer = (
    <View style={patterns.footerRow}>
      <View>
        <T size={13} color={C.muted}>{quote ? `${t(lang, 'youPay')} · ${dateLabel(mine.date, lang)}` : t(lang, 'pricePerSession')}</T>
        <T w="bold" size={20}>{money(quote ? quote.you : g.price, lang)}</T>
      </View>
      <Btn
        style={s.footBtn}
        title={t(lang, ok ? 'bookBtn' : 'notForYou')}
        disabled={!ok}
        onPress={() => nav.navigate('Book', { id: g.id })}
      />
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <Screen bleed footer={footer} onScrollY={(y) => setScrolled(y > 300 - insets.top)}>
        <View style={s.gallery}>
          <Pager
            count={photos.length}
            index={photoAt}
            onIndex={setPhotoIndex}
            width={width}
            height={300}
            render={(i) => (
              <Pressable
                onPress={() => real.length && setViewing(true)}
                accessibilityRole="imagebutton"
                accessibilityLabel={t(lang, 'photoOpen')}
              >
                <Photo src={photos[i]} label={name} style={{ width, height: 300 }} />
              </Pressable>
            )}
          />
          {photos.length > 1 && (
            <View style={s.count}>
              <Badge tone="dark">{t(lang, 'photoOf', { i: photoAt + 1, n: photos.length })}</Badge>
            </View>
          )}
        </View>
        <View style={s.sheet}>
          <T w="bold" size={26}>{name}</T>
          <View style={s.meta}>
            <Rating value={g.rating} suffix={t(lang, 'reviews', { n: g.reviews })} />
            <View style={s.metaItem}>
              <Icon name="pin" size={14} color={C.muted} />
              <T size={13} color={C.muted}>{nm(g.area, lang)}{g.km != null ? ` · ${t(lang, 'km', { n: g.km })}` : ''}</T>
            </View>
          </View>
          <View style={s.badges}>
            <Badge tone="brand">{t(lang, gymTypeKey(g))}</Badge>
            <Badge tone={open ? 'ok' : 'bad'}>{t(lang, open ? 'openNow' : 'closed')}</Badge>
            {!!g.founded && <Badge tone="brand">{t(lang, 'sinceYear', { y: g.founded })}</Badge>}
          </View>
          {!!nm(g.desc, lang) && <T color={C.muted} style={{ marginBottom: 12 }}>{nm(g.desc, lang)}</T>}
          {links.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {links.map((l) => (
                <Btn key={l.id} small kind="secondary" icon={linkIcon(l.type)} title={linkTitle(l, lang)} onPress={() => Linking.openURL(l.href)} />
              ))}
            </View>
          )}
          {!!page && (
            <Card style={{ marginBottom: 12 }}>
              <Pressable onPress={() => nav.navigate('Page', { handle: page.handle })} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Icon name="heart" size={20} color={C.brand} />
                <View style={{ flex: 1 }}>
                  <T w="bold">{t(lang, 'pgViewPage')}</T>
                  <T size={13} color={C.muted}>{`${page.followers} ${t(lang, page.followers === 1 ? 'pgFollower' : 'pgFollowers')} · ${page.posts} ${t(lang, page.posts === 1 ? 'pgPost1' : 'pgPostsN')}`}</T>
                </View>
                <Icon name="chev" size={16} color={C.muted} />
              </Pressable>
            </Card>
          )}

          <Card>
            <View style={s.line}>
              <T color={C.muted}>{t(lang, 'pricePerSession')}</T>
              <T w="bold">{money(g.price, lang)}</T>
            </View>
            {!!mine?.bundle && (
              <View style={s.line}>
                <T color={C.muted}>{t(lang, 'withBundle')}</T>
                <T w="bold" size={22}>{money(mine.bundle.you, lang)}</T>
              </View>
            )}
            {/* One "you pay" only: with a package the package price above is it (as on the website). */}
            {!!mine && !mine.bundle && mine.price.you !== g.price && (
              <View style={s.line}>
                <T color={C.muted}>{`${t(lang, 'youPay')} · ${dateLabel(mine.date, lang)}`}</T>
                <T w="bold" size={22}>{money(mine.price.you, lang)}</T>
              </View>
            )}
            {!!packages.length && (
              <T w="bold" size={13} color={C.brand} onPress={() => nav.navigate('Plans')}>
                {`${t(lang, 'bundlePrices')} · ${packages.map((p: any) => `${nm(p, lang)} −${p.discountPct || 0}%`).join(' · ')}`}
              </T>
            )}
          </Card>

          {!!g.offer && (
            <View style={s.offer}>
              <Icon name="tag" size={22} color={C.warm} />
              <View style={{ flex: 1 }}>
                <T w="bold" color={C.warm}>
                  {t(lang, 'offerTitle', { pct: g.offer.pct, d: g.offer.days.map((x: number) => tList(lang, 'days')[x]).join(lang === 'ar' ? '، ' : ', ') })}
                </T>
                <T size={13} color={C.warm}>{t(lang, 'offerSub')}</T>
              </View>
            </View>
          )}

          {!!g.loyalty && (
            <Card>
              <View style={s.line}>
                <View style={[s.metaItem, { flex: 1 }]}>
                  <Icon name="gift" size={17} color={C.brand} />
                  <T w="bold" style={{ flexShrink: 1 }}>{t(lang, 'loyTitle', { pct: g.loyalty.pct })}</T>
                </View>
                <T size={13} color={C.muted}>{t(lang, 'loyProgress', { v: Math.min(visits, g.loyalty.visits), n: g.loyalty.visits })}</T>
              </View>
              <T size={13} color={C.muted}>
                {loyal ? t(lang, 'loyOn') : t(lang, g.loyalty.period === 'week' ? 'loySubW' : 'loySub', { n: g.loyalty.visits, pct: g.loyalty.pct })}
              </T>
              <View style={s.dots}>
                {Array.from({ length: g.loyalty.visits }, (_, i) => (
                  <View key={i} style={[s.dot, i < visits && { backgroundColor: C.brand }]} />
                ))}
              </View>
            </Card>
          )}

          {!!g.womenHours && <Strip icon="clock">{t(lang, 'womenNote', { r: rng(g.womenHours[0], g.womenHours[1], lang) })}</Strip>}

          <Section>{t(lang, 'hoursT')}</Section>
          <Card>
            {week.map((k, i) => {
              const [a, b] = hoursOn(g, k);
              const color = i === 0 ? C.brand : C.ink;
              return (
                <View key={k} style={s.line}>
                  <T size={14} w={i === 0 ? 'bold' : 'regular'} color={color}>{dayName(k, lang)}</T>
                  <T size={14} w={i === 0 ? 'bold' : 'regular'} color={color}>{b > a ? rng(a, b, lang) : t(lang, 'closedDay')}</T>
                </View>
              );
            })}
          </Card>

          {!!g.facilities?.length && !!config?.facilities && (
            <>
              <Section>{t(lang, 'facT')}</Section>
              <View style={s.facs}>
                {g.facilities.filter((k: string) => config.facilities[k]).map((k: string) => (
                  <View key={k} style={s.fac}>
                    <Icon name={config.facilities[k].icon} size={16} color={C.brand} />
                    <T w="semibold" size={13}>{nm(config.facilities[k], lang)}</T>
                  </View>
                ))}
              </View>
            </>
          )}

          <Section>{t(lang, 'locT')}</Section>
          <Pressable
            onPress={() => g.lat != null && Linking.openURL(mapsUrl(g))}
            disabled={g.lat == null}
            accessibilityRole="link"
          >
            <Card style={s.mapCard}>
              <View style={s.mapThumb}>
                <Icon name="pin" size={26} color={C.bad} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="bold">{nm(g.area, lang)}</T>
                <T size={13} color={C.muted}>{nm(g.address, lang)}</T>
                {g.lat != null && <T w="bold" size={13} color={C.brand}>{`${t(lang, 'directions')} ↗`}</T>}
              </View>
            </Card>
          </Pressable>

          {freeHours != null && (
            <>
              <Section>{t(lang, 'policyT')}</Section>
              <T size={13} color={C.muted}>{freeHours > 0 ? t(lang, 'policy', { h: freeHours }) : t(lang, 'policyNone')}</T>
            </>
          )}
        </View>
      </Screen>
      {saved.supported && (
        <View style={[s.save, { top: insets.top + 8 }]}>
          <SaveButton saved={saved.has(g.id)} lang={lang} onPress={() => saved.toggle(g.id)} />
        </View>
      )}
      <PhotoViewer
        photos={real}
        start={photoAt}
        label={name}
        visible={viewing}
        lang={lang}
        onClose={(i) => {
          setPhotoIndex(i);
          setViewing(false);
        }}
      />
      {scrolled && <View style={[s.statusCover, { height: insets.top }]} />}
      <View style={[s.back, { top: insets.top + 8 }]}>
        <IconButton floating icon="back" mirrored label={t(lang, 'back')} onPress={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs'))} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  gallery: { height: 300, backgroundColor: C.brandSoft },
  back: { position: 'absolute', start: 14 },
  save: { position: 'absolute', end: 14 },
  statusCover: { position: 'absolute', top: 0, start: 0, end: 0, backgroundColor: C.bg },
  count: { position: 'absolute', bottom: 26, end: 14 },
  sheet: { backgroundColor: C.bg, borderTopStartRadius: R.lg, borderTopEndRadius: R.lg, marginTop: -18, padding: 18 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, alignItems: 'center', marginVertical: 4 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  offer: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.warmSoft, borderRadius: R.md, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 10 },
  dots: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dot: { flex: 1, height: 8, borderRadius: R.pill, backgroundColor: C.line },
  facs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fac: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingVertical: 7, paddingHorizontal: 11 },
  mapCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mapThumb: { width: 84, height: 64, borderRadius: 12, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' },
  footBtn: { flex: 1, marginBottom: 0 },
});
