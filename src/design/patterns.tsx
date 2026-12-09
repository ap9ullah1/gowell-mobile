/**
 * Member patterns: the native side of frontend/packages/design/src/patterns.css
 * and the member app's own pieces (app.css). Same measures, same states. Colours
 * come from the tokens; the only literals are white/black overlays (allowed by
 * the CSS too) and the payment providers' own brand marks.
 */
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../shared/design/tokens.native.js';
import { C, F, Icon, R, T, dirStyle } from './components';
import { photoUrl } from '../api';
import { t, uiDir, type Lang } from '../i18n';
import { initials, isOpenNow, hoursOn, fmtH, loyaltyPct, money, nm, rng, todayKey } from '../format';

export const flip = () => (uiDir() === 'rtl' ? { transform: [{ scaleX: -1 }] } : undefined);

/* ---------------- Top bar ---------------- */
export function IconButton({
  icon,
  onPress,
  label,
  dot,
  mirrored,
  floating,
}: {
  icon: string;
  onPress: () => void;
  label: string;
  dot?: boolean;
  mirrored?: boolean;
  floating?: boolean;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={[s.ib, floating && s.ibFloat]} hitSlop={4}>
      <View style={mirrored ? flip() : undefined}>
        <Icon name={icon} size={20} color={C.ink} />
      </View>
      {dot && <View style={s.dot} />}
    </Pressable>
  );
}

export function TopBar({ title, onBack, lang, right }: { title?: string; onBack?: () => void; lang: Lang; right?: React.ReactNode }) {
  return (
    <View style={s.topbar}>
      {onBack && <IconButton icon="back" mirrored onPress={onBack} label={t(lang, 'back')} />}
      <T w="bold" size={18} lines={1} style={{ flex: 1 }}>
        {title ?? ''}
      </T>
      {right}
    </View>
  );
}

export function Section({ children, first }: { children: React.ReactNode; first?: boolean }) {
  return (
    <T w="bold" size={16} style={[s.section, first && { marginTop: 4 }]}>
      {children}
    </T>
  );
}

/* ---------------- Badges ---------------- */
type Tone = 'plain' | 'ok' | 'bad' | 'warm' | 'info' | 'brand' | 'dark';
const TONES: Record<Tone, [string, string]> = {
  plain: [C.surface2, C.muted],
  ok: [C.okSoft, C.ok],
  bad: [C.badSoft, C.bad],
  warm: [C.warmSoft, C.warm],
  info: [C.infoSoft, C.info],
  brand: [C.brandSoft, C.brand],
  dark: ['rgba(0,0,0,0.6)', '#fff'],
};
export function Badge({ children, tone = 'plain', icon }: { children: string; tone?: Tone; icon?: string }) {
  const [bg, fg] = TONES[tone];
  return (
    <View style={[s.badge, { backgroundColor: bg }, tone === 'plain' && { borderColor: C.line }]}>
      {!!icon && <Icon name={icon} size={12} color={fg} />}
      <T w="bold" size={12} color={fg}>
        {children}
      </T>
    </View>
  );
}

/* ---------------- Photo with a calm fallback ---------------- */
export function Photo({ src, label, style, children }: { src?: string | null; label: string; style?: object; children?: React.ReactNode }) {
  const [broken, setBroken] = useState(false);
  const uri = photoUrl(src);
  return (
    <View style={[s.photo, style]}>
      {uri && !broken ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setBroken(true)} accessibilityLabel={label} />
      ) : (
        <View style={s.photoFallback}>
          <T w="bold" size={24} color={C.brand} center>
            {initials(label)}
          </T>
        </View>
      )}
      {children}
    </View>
  );
}

/* ---------------- Gym card ---------------- */
export const gymTypeKey = (g: any) => (g.type === 'mixed' ? 'tMixed' : g.type === 'men' ? 'tMen' : 'tWomen');

