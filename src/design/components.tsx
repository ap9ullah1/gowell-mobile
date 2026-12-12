/**
 * The native design system: frontend/packages/design/COMPONENTS.md §2
 * (components.css). Tokens only, from tokens.native.js. Screens import
 * these; they do not draw their own buttons, fields or cards.
 */
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { Text, TextInput } from './text';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../shared/design/tokens.native.js';
import { t, uiDir, type Lang } from '../i18n';
import { API_BASE } from '../api';

/**
 * Text starts at the reading side of the shown language, like the web. Inside a
 * right-to-left layout React Native swaps left and right, so 'left' means
 * "start" in both directions (every screen carries `dirStyle`).
 */
export const dirAlign = () => ({ textAlign: 'left', writingDirection: uiDir() }) as const;
/** Text inputs are not swapped by the layout direction, so they name the side. */
export const dirInput = () =>
  ({ textAlign: uiDir() === 'rtl' ? 'right' : 'left', writingDirection: uiDir() }) as const;
/** Mirrors layout by the language on screen, even before the process direction has caught up. */
export const dirStyle = () => ({ direction: uiDir() }) as const;

/* ---------------- Text: one place for font, size, colour and direction ---------------- */
type TProps = {
  children: React.ReactNode;
  /** weight */
  w?: 'regular' | 'medium' | 'semibold' | 'bold';
  size?: number;
  color?: string;
  center?: boolean;
  /** Numbers and codes that must stay left to right. */
  ltr?: boolean;
  lines?: number;
  style?: object;
  onPress?: () => void;
};
export function T({ children, w = 'regular', size = 15, color = theme.colors.ink, center, ltr, lines, style, onPress }: TProps) {
  return (
    <Text
      numberOfLines={lines}
      onPress={onPress}
      style={[
        { fontFamily: theme.fonts[w], fontSize: size, lineHeight: Math.round(size * 1.55), color },
        dirAlign(),
        ltr && { writingDirection: 'ltr' as const },
        center && { textAlign: 'center' as const },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/**
 * Native components, one per row of frontend/packages/design/COMPONENTS.md §2.
 * Values come only from the synced design tokens (tokens.native.js): white
 * page, forest brand, the orange gradient only on the one main action,
 * 52px touch controls, IBM Plex Sans Arabic. Icons are the member app's own
 * stroke set (frontend/app/assets/app.js `P`, stroke 1.9, round caps) — the
 * same paths the web app draws, rendered with react-native-svg.
 */
export const C = theme.colors;
export const R = theme.radius;
export const F = theme.fonts;
/** A design colour at some opacity (for overlays and glass): the colour is always a token, never a literal. */
export const alpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

/* ---------------- Icons (member-app set, 24x24 stroke 1.9) ---------------- */
const P: Record<string, string> = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M16 13h2M3 10h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  chevD: '<path d="m6 9 6 6 6-6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  pin: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor" stroke="none"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bld: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4"/>',
  building: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4"/>',
  gift: '<rect x="3" y="8" width="18" height="4"/><path d="M5 12v9h14v-9M12 8v13M12 8S10 3 7.5 4.5 9 8 12 8zm0 0s2-5 4.5-3.5S15 8 12 8z"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  out: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  ticket: '<path d="M3 9a2 2 0 0 0 0 6v3h18v-3a2 2 0 0 1 0-6V6H3z"/><path d="M13 6v12" stroke-dasharray="2 2"/>',
  crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
  chat: '<path d="M4 5.5h16v10H9l-5 4v-14Z"/><path d="M8 9.5h8M8 12.5h5"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.5 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  dumbbell: '<path d="M6.5 8v8M17.5 8v8M3.5 10.5v3M20.5 10.5v3M6.5 12h11"/>',
  key: '<circle cx="8" cy="14" r="3.5"/><path d="m10.5 11.5 8-8M15 7l2.5 2.5M13 9l2 2"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  nav: '<path d="M3 11l18-8-8 18-2-8z"/>',
  snow: '<path d="M12 2v20M4 6l16 12M20 6L4 18"/>',
  drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
  car: '<path d="M5 16V11l2-5h10l2 5v5M5 16h14M5 16v2M19 16v2"/><circle cx="8" cy="13" r="1"/><circle cx="16" cy="13" r="1"/>',
  spark: '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
  flame: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-3-2 2-3 4-3 7a6 6 0 0 0 6 6z"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  heartOn: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z" fill="currentColor"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
};

type IconPart = { el: 'path' | 'circle' | 'rect'; attrs: Record<string, string> };
function parseIcon(markup: string): IconPart[] {
  const parts: IconPart[] = [];
  const re = /<(path|circle|rect)\s+([^>]*?)\/>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markup))) {
    const attrs: Record<string, string> = {};
    const are = /([\w-]+)="([^"]*)"/g;
    let a: RegExpExecArray | null;
    while ((a = are.exec(m[2]))) attrs[a[1]] = a[2];
    parts.push({ el: m[1] as IconPart['el'], attrs });
  }
  return parts;
}
const iconCache = new Map<string, IconPart[]>();

