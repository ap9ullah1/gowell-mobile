import { t, type Lang } from '../../i18n';
import { nm } from '../../format';

/** The server names a ledger row by a key. Ids become names here. */
export function txName(x: any, lang: Lang, config: any, gymById: (id: string) => any) {
  const v = { ...(x.v ?? {}) };
  if (x.k === 'txBundleBuy') {
    return t(lang, 'txBundleBuy', { bundle: nm((config?.bundles ?? []).find((b: any) => b.id === v.bundle), lang) || v.bundle });
  }
  if (v.plan) v.plan = nm((config?.membershipPlans ?? []).find((p: any) => p.id === v.plan), lang) || v.plan;
  if (v.gym) v.gym = nm(gymById(v.gym), lang);
  return t(lang, x.k === 'txSession' ? 'txSession' : x.k, v);
}
