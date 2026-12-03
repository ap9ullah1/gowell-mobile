import React, { useMemo, useState } from 'react';
import { Image, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from './src/store';
import { t } from './src/i18n';
import { C } from './src/components';
import Auth from './src/screens/Auth';
import { Home, GymDetail } from './src/screens/Gyms';
import { Bookings, Pass } from './src/screens/Bookings';
import { Wallet, Topup } from './src/screens/Wallet';
import { Plans } from './src/screens/Plans';
import { Notifications } from './src/screens/Notifications';
import { Profile } from './src/screens/Profile';
import { Loading } from './src/components';

type Route =
  | { name: 'home' }
  | { name: 'gym'; id: string }
  | { name: 'bookings' }
  | { name: 'pass'; id: string }
  | { name: 'wallet' }
  | { name: 'topup' }
  | { name: 'plans' }
  | { name: 'notifications' }
  | { name: 'profile' };

const TABS: { name: Route['name']; key: string }[] = [
  { name: 'home', key: 'tHome' },
  { name: 'bookings', key: 'tBookings' },
  { name: 'wallet', key: 'tWallet' },
  { name: 'plans', key: 'plTitle' },
  { name: 'profile', key: 'prTitle' },
];

function Main() {
  const { lang, me } = useApp();
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const go = (r: Route) => setRoute(r);

  const unread = useMemo(() => (me?.notifs ?? []).some((n: any) => !n.read), [me]);

  const activeTab =
    route.name === 'gym'
      ? 'home'
      : route.name === 'pass'
        ? 'bookings'
        : route.name === 'topup'
          ? 'wallet'
          : route.name === 'notifications'
            ? 'profile'
            : route.name;

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Image source={require('./assets/brand-mark.png')} style={styles.mark} />
        <Pressable onPress={() => go({ name: 'notifications' })} style={styles.bell} accessibilityLabel={t(lang, 'nTitle')}>
          <Text style={styles.bellText}>🔔{unread ? ' •' : ''}</Text>
        </Pressable>
      </View>
      <View style={styles.body}>
        {route.name === 'home' && <Home go={go} />}
        {route.name === 'gym' && <GymDetail id={route.id} go={go} />}
        {route.name === 'bookings' && <Bookings go={go} />}
        {route.name === 'pass' && <Pass id={route.id} go={go} />}
        {route.name === 'wallet' && <Wallet go={go} />}
        {route.name === 'topup' && <Topup go={go} />}
        {route.name === 'plans' && <Plans />}
        {route.name === 'notifications' && <Notifications />}
        {route.name === 'profile' && <Profile />}
      </View>
      <View style={styles.tabs}>
        {TABS.map((tab) => (
          <Pressable
            key={tab.name}
            style={styles.tab}
            onPress={() => go({ name: tab.name } as Route)}
          >
            <Text style={[styles.tabText, activeTab === tab.name && styles.tabTextOn]}>
              {t(lang, tab.key)}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

function Root() {
  const { ready, me, lang } = useApp();
  if (!ready) return <Loading lang={lang} />;
  if (!me) {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar style="dark" />
        <Auth />
      </SafeAreaView>
    );
  }
  return <Main />;
}

export default function App() {
  return (
    <AppProvider>
      <Root />
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    backgroundColor: C.bg,
  },
  mark: { width: 40, height: 40 },
  bell: { padding: 6 },
  bellText: { fontSize: 19, color: C.brand },
  body: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.line,
    backgroundColor: C.bg,
    paddingBottom: 10,
    paddingTop: 6,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 6 },
  tabText: { color: C.muted, fontSize: 12 },
  tabTextOn: { color: C.brand, fontWeight: '800' },
});