/** The heart. `saved` fills it; it sits on photos, so it keeps its own light disc. */
export function SaveButton({ saved, onPress, lang }: { saved: boolean; onPress: () => void; lang: Lang }) {
  return (
    <Pressable
      onPress={onPress}
      style={[s.ib, s.ibFloat]}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ selected: saved }}
      accessibilityLabel={t(lang, saved ? 'svRemove' : 'svSave')}
    >
      <Icon name={saved ? 'heartOn' : 'heart'} size={20} color={saved ? C.brand : C.ink} />
    </Pressable>
  );
}

export function GymCard({
  gym: g,
  me,
  lang,
  onPress,
  saved,
  onToggleSave,
}: {
  gym: any;
  me: any;
  lang: Lang;
  onPress: () => void;
  saved?: boolean;
  onToggleSave?: () => void;
}) {
  const open = isOpenNow(g);
  const [a] = hoursOn(g, todayKey());
  const women = g.type === 'men' && g.womenHours && me.gender === 'female';
  const loy = loyaltyPct(me, g);
  return (
    <Pressable style={s.gcard} onPress={onPress} accessibilityRole="button" accessibilityLabel={nm(g, lang)}>
      <Photo src={g.photos?.[0]} label={nm(g, lang)} style={{ height: 170 }}>
        <View style={s.tags}>
          {!!g.sponsored && <Badge tone="info">{t(lang, 'sponsoredTag')}</Badge>}
          {!!g.offer && <Badge tone="warm" icon="tag">{t(lang, 'offerTag', { pct: g.offer.pct })}</Badge>}
          <Badge tone="dark">{t(lang, gymTypeKey(g))}</Badge>
        </View>
        {!!onToggleSave && (
          <View style={s.saveAt}>
            <SaveButton saved={!!saved} lang={lang} onPress={onToggleSave} />
          </View>
        )}
      </Photo>
      <View style={s.gbody}>
        <View style={s.between}>
          <T w="bold" size={17} lines={1} style={{ flex: 1 }}>
            {nm(g, lang)}
          </T>
          <Rating value={g.rating} />
        </View>
        <View style={s.meta}>
          <View style={s.metaItem}>
            <Icon name="pin" size={14} color={C.muted} />
            <T size={13} color={C.muted}>{nm(g.area, lang)}</T>
          </View>
          {g.km != null && <T size={13} color={C.muted}>{t(lang, 'km', { n: g.km })}</T>}
          <T size={13} color={open ? C.ok : C.muted}>{open ? t(lang, 'openNow') : t(lang, 'opensAt', { h: fmtH(a, lang) })}</T>
        </View>
        <View style={s.priceRow}>
          <T w="bold" size={17}>{money(g.price, lang)}</T>
          <T size={13} color={C.muted}>{t(lang, 'perSession')}</T>
          {women && <Badge tone="info">{t(lang, 'womenWindow', { r: rng(g.womenHours[0], g.womenHours[1], lang) })}</Badge>}
          {!!loy && <Badge tone="brand">{t(lang, 'loyTitle', { pct: loy })}</Badge>}
        </View>
      </View>
    </Pressable>
  );
}

export function Rating({ value, suffix }: { value: number; suffix?: string }) {
  return (
    <View style={s.metaItem}>
      <Icon name="star" size={13} color={C.gold} />
      <T size={13}>{`${value}${suffix ? ` · ${suffix}` : ''}`}</T>
    </View>
  );
}

/* ---------------- Grouped list (`.list` / `.li`) ---------------- */
export function List({ children }: { children: React.ReactNode }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={s.list}>
      {items.map((c, i) => (
        <View key={i} style={i < items.length - 1 && s.listLine}>
          {c}
        </View>
      ))}
    </View>
  );
}