export function Icon({
  name,
  size = 22,
  color = C.ink,
  strokeWidth = 1.9,
}: {
  name: keyof typeof P | string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const markup = P[name as string];
  if (!markup) return null;
  let parts = iconCache.get(markup);
  if (!parts) {
    parts = parseIcon(markup);
    iconCache.set(markup, parts);
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {parts.map((p, i) => {
        const filled = p.attrs.fill === 'currentColor';
        const common = {
          stroke: filled ? 'none' : color,
          strokeWidth,
          strokeLinecap: 'round' as const,
          strokeLinejoin: 'round' as const,
          fill: filled ? color : 'none',
          strokeDasharray: p.attrs['stroke-dasharray'],
        };
        if (p.el === 'circle')
          return <Circle key={i} cx={p.attrs.cx} cy={p.attrs.cy} r={p.attrs.r} {...common} />;
        if (p.el === 'rect')
          return (
            <Rect
              key={i}
              x={p.attrs.x}
              y={p.attrs.y}
              width={p.attrs.width}
              height={p.attrs.height}
              rx={p.attrs.rx}
              {...common}
            />
          );
        return <Path key={i} d={p.attrs.d} {...common} />;
      })}
    </Svg>
  );
}

/* ---------------- Screen shell ---------------- */
export function Screen({
  children,
  onRefresh,
  header,
  footer,
  tab,
  bleed,
  gap,
  onScrollY,
}: {
  children: React.ReactNode;
  onRefresh?: () => Promise<unknown>;
  /** Fixed above the scroll (the web's top bar or greeting). */
  header?: React.ReactNode;
  /** Sticky bottom bar, like the web member app's `.footer`: the main action stays reachable without scrolling. */
  footer?: React.ReactNode;
  /** A tab screen: the tab bar already keeps the bottom safe area. */
  tab?: boolean;
  /** Content runs to the screen edges and under the status bar (gym photos). */
  bleed?: boolean;
  gap?: number;
  onScrollY?: (y: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const bottom = tab ? 0 : insets.bottom;
  return (
    <KeyboardAvoidingView
      style={[styles.screen, dirStyle(), { paddingTop: bleed ? 0 : insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {header}
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[
          !bleed && styles.screenContent,
          { paddingBottom: footer ? 24 : 32 + bottom, gap },
        ]}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onScroll={onScrollY ? (e) => onScrollY(e.nativeEvent.contentOffset.y) : undefined}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              tintColor={C.brand}
              colors={[C.brand]}
              onRefresh={async () => {
                setRefreshing(true);
                try {
                  await onRefresh();
                } catch {
                  /* the screen keeps its last data; error states cover the rest */
                } finally {
                  setRefreshing(false);
                }
              }}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: 14 + bottom }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

/** One error shape for every screen: the server's words plus a way back. The retry spins while it works, so it never looks dead. */
export function ErrorState({ lang, onRetry, message }: { lang: Lang; onRetry: () => unknown; message?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <View style={styles.center}>
      <T color={C.muted} center>{message ?? t(lang, 'err_network')}</T>
      {__DEV__ && <T size={12} color={C.muted} center ltr>{API_BASE}</T>}
      <Btn
        title={t(lang, 'tuRetry')}
        kind="secondary"
        loading={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await onRetry();
          } catch {
            /* the error state stays; the person can try again */
          } finally {
            setBusy(false);
          }
        }}
      />
    </View>
  );
}

export function Title({ children }: { children: React.ReactNode }) {
  return <Text style={[styles.title, dirAlign()]}>{children}</Text>;
}

export function Sub({ children }: { children: React.ReactNode }) {
  return <Text style={[styles.sub, dirAlign()]}>{children}</Text>;
}

export function Banner({
  children,
  tone = 'info',
}: {
  children: React.ReactNode;
  tone?: 'info' | 'ok' | 'bad' | 'warm';
}) {
  const bg = tone === 'ok' ? C.okSoft : tone === 'bad' ? C.badSoft : tone === 'warm' ? C.warmSoft : C.infoSoft;
  const fg = tone === 'ok' ? C.ok : tone === 'bad' ? C.bad : tone === 'warm' ? C.warm : C.info;
  return (
    <View style={[styles.banner, { backgroundColor: bg }]}>
      <Text style={[styles.bannerText, dirAlign(), { color: fg }]}>{children}</Text>
    </View>
  );
}

/* ---------------- Button: orange gradient is only for the main action ---------------- */
export function Btn({
  title,
  onPress,
  kind = 'primary',
  disabled,
  loading,
  small,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'danger-solid' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  icon?: string;
  /** Layout only (flex, margins). */
  style?: object;
}) {
  const off = disabled || loading;
  const content = (color: string) =>
    loading ? (
      <ActivityIndicator color={color} />
    ) : (
      <>
        {!!icon && <Icon name={icon} size={small ? 17 : 19} color={color} />}
        <Text
          style={[
            styles.btnText,
            small && styles.btnTextSm,
            { color },
          ]}
        >
          {title}
        </Text>
      </>
    );
  if (kind === 'primary') {
    return (
      <Pressable
        onPress={onPress}
        disabled={off}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!off, busy: !!loading }}
        style={[styles.btnWrap, off && styles.btnOff, small && styles.btnAuto, style]}
      >
        <LinearGradient
          colors={[...theme.gradients.cta.colors]}
          locations={[...theme.gradients.cta.locations]}
          start={theme.gradients.cta.start}
          end={theme.gradients.cta.end}
          style={[styles.btn, styles.btnPrimary, small && styles.btnSm]}
        >
          {content(C.ctaFg)}
        </LinearGradient>
      </Pressable>
    );
  }
  const box =
    kind === 'danger-solid'
      ? styles.btnDangerSolid
      : kind === 'danger'
        ? styles.btnDanger
        : kind === 'ghost'
          ? styles.btnGhost
          : styles.btnSecondary;
  const color =
    kind === 'danger-solid' ? C.bg : kind === 'danger' ? C.bad : kind === 'ghost' ? C.brand : C.ink;
  return (
    <Pressable
      style={[styles.btn, styles.btnWrap, box, small && styles.btnSm, small && styles.btnAuto, off && styles.btnOff, style]}
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
    >
      {content(color)}
    </Pressable>
  );
}

/* ---------------- Field: 52px input, focus/error/valid states ---------------- */
export function Field({
  label,
  value,
  onChangeText,
  secure,
  keyboard,
  placeholder,
  multiline,
  error,
  hint,
  ltr,
  icon,
  editable = true,
  autoComplete,
  textContentType,
  capitalize,
  maxLength,
}: {
  label?: string;
  value: string;
  onChangeText: (v: string) => void;
  secure?: boolean;
  keyboard?: 'default' | 'email-address' | 'phone-pad' | 'numeric' | 'number-pad';
  placeholder?: string;
  multiline?: boolean;
  error?: string;
  hint?: string;
  ltr?: boolean;
  icon?: string;
  editable?: boolean;
  autoComplete?: 'name' | 'email' | 'tel' | 'new-password' | 'current-password' | 'off';
  textContentType?: 'name' | 'emailAddress' | 'telephoneNumber' | 'newPassword' | 'password' | 'oneTimeCode' | 'none';
  capitalize?: 'none' | 'words' | 'characters' | 'sentences';
  maxLength?: number;
}) {
  const [show, setShow] = useState(false);
  const [focus, setFocus] = useState(false);
  return (
    <View style={styles.fieldWrap}>
      {!!label && <Text style={[styles.fieldLabel, dirAlign()]}>{label}</Text>}
      <View>
        <TextInput
          style={[
            styles.field,
            multiline && styles.fieldMulti,
            secure && styles.fieldSecure,
            !!icon && styles.fieldWithIcon,
            focus && !error && styles.fieldFocus,
            !!error && styles.fieldError,
            !!error && focus && styles.fieldErrorFocus,
            ltr && styles.ltr,
            !editable && styles.fieldDisabled,
            !ltr && dirInput(),
          ]}
          value={value}
          onChangeText={onChangeText}
          editable={editable}
          secureTextEntry={secure && !show}
          keyboardType={keyboard ?? 'default'}
          placeholder={placeholder}
          placeholderTextColor={C.muted}
          autoCapitalize={capitalize ?? 'none'}
          autoCorrect={false}
          maxLength={maxLength}
          accessibilityLabel={label ?? placeholder}
          multiline={multiline}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          autoComplete={autoComplete}
          textContentType={textContentType}
        />
        {!!icon && (
          <View style={styles.fieldIcon} pointerEvents="none">
            <Icon name={icon} size={19} color={C.muted} />
          </View>
        )}
        {secure && (
          <Pressable
            style={styles.eye}
            onPress={() => setShow(!show)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityState={{ selected: show }}
          >
            <Icon name={show ? 'eyeOff' : 'eye'} size={20} color={C.muted} />
          </Pressable>
        )}
      </View>
      {!!error && <Text style={[styles.err, dirAlign()]}>{error}</Text>}
      {!error && !!hint && <Text style={[styles.hint, dirAlign()]}>{hint}</Text>}
    </View>
  );
}

/** Field error line (`.err`): red, 13px, under the field. */
export function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return <Text style={[styles.err, dirAlign()]}>{children}</Text>;
}

/* ---------------- Select: input look + searchable bottom-sheet list (ui.js `.ui-list`) ---------------- */
export function SelectField({
  label,
  value,
  placeholder,
  options,
  onPick,
  error,
  hint,
  lang,
}: {
  label?: string;
  value?: string;
  placeholder: string;
  options: { id: string; label: string; alt?: string }[];
  onPick: (id: string) => void;
  error?: string;
  hint?: string;
  lang?: Lang;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const selected = options.find((o) => o.id === value);
  const searchable = options.length > 8;
  const needle = q.trim().toLowerCase();
  const shown = needle
    ? options.filter((o) => o.label.toLowerCase().includes(needle) || (o.alt ?? '').toLowerCase().includes(needle))
    : options;
  const close = () => {
    setOpen(false);
    setQ('');
  };
  return (
    <View style={styles.fieldWrap}>
      {!!label && <Text style={[styles.fieldLabel, dirAlign()]}>{label}</Text>}
      <Pressable
        style={[styles.field, styles.selectBox, !!error && styles.fieldError]}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
      >
        <Text style={[styles.selectText, !selected && { color: C.muted }]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <Icon name="chevD" size={16} color={C.muted} strokeWidth={2.2} />
      </Pressable>
      {!!error && <Text style={[styles.err, dirAlign()]}>{error}</Text>}
      {!error && !!hint && <Text style={[styles.hint, dirAlign()]}>{hint}</Text>}
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View style={[styles.scrim, dirStyle()]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            {!!label && <Text style={styles.sheetTitle}>{label}</Text>}
            {searchable && !!lang && (
              <View style={styles.searchBar}>
                <Icon name="search" size={18} color={C.muted} />
                <TextInput
                  style={[styles.searchInput, dirInput()]}
                  value={q}
                  onChangeText={setQ}
                  placeholder={t(lang, 'searchPh')}
                  placeholderTextColor={C.muted}
                  autoCorrect={false}
                />
              </View>
            )}
            <FlatList
              data={shown}
              keyExtractor={(o) => o.id}
              style={styles.optionList}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={30}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.option}
                  onPress={() => {
                    onPick(item.id);
                    close();
                  }}
                >
                  <Text style={[styles.optionText, item.id === value && styles.optionOn]}>{item.label}</Text>
                  {item.id === value && <Icon name="check" size={16} color={C.ink} strokeWidth={2.6} />}
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ---------------- Date field: day, month and year pickers (no typing) ---------------- */
const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate();
/** A date as YYYY-MM-DD picked from three lists, never typed: the value is empty until all three are chosen, so the server only ever sees a real date.
 *  Month names come from the phone's locale with Western digits; years run newest first from `maxYear` down to `minYear`. */
export function DateField({
  label,
  value,
  onChange,
  lang,
  error,
  hint,
  minYear,
  maxYear,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  lang: Lang;
  error?: string;
  hint?: string;
  minYear: number;
  maxYear: number;
}) {
  const [y0, m0, d0] = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-') : ['', '', ''];
  const [parts, setParts] = useState({ y: y0, m: m0, d: d0 });
  const loc = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
  const set = (patch: Partial<typeof parts>) => {
    const next = { ...parts, ...patch };
    if (next.y && next.m && next.d && Number(next.d) > daysIn(Number(next.y), Number(next.m))) next.d = '';
    setParts(next);
    onChange(next.y && next.m && next.d ? `${next.y}-${next.m}-${next.d}` : '');
  };
  const months = Array.from({ length: 12 }, (_, i) => ({
    id: String(i + 1).padStart(2, '0'),
    label: new Date(2000, i, 1).toLocaleDateString(loc, { month: 'long' }),
  }));
  const max = parts.y && parts.m ? daysIn(Number(parts.y), Number(parts.m)) : 31;
  const days = Array.from({ length: max }, (_, i) => ({ id: String(i + 1).padStart(2, '0'), label: String(i + 1) }));
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => ({ id: String(maxYear - i), label: String(maxYear - i) }));
  return (
    <View style={styles.fieldWrap}>
      {!!label && <Text style={[styles.fieldLabel, dirAlign()]}>{label}</Text>}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1.45 }}><SelectField value={parts.d} placeholder={t(lang, 'bdDay')} options={days} onPick={(d) => set({ d })} error={error ? ' ' : undefined} lang={lang} /></View>
        <View style={{ flex: 1.9 }}><SelectField value={parts.m} placeholder={t(lang, 'bdMonth')} options={months} onPick={(m) => set({ m })} error={error ? ' ' : undefined} lang={lang} /></View>
        <View style={{ flex: 1.45 }}><SelectField value={parts.y} placeholder={t(lang, 'bdYear')} options={years} onPick={(y) => set({ y })} error={error ? ' ' : undefined} lang={lang} /></View>
      </View>
      {!!error && <Text style={[styles.err, dirAlign()]}>{error}</Text>}
      {!error && !!hint && <Text style={[styles.hint, dirAlign()]}>{hint}</Text>}
    </View>
  );
}

/* ---------------- Segmented control (`.seg`) ---------------- */
export function Seg({
  options,
  value,
  onPick,
}: {
  options: { id: string; label: string }[];
  value: string;
  onPick: (id: string) => void;
}) {
  return (
    <View style={styles.seg}>
      {options.map((o) => (
        <Pressable
          key={o.id}
          style={[styles.segBtn, value === o.id && styles.segOn]}
          onPress={() => onPick(o.id)}
          accessibilityRole="button"
          accessibilityState={{ selected: value === o.id }}
        >
          <Text style={[styles.segText, value === o.id && styles.segTextOn]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/* ---------------- Chips (`.chip`): selected is ink, not brand tint ---------------- */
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
          accessibilityRole="button"
          accessibilityState={{ selected: value === o.id }}
        >
          <Text style={[styles.chipText, value === o.id && styles.chipTextOn]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/* ---------------- Checkbox row (`.check`) ---------------- */
export function CheckRow({
  checked,
  onToggle,
  children,
  error,
}: {
  checked: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <View>
      <Pressable style={styles.check} onPress={onToggle} accessibilityRole="checkbox" accessibilityState={{ checked }}>
        <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
          {checked && <Icon name="check" size={13} color={C.lime} strokeWidth={2.6} />}
        </View>
        <Text style={[styles.checkText, dirAlign()]}>{children}</Text>
      </Pressable>
      {!!error && <Text style={[styles.err, dirAlign()]}>{error}</Text>}
    </View>
  );
}

/* ---------------- One-time code boxes (`.otp`) ---------------- */
export function OtpInput({
  value,
  onChange,
  invalid,
  onComplete,
}: {
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  onComplete?: (v: string) => void;
}) {
  const refs = useRef<any[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');
  const setAt = (i: number, raw: string) => {
    const d = raw.replace(/\D/g, '');
    let next = value;
    if (d.length > 1) {
      // A pasted/typed full code fills every box at once.
      next = (value.slice(0, i) + d).slice(0, 6);
      onChange(next);
      if (next.length === 6) onComplete?.(next);
      else refs.current[Math.min(next.length, 5)]?.focus();
      return;
    }
    next = (value.slice(0, i) + d + value.slice(i + 1)).slice(0, 6);
    if (!d && i < value.length) next = value.slice(0, i) + value.slice(i + 1);
    onChange(next);
    if (d && i < 5) refs.current[i + 1]?.focus();
    if (next.length === 6 && d) onComplete?.(next);
  };
  return (
    <View style={styles.otp}>
      {digits.map((d, i) => (
        <TextInput
          key={i}
          ref={(r) => {
            refs.current[i] = r;
          }}
          style={[styles.otpBox, invalid && styles.otpBoxBad]}
          value={d}
          onChangeText={(v) => setAt(i, v)}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus();
          }}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          selectTextOnFocus
          maxLength={i === 0 ? 6 : 1}
        />
      ))}
    </View>
  );
}

/* ---------------- On/off (`.toggle`) ---------------- */
export function Toggle({ value, onChange, disabled, label }: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      trackColor={{ false: C.line, true: C.brand }}
      thumbColor={C.bg}
      ios_backgroundColor={C.line}
      accessibilityLabel={label}
    />
  );
}

/* ---------------- Card and loading ---------------- */
export function Card({
  children,
  onPress,
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: object | (object | false | undefined)[];
}) {
  const inner = <View style={[styles.card, style as object]}>{children}</View>;
  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {inner}
    </Pressable>
  );
}

export function Loading(_: { lang: Lang }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={C.brand} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  screenContent: { paddingHorizontal: 18, paddingTop: 6, flexGrow: 1 },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    backgroundColor: C.bg,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8,
    backgroundColor: C.bg,
  },
  title: { fontFamily: F.bold, fontSize: 26, color: C.ink, marginTop: 4, marginBottom: 6, writingDirection: 'auto' },
  sub: { fontFamily: F.regular, fontSize: 14, lineHeight: 21, color: C.muted, marginBottom: 18, writingDirection: 'auto' },
  banner: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 12 },
  bannerText: { fontFamily: F.regular, fontSize: 13.5, lineHeight: 20 },

  btn: {
    borderRadius: R.md,
    minHeight: theme.control.buttonMd,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space[4],
    flexDirection: 'row',
    gap: 8,
  },
  btnSm: { minHeight: theme.control.buttonSm, borderRadius: 12, paddingHorizontal: 14 },
  btnAuto: { alignSelf: 'flex-start' },
  btnPrimary: {
    /* A solid colour under the gradient, so iOS can draw the shadow cheaply. */
    backgroundColor: C.orange,
    borderWidth: 1,
    borderColor: alpha(C.forest, 0.32),
    shadowColor: C.orange,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.38,
    shadowRadius: 22,
    elevation: 6,
  },
  btnSecondary: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  btnDanger: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  btnDangerSolid: { backgroundColor: C.bad },
  btnGhost: { backgroundColor: 'transparent', minHeight: 44 },
  btnWrap: { marginBottom: 10 },
  btnOff: { opacity: 0.45 },
  btnText: { fontFamily: F.bold, fontSize: 16 },
  btnTextSm: { fontSize: 14 },

  fieldWrap: { marginBottom: 14 },
  fieldLabel: { fontFamily: F.semibold, fontSize: 13, color: C.ink, marginBottom: 6, writingDirection: 'auto' },
  field: {
    height: theme.control.input,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: R.sm,
    paddingHorizontal: 14,
    fontFamily: F.regular,
    fontSize: 16,
    color: C.ink,
    backgroundColor: C.surface,
  },
  fieldFocus: { borderColor: C.accent, borderWidth: 2, paddingHorizontal: 13 },
  fieldError: { borderColor: C.bad },
  fieldErrorFocus: { borderWidth: 2, paddingHorizontal: 13 },
  fieldDisabled: { backgroundColor: C.surface2, color: C.muted },
  fieldMulti: { height: undefined, minHeight: 96, paddingTop: 12, textAlignVertical: 'top' },
  fieldSecure: { paddingEnd: 48 },
  fieldWithIcon: { paddingStart: 42 },
  fieldIcon: { position: 'absolute', start: 12, top: 0, bottom: 0, justifyContent: 'center' },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
  eye: { position: 'absolute', end: 4, top: 0, bottom: 0, width: 44, justifyContent: 'center', alignItems: 'center' },
  hint: { fontFamily: F.regular, fontSize: 12.5, color: C.muted, marginTop: 5, writingDirection: 'auto' },
  err: { fontFamily: F.regular, fontSize: 13, color: C.bad, marginTop: 5, writingDirection: 'auto' },

  selectBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  selectText: { fontFamily: F.regular, fontSize: 16, color: C.ink, flex: 1, writingDirection: 'auto' },
  scrim: { flex: 1, backgroundColor: alpha(C.ink, 0.45), justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: C.surface,
    borderTopStartRadius: theme.control.sheetRadius,
    borderTopEndRadius: theme.control.sheetRadius,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 30,
    maxHeight: '80%',
  },
  handle: { width: 40, height: 4, borderRadius: 999, backgroundColor: C.line, alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontFamily: F.bold, fontSize: 17, color: C.ink, marginBottom: 8 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: R.sm,
    backgroundColor: C.surface,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  searchInput: { flex: 1, minWidth: 0, height: 44, fontFamily: F.regular, fontSize: 16, color: C.ink, padding: 0 },
  optionList: { maxHeight: 340, flexGrow: 0 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 48,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  optionText: { fontFamily: F.regular, fontSize: 15, color: C.ink, flex: 1, writingDirection: 'auto' },
  optionOn: { fontFamily: F.semibold },

  seg: {
    flexDirection: 'row',
    backgroundColor: C.surface2,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segBtn: { flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segOn: {
    backgroundColor: C.surface,
    shadowColor: C.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  segText: { fontFamily: F.semibold, fontSize: 14, color: C.muted },
  segTextOn: { color: C.ink },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: R.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: C.surface,
    minHeight: 38,
    justifyContent: 'center',
  },
  chipOn: { borderColor: C.ink, backgroundColor: C.ink },
  chipText: { fontFamily: F.semibold, color: C.ink, fontSize: 14 },
  chipTextOn: { color: C.bg },

  check: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginVertical: 6, minHeight: 44 },
  checkBox: {
    width: 20,
    height: 20,
    marginTop: 2,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxOn: { backgroundColor: C.brand, borderColor: C.brand },
  checkText: { fontFamily: F.regular, fontSize: 14, lineHeight: 21, color: C.ink, flex: 1, writingDirection: 'auto' },

  otp: { flexDirection: 'row', gap: 8, justifyContent: 'center', direction: 'ltr', marginVertical: 8 },
  otpBox: {
    width: 44,
    height: 54,
    padding: 0,
    textAlign: 'center',
    fontFamily: F.semibold,
    fontSize: 18,
    color: C.ink,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.surface,
  },
  otpBoxBad: { borderColor: C.bad },

  card: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: R.md,
    padding: theme.space[4],
    gap: 6,
    marginBottom: 12,
    shadowColor: C.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 1.5,
    elevation: 1,
  },
});
