import { useState } from 'react';
import { raw } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { useNav } from '../../navigation/types';
import { nm } from '../../format';
import { phoneFor, validBirthday } from '../../../shared/core/src/validate.js';
import { GEO_DATA } from '../../../shared/core/src/geo-data.js';
import { hasRegions, regionOptions } from '../../geo';
import { useToast } from '../../design';
import { formatBirthday } from '../auth/validate';

const FIELD_MSG: Record<string, string> = { invalid_phone: 'ePhone', invalid_birthday: 'eBday', required: 'required' };

/** Edit the member's details. The same checks as sign-up run here before the server. */
export function useEditProfile() {
  const { lang, me, setMe, config } = useApp();
  const nav = useNav();
  const toast = useToast();
  const [f, setF] = useState(() => ({
    name: me?.name ?? '',
    phone: me?.phone ?? '',
    gender: me?.gender ?? '',
    country: me?.country || 'EG',
    gov: me?.governorate ?? '',
    area: me?.area && me.area !== 'other' ? me.area : '',
    goal: me?.goal ?? '',
    bday: me?.birthday ?? '',
  }));
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));

  const goals = (config?.goals ?? []).map((g: any) => ({ id: g.id, label: nm(g, lang) }));
  const areas = (config?.areas ?? []).map((a: any) => ({ id: a.id, label: nm(a, lang), alt: `${a.en} ${a.ar}` }));
  const governorates = (config?.governorates ?? GEO_DATA.governorates).map((g: any) => ({ id: g.id, label: nm(g, lang), alt: `${g.en} ${g.ar}` }));
  const regions = f.country !== 'EG' && hasRegions(f.country) ? regionOptions(f.country, lang) : [];
  const cairo = f.country === 'EG' && f.gov === 'cairo';
  const back = () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs', { screen: 'Profile' }));

  const save = async () => {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = t(lang, 'required');
    if (!phoneFor(f.country, f.phone)) e.phone = t(lang, 'ePhone');
    if (f.country === 'EG' && !f.gov) e.gov = t(lang, 'required');
    if (cairo && !f.area) e.area = t(lang, 'required');
    if (config?.goals?.length && !f.goal) e.goal = t(lang, 'required');
    if (!validBirthday(f.bday)) e.bday = t(lang, 'eBday');
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const r = await raw('PATCH', '/me', {
        name: f.name.trim(),
        gender: f.gender,
        phone: phoneFor(f.country, f.phone),
        country: f.country,
        governorate: f.gov,
        area: cairo ? f.area : '',
        goal: f.goal,
        birthday: f.bday,
      });
      setMe(r.me);
      toast(t(lang, 'epSaved'));
      back();
    } catch (x) {
      const code = (x as { code?: string }).code;
      const fields = (x as { body?: { fields?: Record<string, string> } }).body?.fields;
      if (code === 'validation' && fields) {
        const alias: Record<string, string> = { birthday: 'bday', governorate: 'gov' };
        setErrs(Object.fromEntries(Object.entries(fields).map(([k, v]) => [alias[k] ?? k, t(lang, FIELD_MSG[v] ?? 'required')])));
      } else toast(errText(lang, x));
    } finally {
      setBusy(false);
    }
  };

  return { lang, me, f, set, errs, busy, save, back, goals, areas, governorates, regions, cairo, typeBirthday: formatBirthday };
}
