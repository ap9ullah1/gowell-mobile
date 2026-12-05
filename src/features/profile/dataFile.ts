import { File, Paths } from 'expo-file-system';
import { BRAND } from '../../../shared/core/src/brand.js';

/** Where the member's data copy is written before the share sheet. It stays in the app's own cache. */
export const dataFile = () => new File(Paths.cache, `${BRAND.slug}-my-data.json`);

/** Signing out takes the copy with it. */
export function removeDataFile() {
  try {
    const f = dataFile();
    if (f.exists) f.delete();
  } catch {
    /* nothing to remove */
  }
}
