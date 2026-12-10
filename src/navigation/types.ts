import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

/**
 * Member routes. A screen is a folder under src/screens/<name>.
 * Register a tab in TabNavigator, any other screen in RootNavigator,
 * and a URL in linking.ts when the screen should open from a link.
 *
 * Gym-staff and company portals are separate apps today
 * (frontend/app/gym, frontend/app/company). A native portal is a new
 * navigator with its own param list, not more routes on this stack.
 */
export type RootRoutes = {
  Tabs: { screen: keyof TabRoutes; params?: any } | undefined;
  Gym: { id: string };
  Book: { id: string };
  BookingDone: { id: string };
  Pass: { id: string };
  Topup: { amount?: number; back?: 'book' | 'plans'; method?: 'card' | 'vf' | 'insta' | 'fawry' } | undefined;
  TopupResult: { id: string; back?: 'book' | 'plans'; url?: string };
  Plans: undefined;
  Offers: undefined;
  People: undefined;
  Person: { handle: string };
  Page: { handle: string };
  Feed: undefined;
  Notifications: undefined;
  NotificationSettings: undefined;
  EditProfile: undefined;
  Password: undefined;
  SavedGyms: undefined;
  Devices: undefined;
  Company: { code?: string } | undefined;
  Support: { topic?: string; booking?: string } | undefined;
  Ticket: { id: number };
};
export type TabRoutes = {
  Home: undefined;
  Bookings: { tab?: 'upcoming' | 'past' } | undefined;
  Wallet: undefined;
  Profile: undefined;
};

export type Nav = NativeStackNavigationProp<RootRoutes>;
export const useNav = () => useNavigation<Nav>();
