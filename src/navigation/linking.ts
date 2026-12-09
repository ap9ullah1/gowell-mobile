import * as Linking from 'expo-linking';
import type { LinkingOptions } from '@react-navigation/native';
import type { RootRoutes } from './types';

/** gowell://gym/<id>, /pass/<id>, /bookings, /wallet, /topup, /plans, /notifications, /support, /company?code= */
export const linking: LinkingOptions<RootRoutes> = {
  prefixes: [Linking.createURL('/'), 'gowell://'],
  config: {
    initialRouteName: 'Tabs',
    screens: {
      Tabs: { screens: { Home: '', Bookings: 'bookings', Wallet: 'wallet', Profile: 'profile' } },
      Gym: 'gym/:id',
      Pass: 'pass/:id',
      Topup: 'topup',
      Plans: 'plans',
      Offers: 'offers',
      People: 'people',
      Person: 'u/:handle',
      Notifications: 'notifications',
      NotificationSettings: 'notifications/settings',
      Support: 'support',
      SavedGyms: 'saved',
      Devices: 'devices',
      Company: 'company',
    },
  } as any,
};
