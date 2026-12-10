import React from 'react';
import { createNavigationContainerRef, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as SecureStore from 'expo-secure-store';
import { C } from '../design';
import type { RootRoutes } from './types';
import { linking } from './linking';
import { TabNavigator } from './TabNavigator';
import { GymScreen } from '../screens/gym/GymScreen';
import { BookScreen } from '../screens/book/BookScreen';
import { BookingDoneScreen } from '../screens/bookings/BookingDoneScreen';
import { PassScreen } from '../screens/bookings/PassScreen';
import { TopupScreen } from '../screens/wallet/TopupScreen';
import { TopupResultScreen } from '../screens/wallet/TopupResultScreen';
import { OffersScreen } from '../screens/offers/OffersScreen';
import { PeopleScreen } from '../screens/people/PeopleScreen';
import { PersonScreen } from '../screens/people/PersonScreen';
import { PageScreen } from '../screens/pages/PageScreen';
import { FeedScreen } from '../screens/pages/FeedScreen';
import { PlansScreen } from '../screens/plans/PlansScreen';
import { NotificationsScreen } from '../screens/notifications/NotificationsScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { PasswordScreen } from '../screens/profile/PasswordScreen';
import { TermsGate } from '../features/auth/TermsGate';
import { PushGate } from '../features/notifications/PushGate';
import { NotificationSettingsScreen } from '../screens/notifications/NotificationSettingsScreen';
import { SavedGymsScreen } from '../screens/saved/SavedGymsScreen';
import { DevicesScreen } from '../screens/devices/DevicesScreen';
import { CompanyScreen } from '../screens/company/CompanyScreen';
import { SupportScreen } from '../screens/support/SupportScreen';
import { TicketScreen } from '../screens/support/TicketScreen';

const navRef = createNavigationContainerRef<RootRoutes>();
const Stack = createNativeStackNavigator<RootRoutes>();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: C.brand, background: C.bg, card: C.bg, text: C.ink, border: C.line },
};

/** Signed-in member navigation: tabs, then one screen per route above them. */
export function RootNavigator() {
  /* An invitation carried through sign-up opens "Join your company", as the web does after verifying. */
  const openInvite = async () => {
    const code = await SecureStore.getItemAsync('pending-invite').catch(() => null);
    if (code && navRef.isReady()) navRef.navigate('Company', { code });
  };
  return (
    <NavigationContainer ref={navRef} linking={linking} theme={navTheme} onReady={openInvite}>
      <TermsGate />
      <PushGate navRef={navRef} />
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="Tabs" component={TabNavigator} />
        {/* Swipe back only from the reading-start edge here, so a sideways swipe on the photos moves the photos. */}
        <Stack.Screen name="Gym" component={GymScreen} options={{ gestureResponseDistance: { end: 40 } }} />
        <Stack.Screen name="Book" component={BookScreen} />
        <Stack.Screen name="BookingDone" component={BookingDoneScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Pass" component={PassScreen} />
        <Stack.Screen name="Topup" component={TopupScreen} />
        <Stack.Screen name="TopupResult" component={TopupResultScreen} />
        <Stack.Screen name="Plans" component={PlansScreen} />
        <Stack.Screen name="Offers" component={OffersScreen} />
        <Stack.Screen name="People" component={PeopleScreen} />
        <Stack.Screen name="Person" component={PersonScreen} />
        <Stack.Screen name="Page" component={PageScreen} />
        <Stack.Screen name="Feed" component={FeedScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="Password" component={PasswordScreen} />
        <Stack.Screen name="SavedGyms" component={SavedGymsScreen} />
        <Stack.Screen name="Devices" component={DevicesScreen} />
        <Stack.Screen name="Company" component={CompanyScreen} />
        <Stack.Screen name="Support" component={SupportScreen} />
        <Stack.Screen name="Ticket" component={TicketScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
