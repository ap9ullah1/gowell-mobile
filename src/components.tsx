import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { theme } from '../shared/design/tokens.native.js';
import { t, type Lang } from './i18n';
import { photoUrl } from './api';

export const C = theme.colors;
export const R = theme.radius;

export function Screen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  if (!scroll) return <View style={styles.screen}>{children}</View>;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent}>
      {children}
    </ScrollView>
  );
}

export function Title({ children }: { children: React.ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Sub({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sub}>{children}</Text>;
}

export function Btn({
  title,
  onPress,
  kind = 'primary',
  disabled,
  loading,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
}) {
  const style =
    kind === 'primary'
      ? styles.btnPrimary
      : kind === 'danger'
        ? styles.btnDanger
        : kind === 'ghost'
          ? styles.btnGhost
          : styles.btnSecondary;
  const textStyle =
    kind === 'primary'
      ? styles.btnPrimaryText
      : kind === 'danger'
        ? styles.btnDangerText
        : kind === 'ghost'
          ? styles.btnGhostText
          : styles.btnSecondaryText;
  return (
    <Pressable
      style={[styles.btn, style, (disabled || loading) && styles.btnOff]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={kind === 'primary' ? C.forest : C.brand} />
      ) : (
        <Text style={[styles.btnText, textStyle]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  secure,
  keyboard,
  placeholder,
  multiline,
}: {
  label?: string;
  value: string;
  onChangeText: (v: string) => void;
  secure?: boolean;
  keyboard?: 'default' | 'email-address' | 'phone-pad' | 'numeric';
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <View style={styles.fieldWrap}>
      {!!label && <Text style={styles.fieldLabel}>{label}</Text>}
      <TextInput
        style={[styles.field, multiline && styles.fieldMulti]}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secure}
        keyboardType={keyboard ?? 'default'}
        placeholder={placeholder}
        placeholderTextColor={C.muted}
        autoCapitalize="none"
        multiline={multiline}
      />
    </View>
  );
}

export function Chips({
  options,
  value,
  onPick,
}: {
  options: { id: string; label: string }[];
  value: string;
  onPick: (id: string) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => (
        <Pressable
          key={o.id}
          style={[styles.chip, value === o.id && styles.chipOn]}
          onPress={() => onPick(o.id)}
        >
          <Text style={[styles.chipText, value === o.id && styles.chipTextOn]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Card({ children, onPress }: { children: React.ReactNode; onPress?: () => void }) {
  const inner = <View style={styles.card}>{children}</View>;
  if (!onPress) return inner;
  return <Pressable onPress={onPress}>{inner}</Pressable>;
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export function Loading(_: { lang: Lang }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={C.orange3} />
    </View>
  );
}

export function Empty({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>{title}</Text>
      {!!sub && <Text style={styles.sub}>{sub}</Text>}
    </View>
  );
}

export function GymPhoto({ photo, style }: { photo?: string | null; style?: object }) {
  const uri = photoUrl(photo);
  if (!uri) return <View style={[styles.photoFallback, style]} />;
  return <Image source={{ uri }} style={[styles.photo, style]} resizeMode="cover" />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  screenContent: { padding: 16, gap: 12, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8, backgroundColor: C.bg },
  title: { fontSize: 22, fontWeight: '700', color: C.ink, textAlign: 'left', writingDirection: 'auto' },
  sub: { fontSize: 14, color: C.muted, textAlign: 'left', writingDirection: 'auto' },
  btn: { borderRadius: R.md, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  btnPrimary: { backgroundColor: C.orange },
  btnPrimaryText: { color: C.forest },
  btnSecondary: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  btnSecondaryText: { color: C.ink },
  btnDanger: { backgroundColor: C.bad },
  btnDangerText: { color: '#fff' },
  btnGhost: { backgroundColor: 'transparent' },
  btnGhostText: { color: C.brand },
  btnOff: { opacity: 0.5 },
  btnText: { fontSize: 16, fontWeight: '600' },
  fieldWrap: { gap: 6 },
  fieldLabel: { fontSize: 13, color: C.muted, textAlign: 'left' },
  field: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: R.sm + 2,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 16,
    color: C.ink,
    backgroundColor: C.surface,
    textAlign: 'auto',
  },
  fieldMulti: { minHeight: 84, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: R.pill, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: C.surface },
  chipOn: { borderColor: C.brand, backgroundColor: C.brandSoft },
  chipText: { color: C.ink, fontSize: 14 },
  chipTextOn: { color: C.brand, fontWeight: '700' },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: 14, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  rowLabel: { color: C.muted, fontSize: 14 },
  rowValue: { color: C.ink, fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  photo: { width: '100%', height: 170, borderRadius: R.md, backgroundColor: C.surface2 },
  photoFallback: { width: '100%', height: 170, borderRadius: R.md, backgroundColor: C.brandSoft },
});