export function ListRow({
  icon,
  title,
  sub,
  right,
  chevron,
  onPress,
  danger,
  highlight,
  children,
}: {
  icon?: string;
  title: string;
  sub?: string;
  right?: React.ReactNode;
  chevron?: boolean;
  onPress?: () => void;
  danger?: boolean;
  highlight?: boolean;
  children?: React.ReactNode;
}) {
  const body = (
    <View style={[s.li, highlight && { backgroundColor: C.brandSoft }]}>
      {!!icon && (
        <View style={[s.liIcon, highlight && { backgroundColor: C.surface }]}>
          <Icon name={icon} size={19} color={danger ? C.bad : C.brand} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T size={15} color={danger ? C.bad : C.ink}>{title}</T>
        {!!sub && <T size={13} color={C.muted}>{sub}</T>}
        {children}
      </View>
      {right}
      {chevron && (
        <View style={flip()}>
          <Icon name="chev" size={18} color={C.muted} />
        </View>
      )}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {body}
    </Pressable>
  );
}

/* ---------------- Information strip (`.company-strip`) ---------------- */
export function Strip({ icon, children, tone = 'info', onPress }: { icon: string; children: string; tone?: 'info' | 'brand' | 'plain' | 'warm'; onPress?: () => void }) {
  const [bg, fg] = tone === 'brand' ? [C.brandSoft, C.brand] : tone === 'plain' ? [C.surface2, C.ink] : tone === 'warm' ? [C.warmSoft, C.warm] : [C.infoSoft, C.info];
  const body = (
    <View style={[s.strip, { backgroundColor: bg }]}>
      <Icon name={icon} size={20} color={fg} />
      <T size={14} color={fg} style={{ flex: 1 }}>{children}</T>
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {body}
    </Pressable>
  );
}

/* ---------------- Money summary (`.sum`) ---------------- */
export function SumRow({ label, value, total, good }: { label: string; value: string; total?: boolean; good?: boolean }) {
  const color = good ? C.ok : C.ink;
  return (
    <View style={[s.sumRow, total && s.sumTotal]}>
      <T w={total ? 'bold' : 'regular'} size={total ? 17 : 14} color={color} style={{ flex: 1 }}>{label}</T>
      <T w={total ? 'bold' : 'regular'} size={total ? 17 : 14} color={color}>{value}</T>
    </View>
  );
}

/** Key / value pairs (`.kv`). */
export function KV({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <View style={s.kv}>
      <T size={14} color={C.muted} style={{ minWidth: 84 }}>{label}</T>
      <View style={{ flex: 1, gap: 4 }}>
        <T w="semibold" size={14}>{value}</T>
        {children}
      </View>
    </View>
  );
}

/* ---------------- Selectable rows (`.pay-opt`) ---------------- */
export function PayOption({
  title,
  sub,
  selected,
  onPress,
  icon,
  logo,
  disabled,
  radio = true,
  chevron,
}: {
  title: string;
  sub?: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: string;
  logo?: React.ReactNode;
  disabled?: boolean;
  radio?: boolean;
  chevron?: boolean;
}) {
  return (
    <Pressable
      style={[s.payOpt, selected && s.payOptOn, disabled && { opacity: 0.7 }]}
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole={radio ? 'radio' : 'button'}
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
    >
      {radio && !disabled && <View style={[s.radio, selected && s.radioOn]} />}
      {logo}
      <View style={{ flex: 1 }}>
        <T w="bold" size={15}>{title}</T>
        {!!sub && <T size={13} color={C.muted}>{sub}</T>}
      </View>
      {!!icon && <Icon name={icon} size={22} color={C.muted} />}
      {chevron && (
        <View style={flip()}>
          <Icon name="chev" size={18} color={C.muted} />
        </View>
      )}
    </Pressable>
  );
}

/* ---------------- Cancel rule (`.rule`) and cancel line (`.bk-when`) ---------------- */
export function Rule({ final, text, children }: { final?: boolean; text: string; children?: React.ReactNode }) {
  return (
    <View style={[s.rule, final && { borderColor: C.warm, backgroundColor: C.warmSoft }]}>
      <Icon name={final ? 'lock' : 'shield'} size={20} color={final ? C.warm : C.ok} />
      <View style={{ flex: 1 }}>
        <T w="bold" size={14}>{text}</T>
        {children}
      </View>
    </View>
  );
}

export function CancelLine({ booking, lang, when }: { booking: any; lang: Lang; when: (ms: number) => string }) {
  const free = booking.canCancel && booking.cancelUntil;
  const color = free ? C.muted : C.warm;
  return (
    <View style={s.bkWhen}>
      <Icon name={free ? 'shield' : 'lock'} size={14} color={color} />
      <T size={12} color={color} style={{ flexShrink: 1 }}>
        {free ? t(lang, 'bkCancelBy', { when: when(booking.cancelUntil) }) : t(lang, 'bkFinalBadge')}
      </T>
    </View>
  );
}

/* ---------------- Brush chip: the website's lime paint dab behind a forest glyph ---------------- */
export function BrushChip({ icon, size = 68 }: { icon: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size * 1.08} height={size * 1.08} viewBox="0 0 72 72" style={{ position: 'absolute' }}>
        <Path fill={C.lime} d="M10 40c2-18 14-30 32-28 12 1 24 8 28 20 4 14-2 26-16 32-16 6-30 2-38-10-4-6-6-10-6-14z" />
        <Path fill={C.lime2} opacity={0.55} d="M18 28c8-10 22-14 34-8 6 4 8 12 4 18-6 10-20 12-30 6-8-4-10-10-8-16z" />
      </Svg>
      <Icon name={icon} size={size * 0.47} color={C.brand} />
    </View>
  );
}

export function EmptyBlock({ icon, title, sub, children }: { icon: string; title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <View style={s.empty}>
      <BrushChip icon={icon} />
      <T w="bold" size={16} center style={{ marginTop: 8 }}>{title}</T>
      {!!sub && <T size={13} color={C.muted} center>{sub}</T>}
      {!!children && <View style={{ marginTop: 10, alignItems: 'center' }}>{children}</View>}
    </View>
  );
}

export function DoneHero({ icon, tone, title, sub }: { icon: string; tone: 'ok' | 'warm' | 'bad'; title: string; sub?: string }) {
  const [bg, fg] = TONES[tone];
  return (
    <View style={s.done}>
      <View style={[s.tick, { backgroundColor: bg }]}>
        <Icon name={icon} size={36} color={fg} strokeWidth={2.2} />
      </View>
      <T w="bold" size={26} center>{title}</T>
      {!!sub && <T color={C.muted} center>{sub}</T>}
    </View>
  );
}

/* ---------------- Balance card (wallet) and wallet pill (home) ---------------- */
export function BalanceCard({ label, amount, note, children }: { label: string; amount: string; note?: string; children: React.ReactNode }) {
  return (
    <LinearGradient colors={[C.ink, C.ink2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.balance}>
      <T size={13} color={C.bg} style={{ opacity: 0.85 }}>{label}</T>
      <T w="bold" size={34} color={C.bg}>{amount}</T>
      {!!note && <T size={13} color={C.bg} style={{ opacity: 0.9 }}>{note}</T>}
      <View style={s.balanceActs}>{children}</View>
    </LinearGradient>
  );
}

export function BalanceButton({ title, icon, onPress, solid }: { title: string; icon: string; onPress: () => void; solid?: boolean }) {
  const fg = solid ? C.ink : C.bg;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[s.balanceBtn, { backgroundColor: solid ? C.surface : 'rgba(255,255,255,0.15)' }]}>
      <Icon name={icon} size={17} color={fg} />
      <T w="bold" size={15} color={fg}>{title}</T>
    </Pressable>
  );
}

