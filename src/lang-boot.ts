import * as SecureStore from 'expo-secure-store';

export type BootLang = 'ar' | 'en';

/**
 * What the app should read in. A choice already saved on this phone wins.
 * Otherwise the device language, and only when that language is Arabic or English.
 * Anything else (and a missing device language) is Arabic. The network country is not a language.
 */
export function savedOrDeviceLang(): BootLang {
  try {
    const saved = SecureStore.getItem('lang');
    if (saved === 'en' || saved === 'ar') return saved;
  } catch {
    /* first launch, or storage unavailable */
  }
  try {
    const loc = Intl.DateTimeFormat().resolvedOptions().locale || '';
    if (loc.toLowerCase().startsWith('en')) return 'en';
  } catch {
    /* Arabic */
  }
  return 'ar';
}
