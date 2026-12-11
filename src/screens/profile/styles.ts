import { StyleSheet } from 'react-native';
import { C, alpha } from '../../design';

export const s = StyleSheet.create({
  head: { alignItems: 'center', gap: 2, marginBottom: 16 },
  name: { marginTop: 10 },
  uploading: { position: 'absolute', top: 0, start: 0, width: 104, height: 104, borderRadius: 52, backgroundColor: alpha(C.ink, 0.35), alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: 0, paddingHorizontal: 0 },
  stat: { flex: 1, paddingHorizontal: 6 },
  statLine: { borderStartWidth: 1, borderStartColor: C.line },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { marginBottom: 6 },
  hint: { marginTop: 5, marginBottom: 14 },
});
