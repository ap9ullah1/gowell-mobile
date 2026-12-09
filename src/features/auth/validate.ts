import { t, type Lang } from '../../i18n';
import { phoneFor, validBirthday, validEmail, validPassword } from '../../../shared/core/src/validate.js';
import type { FieldErrors } from './types';

/** The same checks, in the same order, as the web signup. Nothing is sent while a field is wrong. */
export function validateSignup(input: {
  name: string;
  email: string;
  phone: string;
  country: string;
  pw: string;
  gender: string;
  gov: string;
  area: string;
  goal: string;
  birthday: string;
  agree: boolean;
}, lang: Lang): FieldErrors {
  const e: FieldErrors = {};
  if (!input.name.trim()) e.name = t(lang, 'required');
  if (!validEmail(input.email.trim().toLowerCase())) e.email = t(lang, 'eEmail');
  if (!phoneFor(input.country, input.phone)) e.phone = t(lang, 'ePhone');
  if (!validPassword(input.pw)) e.pw = t(lang, 'ePw');
  if (!input.gender) e.gender = t(lang, 'required');
  if (!input.country) e.country = t(lang, 'required');
  if (input.country === 'EG') {
    if (!input.gov) e.gov = t(lang, 'required');
    else if (input.gov === 'cairo' && !input.area) e.area = t(lang, 'required');
  }
  if (!input.goal) e.goal = t(lang, 'required');
  if (!input.birthday || !validBirthday(input.birthday)) e.bday = t(lang, 'eBday');
  if (!input.agree) e.agree = t(lang, 'eAgree');
  return e;
}

export function validateLogin(email: string, pw: string, lang: Lang): FieldErrors {
  const e: FieldErrors = {};
  if (!validEmail(email.trim().toLowerCase())) e.email = t(lang, 'eEmail');
  if (!pw) e.pw = t(lang, 'required');
  return e;
}

export function validateReset(code: string, pw: string, lang: Lang): FieldErrors {
  const e: FieldErrors = {};
  if (code.replace(/\D/g, '').length < 6) e.code = t(lang, 'required');
  if (!validPassword(pw)) e.pw = t(lang, 'ePw');
  return e;
}

/** Types a birthday as YYYY-MM-DD while the member is still typing. */
export function formatBirthday(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 8);
  return d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4, 6)}${d.length > 6 ? `-${d.slice(6)}` : ''}` : d;
}
