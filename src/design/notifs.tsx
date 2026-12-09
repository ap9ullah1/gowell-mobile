import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { C, Icon, R, T } from './components';
import { notifCategory } from '../../shared/core/src/notifications.js';

/** Notification centre pieces (same look as packages/design notifications.css): a notice row and category chips. */

const TONES: Record<string, [string, string]> = {
  brand: [C.brandSoft, C.brand], ok: [C.okSoft, C.ok], accent: [C.accentSoft, C.accent],
  info: [C.infoSoft, C.info], warm: [C.warmSoft, C.warm], bad: [C.badSoft, C.bad],
};

export function NotifRow({ cat, catLabel, text, time, unread, important, onPress, children }: {
  cat?: string; catLabel?: string; text: string; time: string; unread?: boolean; important?: boolean; onPress?: () => void; children?: React.ReactNode;
}) {
  const c = notifCategory(cat || '');
  const [bg, fg] = TONES[c?.tone || ''] || [C.surface2, C.muted];
  const body = (
    <View style={[s.row, unread && s.unread]}>
      <View style={[s.ico, { backgroundColor: bg }]}><Icon name={c?.icon || 'bell'} size={21} color={fg} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        {!!catLabel && <T size={12} w="semibold" color={C.muted}>{catLabel}</T>}
        <T size={14} w={unread ? 'bold' : 'regular'}>{text}</T>
        <T size={12} color={C.muted}>{time}</T>
        {children}
      </View>
      {unread && <View style={[s.dot, important && { backgroundColor: C.bad }]} />}
    </View>
  );
  if (!onPress) return body;
  return <Pressable onPress={onPress} accessibilityRole="button" android_ripple={{ color: C.surface2 }}>{body}</Pressable>;
}

export function CatChips({ options, value, onPick }: { options: { id: string; label: string; n?: number }[]; value: string; onPick: (id: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id || 'all'} onPress={() => onPick(o.id)} style={[s.chip, on && s.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
            <T size={13} w="bold" color={on ? C.bg : C.ink2}>{o.label}</T>
            {!!o.n && (
              <View style={[s.n, on && { backgroundColor: C.lime }]}>
                <T size={11} w="bold" color={on ? C.forest : C.bad}>{o.n > 99 ? '99+' : String(o.n)}</T>
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 12, paddingHorizontal: 18, backgroundColor: C.surface },
  unread: { backgroundColor: C.accentSoft },
  ico: { width: 40, height: 40, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.accent, marginTop: 7 },
  chips: { gap: 6, paddingHorizontal: 18, paddingVertical: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface },
  chipOn: { backgroundColor: C.brand, borderColor: C.brand },
  n: { minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: R.pill, backgroundColor: C.badSoft, alignItems: 'center', justifyContent: 'center' },
});