export function WalletPill({ label, amount, action, onPress, onAction }: { label: string; amount: string; action: string; onPress: () => void; onAction: () => void }) {
  return (
    <Pressable style={s.pill} onPress={onPress} accessibilityRole="button">
      <Icon name="wallet" size={26} color={C.bg} />
      <View style={{ flex: 1 }}>
        <T size={12} color={C.bg} style={{ opacity: 0.8 }}>{label}</T>
        <T w="bold" size={20} color={C.bg}>{amount}</T>
      </View>
      <Pressable style={s.pillBtn} onPress={onAction} accessibilityRole="button">
        <Icon name="plus" size={16} color={C.bg} />
        <T w="bold" size={14} color={C.bg}>{action}</T>
      </Pressable>
    </Pressable>
  );
}

/* ---------------- Bottom sheet dialog (`.dialog`) ---------------- */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title?: string; onClose?: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => onClose?.()} statusBarTranslucent>
      <KeyboardAvoidingView style={[s.scrim, dirStyle()]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="" />
        <View style={[s.dialog, { paddingBottom: 18 + insets.bottom }]}>
          <View style={s.handle} />
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            {!!title && <T w="bold" size={19} style={{ marginBottom: 8 }}>{title}</T>}
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ---------------- Toast ---------------- */
const ToastCtx = createContext<(m: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const insets = useSafeAreaInsets();
  const show = useCallback((m: string) => {
    clearTimeout(timer.current);
    setMsg(m);
    timer.current = setTimeout(() => setMsg(''), 3000);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {!!msg && (
        <View pointerEvents="none" style={[s.toast, dirStyle(), { bottom: insets.bottom + theme.control.tabbar + 24 }]} accessibilityLiveRegion="polite">
          <T size={14} color={C.bg}>{msg}</T>
        </View>
      )}
    </ToastCtx.Provider>
  );
}

/** Day chips (patterns.css `.days`): one day, selected, or not bookable. */
export function DayChips({
  days,
}: {
  days: {
    key: string;
    title: string;
    sub: string;
    note?: string;
    noteColor?: string;
    selected: boolean;
    disabled: boolean;
    onPress: () => void;
  }[];
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.daysBar} contentContainerStyle={s.days}>
      {days.map((d) => (
        <Pressable
          key={d.key}
          style={[s.day, d.disabled && s.dayOff, d.selected && s.dayOn]}
          disabled={d.disabled}
          onPress={d.onPress}
          accessibilityRole="button"
          accessibilityState={{ selected: d.selected, disabled: d.disabled }}
        >
          <T w="bold" size={14} color={d.disabled ? C.muted : C.ink}>{d.title}</T>
          <T size={12} color={C.muted}>{d.sub}</T>
          {!!d.note && <T size={12} color={d.noteColor ?? C.muted}>{d.note}</T>}
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** Amount chips (patterns.css `.amounts`): a preset, or the "other" chip. */
export function AmountChips({
  amounts,
  selected,
  other,
  otherLabel,
  onPick,
  onOther,
}: {
  amounts: { value: number; label: string }[];
  selected: number;
  other: boolean;
  otherLabel: string;
  onPick: (value: number) => void;
  onOther: () => void;
}) {
  return (
    <View style={s.amounts}>
      {amounts.map((a) => {
        const on = !other && selected === a.value;
        return (
          <Pressable
            key={a.value}
            style={[s.amount, on && s.amountOn]}
            onPress={() => onPick(a.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
          >
            <T w="bold" color={on ? C.brand : C.ink}>{a.label}</T>
          </Pressable>
        );
      })}
      <Pressable
        style={[s.amount, s.amountWide, other && s.amountOn]}
        onPress={onOther}
        accessibilityRole="button"
        accessibilityState={{ selected: other }}
      >
        <T w="bold" color={other ? C.brand : C.ink}>{otherLabel}</T>
      </Pressable>
    </View>
  );
}

/** Plan comparison (patterns.css `.compare`): columns, the recommended one in lime. */
export function PlanCompare({
  columns,
  rows,
  bestId,
  recommended,
}: {
  columns: { id: string; title: string }[];
  rows: { label: string; cells: string[] }[];
  bestId?: string;
  recommended: string;
}) {
  return (
    <View>
      <View style={s.tableRow}>
        {columns.map((c) => (
          <View key={c.id} style={[s.cell, s.head, c.id === bestId && s.hot, c.id === bestId && s.hotTop]}>
            {c.id === bestId && <T w="bold" size={11} color={C.brand} center>{recommended}</T>}
            <T w="bold" center>{c.title}</T>
          </View>
        ))}
      </View>
      {rows.map((row, i) => (
        <View key={row.label} style={s.group}>
          <T w="semibold" size={12} color={C.muted} style={{ paddingHorizontal: 6, paddingTop: 8 }}>{row.label}</T>
          <View style={s.tableRow}>
            {columns.map((c, col) => (
              <View key={c.id} style={[s.cell, c.id === bestId && s.hot, c.id === bestId && i === rows.length - 1 && s.hotBottom]}>
                <T w="bold" size={14} center>{row.cells[col]}</T>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const card = theme.shadows.card as object;
const s = StyleSheet.create({
  daysBar: { marginHorizontal: -18, flexGrow: 0, marginBottom: 6 },
  days: { paddingHorizontal: 18, gap: 10, paddingVertical: 2 },
  day: { minWidth: 112, borderWidth: 2, borderColor: C.line, backgroundColor: C.surface, borderRadius: R.md, padding: 11 },
  dayOn: { borderColor: C.brand },
  dayOff: { backgroundColor: C.surface2, opacity: 0.7 },
  amounts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  amount: { flexBasis: '30%', flexGrow: 1, minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  amountWide: { flexBasis: '62%' },
  amountOn: { borderColor: C.brand, backgroundColor: C.brandSoft },
  tableRow: { flexDirection: 'row' },
  group: { borderTopWidth: 1, borderTopColor: C.line },
  cell: { flex: 1, paddingVertical: 8, paddingHorizontal: 4, justifyContent: 'center', alignItems: 'center' },
  head: { justifyContent: 'flex-end', paddingTop: 12 },
  hot: { backgroundColor: C.limeSoft },
  hotTop: { borderTopStartRadius: R.md, borderTopEndRadius: R.md },
  hotBottom: { borderBottomStartRadius: R.md, borderBottomEndRadius: R.md },
  topbar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 10, minHeight: 58 },
  ib: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  ibFloat: { borderWidth: 0, backgroundColor: 'rgba(255,255,255,0.92)' },
  dot: { position: 'absolute', top: 8, end: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: C.warm, borderWidth: 1.5, borderColor: C.surface },
  section: { marginTop: 22, marginBottom: 10 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 1, borderRadius: R.pill, borderWidth: 1, borderColor: 'transparent', alignSelf: 'flex-start' },
  photo: { overflow: 'hidden', backgroundColor: C.brandSoft },
  photoFallback: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: C.brandSoft },
  gcard: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, overflow: 'hidden', marginBottom: 14 },
  saveAt: { position: 'absolute', top: 8, end: 8 },
  tags: { position: 'absolute', top: 10, start: 10, flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  gbody: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, gap: 2 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, alignItems: 'center' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6 },
  list: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: R.md, overflow: 'hidden', marginBottom: 14 },
  listLine: { borderBottomWidth: 1, borderBottomColor: C.line },
  li: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, minHeight: 56 },
  liIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: R.md, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 5 },
  sumTotal: { borderTopWidth: 1, borderTopColor: C.line, borderStyle: 'solid', marginTop: 6, paddingTop: 12 },
  kv: { flexDirection: 'row', gap: 12, marginBottom: 6 },
  payOpt: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.surface, borderRadius: R.md, padding: 13, marginBottom: 10 },
  payOptOn: { borderColor: C.brand },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: C.line },
  radioOn: { borderWidth: 6, borderColor: C.brand },
  rule: { flexDirection: 'row', gap: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: R.md, paddingVertical: 12, paddingHorizontal: 14, marginVertical: 10 },
  bkWhen: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  empty: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20, gap: 4 },
  done: { alignItems: 'center', paddingVertical: 12, gap: 6, marginBottom: 12 },
  tick: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  balance: { borderRadius: R.lg, padding: 20, marginBottom: 14, gap: 4 },
  balanceActs: { flexDirection: 'row', gap: 10, marginTop: 12 },
  balanceBtn: { flex: 1, minHeight: 44, borderRadius: R.md, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.brand, borderRadius: R.md, paddingVertical: 12, paddingHorizontal: 16, marginBottom: 8 },
  pillBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 10, minHeight: 38, paddingHorizontal: 12 },
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  dialog: { backgroundColor: C.surface, borderTopStartRadius: theme.control.sheetRadius, borderTopEndRadius: theme.control.sheetRadius, paddingHorizontal: 18, paddingTop: 10, maxHeight: '85%' },
  handle: { width: 40, height: 4, borderRadius: 999, backgroundColor: C.line, alignSelf: 'center', marginBottom: 14 },
  toast: { position: 'absolute', start: 16, end: 16, backgroundColor: C.ink, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16, ...card, elevation: 8 },
});

export const patterns = StyleSheet.create({
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fontBold: { fontFamily: F.bold },
});
