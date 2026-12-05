import { isOpenNow, visibleTo } from '../../format';

/**
 * The gyms this member may see, then search and filters.
 * `areaEn` is the member's own area name; those gyms sort first.
 * Price and eligibility stay the server's.
 */
export function listGyms(gyms: any[], me: any, q: string, filter: string, areaEn?: string) {
  const needle = q.trim().toLowerCase();
  return gyms
    .filter((g) => visibleTo(g, me.gender))
    .filter((g) => !needle || `${g.ar} ${g.en} ${g.area.ar} ${g.area.en}`.toLowerCase().includes(needle))
    .filter(
      (g) =>
        filter === 'all' ||
        (filter === 'saved' && me.savedGyms?.includes(g.id)) ||
        (filter === 'open' && isOpenNow(g)) ||
        (filter === 'offers' && g.offer) ||
        (filter === 'mixed' && g.type === 'mixed') ||
        (filter === 'women' && (g.type === 'women' || g.womenHours)) ||
        (filter === 'men' && g.type === 'men'),
    )
    .sort((a, b) => Number(a.area.en !== areaEn) - Number(b.area.en !== areaEn) || (a.km ?? 0) - (b.km ?? 0));
}
