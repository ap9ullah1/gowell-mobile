import { t, type Lang } from '../../i18n';
import type { FieldErrors } from './types';

/** Server `validation` field codes → the same words the web signup shows. */
const FIELD_MSG: Record<string, string> = {
  email_taken: 'eExists',
  invalid_email: 'eEmail',
  invalid_phone: 'ePhone',
  weak_password: 'ePw',
  invalid_birthday: 'eBday',
  must_agree: 'eAgree',
  required: 'required',
};
const FIELD_ALIAS: Record<string, string> = { governorate: 'gov', birthday: 'bday' };

/**
 * Translate a server `validation` error into field messages.
 * Returns null when the error is not a field validation, so the caller shows the general message.
 */
export function serverFieldErrors(lang: Lang, e: unknown): FieldErrors | null {
  if ((e as { code?: string })?.code !== 'validation') return null;
  const fields = ((e as { body?: { fields?: Record<string, string> } })?.body?.fields ?? {}) as Record<string, string>;
  const mapped: FieldErrors = {};
  for (const [k, v] of Object.entries(fields)) {
    mapped[FIELD_ALIAS[k] ?? k] = t(lang, FIELD_MSG[v] ?? 'required');
  }
  return mapped;
}
