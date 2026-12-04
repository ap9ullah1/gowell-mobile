import { StyleSheet } from 'react-native';
import { C } from '../../components';

export const s = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { marginBottom: 6 },
  hint: { marginTop: 5, marginBottom: 14 },
});
