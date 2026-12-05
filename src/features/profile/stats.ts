/** Counts shown on the profile, from the bookings the server sends (all of them). */
export function profileStats(me: any) {
  const bookings: any[] = me?.bookings ?? [];
  const visited = bookings.filter((b) => b.status === 'visited');
  return {
    attended: visited.length,
    upcoming: bookings.filter((b) => b.status === 'upcoming').length,
    gyms: new Set(visited.map((b) => b.gym)).size,
    unread: (me?.notifs ?? []).filter((n: any) => !n.read).length,
  };
}
