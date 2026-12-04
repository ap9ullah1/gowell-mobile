import { StyleSheet } from 'react-native';
import { C, R } from '../../components';

export const s = StyleSheet.create({
  bkCard: { padding: 0, overflow: 'hidden', gap: 0 },
  bkTop: { flexDirection: 'row', gap: 12, padding: 12 },
  thumb: { width: 76, height: 76, borderRadius: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  bkActs: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
  act: { flex: 1, alignSelf: 'center', marginBottom: 0 },
  ticket: { borderWidth: 1, borderColor: C.line, borderRadius: R.lg, overflow: 'hidden', marginBottom: 14, backgroundColor: C.surface },
  qrBox: { alignSelf: 'center', backgroundColor: C.bg, borderRadius: 18, padding: 18, borderWidth: 1, borderColor: C.line, marginBottom: 10 },
  clock: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, direction: 'ltr' },
  pulse: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.ok },
  timer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  perf: { borderTopWidth: 2, borderStyle: 'dashed', borderColor: C.line, marginVertical: 12, marginHorizontal: -16 },
});
