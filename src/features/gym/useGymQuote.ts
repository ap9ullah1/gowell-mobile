import { useEffect, useState } from 'react';
import { client } from '../../api';

/** The member's own price for the first bookable day (discount, company share, package). */
export function useGymQuote(id: string, enabled: boolean, bundleId?: string, companyId?: string) {
  const [quote, setQuote] = useState<any | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    client
      .gymDays(id)
      .then((r) => {
        if (alive) setQuote((r.days ?? []).find((d: any) => d.state === 'ok' && !d.mine && d.price) ?? null);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id, enabled, bundleId, companyId]);
  return quote;
}
