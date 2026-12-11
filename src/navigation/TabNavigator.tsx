import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../shared/design/tokens.native.js';
import { C, F, Icon, dirStyle } from '../design';
import { t } from '../i18n';
import { useApp } from '../store';
import type { TabRoutes } from './types';
import { HomeScreen } from '../screens/home/HomeScreen';
import { BookingsScreen } from '../screens/bookings/BookingsScreen';
import { WalletScreen } from '../screens/wallet/WalletScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';

const Tab = createBottomTabNavigator<TabRoutes>();

const icon = (name: string) =>
  function TabIcon({ color }: { color: string }) {
    return <Icon name={name} size={23} color={color} />;
  };

/** The four member tabs. Every other screen opens above this stack and hides the tab bar. */
export function TabNavigator() {
  const { lang } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: [styles.tabs, dirStyle(), { height: theme.control.tabbar + insets.bottom, paddingBottom: insets.bottom + 6 }],
        tabBarActiveTintColor: C.brand,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: styles.tabText,
        tabBarLabelPosition: 'below-icon',
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t(lang, 'tHome'), tabBarIcon: icon('home') }} />
      <Tab.Screen name="Bookings" component={BookingsScreen} options={{ title: t(lang, 'tBookings'), tabBarIcon: icon('cal') }} />
      <Tab.Screen name="Wallet" component={WalletScreen} options={{ title: t(lang, 'tWallet'), tabBarIcon: icon('wallet') }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: t(lang, 'tProfile'), tabBarIcon: icon('user') }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabs: { borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg, paddingTop: 6 },
  tabText: { fontFamily: F.semibold, fontSize: 11 },
});
