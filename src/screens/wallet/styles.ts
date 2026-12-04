import { StyleSheet } from 'react-native';
import { C, F, R } from '../../components';

export const s = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  amounts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  amount: { flexBasis: '30%', flexGrow: 1, minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  amountWide: { flexBasis: '62%' },
  amountOn: { borderColor: C.brand, backgroundColor: C.brandSoft },
  amountInput: { height: 52, borderWidth: 1, borderColor: C.line, borderRadius: R.sm, paddingHorizontal: 14, fontFamily: F.regular, fontSize: 16, color: C.ink, marginBottom: 8, textAlign: 'center' },
  logoPay: { width: 40, height: 28, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  code: { backgroundColor: C.brandSoft, borderRadius: 12, padding: 12, marginVertical: 10 },
  reason: { backgroundColor: C.warmSoft, borderWidth: 1, borderColor: C.warm, borderRadius: R.md, padding: 14, marginBottom: 4 },
});
