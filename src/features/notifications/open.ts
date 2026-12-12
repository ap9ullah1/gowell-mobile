/** Where a notice opens on the phone: the catalogue's `open` id (packages/core notifications.js) to a screen. */
export function openNotice(nav: any, open: string | undefined, v: Record<string, any> = {}) {
  switch (open) {
    case 'booking': case 'bookings': return nav.navigate('Tabs', { screen: 'Bookings', params: { tab: 'upcoming' } });
    case 'rate': return nav.navigate('Tabs', { screen: 'Bookings', params: { tab: 'past' } });
    case 'gym': return v.gym ? nav.navigate('Gym', { id: String(v.gym) }) : nav.navigate('Tabs', { screen: 'Home' });
    case 'wallet': return nav.navigate('Tabs', { screen: 'Wallet' });
    case 'topup': return nav.navigate('Topup', { amount: Number(v.n) || undefined });
    case 'packages': return nav.navigate('Plans');
    case 'company': return nav.navigate('Company');
    case 'profile': return nav.navigate('Tabs', { screen: 'Profile' });
    case 'support': return v.id ? nav.navigate('Ticket', { id: Number(v.id) }) : nav.navigate('Support');
    case 'person': return v.handle ? nav.navigate('Person', { handle: String(v.handle) }) : nav.navigate('Notifications');
    default: return nav.navigate('Notifications');
  }
}
