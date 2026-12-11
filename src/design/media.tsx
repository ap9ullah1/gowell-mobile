/**
 * Photos: a swipeable pager, the full-screen viewer and the member's avatar.
 *
 * The pager places each picture itself instead of using a horizontal list: a
 * right-to-left process reports list positions backwards, and a language change
 * before the app reloads reports them the other way again. Here the next photo
 * is always on the reading-forward side of the language on screen.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Image, Modal, PanResponder, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, Icon, R, T, dirStyle } from './components';
import { IconButton, Photo } from './patterns';
import { photoUrl } from '../api';
import { t, uiDir, type Lang } from '../i18n';
import { initials } from '../format';

/* ---------------- Pager ---------------- */
export function Pager({
  count,
  index,
  onIndex,
  width,
  height,
  render,
  locked,
}: {
  count: number;
  index: number;
  onIndex: (i: number) => void;
  width: number;
  height: number;
  render: (i: number) => React.ReactNode;
  /** A zoomed picture keeps the finger to itself. */
  locked?: boolean;
}) {
  const sign = uiDir() === 'rtl' ? -1 : 1;
  const [offset] = useState(() => new Animated.Value(-index * width * sign));
  /* The responder is created once; it reads the current values from here. */
  const now = useRef({ count, index, width, sign, locked, onIndex });
  useLayoutEffect(() => {
    now.current = { count, index, width, sign, locked, onIndex };
  });

  useEffect(() => {
    Animated.timing(offset, { toValue: -index * width * sign, duration: 200, useNativeDriver: true }).start();
  }, [offset, index, width, sign]);

  /* eslint-disable react-hooks/refs -- the handlers run on touch, never during render; they read the latest values from the ref */
  const [pan] = useState(() => {
    const settle = (i: number) =>
      Animated.timing(offset, { toValue: -i * now.current.width * now.current.sign, duration: 200, useNativeDriver: true }).start();
    const wants = (_: unknown, g: { dx: number; dy: number; numberActiveTouches: number }) =>
      !now.current.locked && now.current.count > 1 && g.numberActiveTouches === 1 &&
      Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3;
    return PanResponder.create({
      onMoveShouldSetPanResponder: wants,
      onMoveShouldSetPanResponderCapture: wants,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        const { index: i, width: w, sign: s, count: n } = now.current;
        const past = (i === 0 && g.dx * s > 0) || (i === n - 1 && g.dx * s < 0);
        offset.setValue(-i * w * s + (past ? g.dx / 3 : g.dx));
      },
      onPanResponderRelease: (_, g) => {
        const { index: i, width: w, sign: s, count: n } = now.current;
        const step = Math.abs(g.dx) > w * 0.2 || Math.abs(g.vx) > 0.3 ? (g.dx * s < 0 ? 1 : -1) : 0;
        const next = Math.min(n - 1, Math.max(0, i + step));
        if (next !== i) now.current.onIndex(next);
        else settle(i);
      },
      onPanResponderTerminate: () => settle(now.current.index),
    });
  });
  /* eslint-enable react-hooks/refs */

  return (
    <View style={{ width, height, overflow: 'hidden' }} {...pan.panHandlers}>
      {Array.from({ length: count }, (_, i) => (
        <Animated.View
          key={i}
          style={{ position: 'absolute', top: 0, start: 0, width, height, transform: [{ translateX: Animated.add(offset, i * width * sign) }] }}
        >
          {/* Only the neighbours are drawn. */}
          {Math.abs(i - index) <= 1 ? render(i) : null}
        </Animated.View>
      ))}
    </View>
  );
}

/* ---------------- One zoomable picture ---------------- */
const MAX_ZOOM = 3;

function Zoomable({
  uri,
  label,
  width,
  height,
  active,
  onZoom,
}: {
  uri: string;
  label: string;
  width: number;
  height: number;
  active: boolean;
  onZoom: (zoomed: boolean) => void;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const [move] = useState(() => new Animated.ValueXY());
  const st = useRef({ scale: 1, x: 0, y: 0, from: 1, dist: 0, bx: 0, by: 0, tap: 0, width, height });
  useLayoutEffect(() => {
    st.current.width = width;
    st.current.height = height;
  });

  const apply = (s: number, x: number, y: number, animated?: boolean) => {
    const c = st.current;
    const k = Math.min(MAX_ZOOM, Math.max(1, s));
    const limX = (c.width * (k - 1)) / 2;
    const limY = (c.height * (k - 1)) / 2;
    c.scale = k;
    c.x = Math.min(limX, Math.max(-limX, x));
    c.y = Math.min(limY, Math.max(-limY, y));
    if (animated) {
      Animated.parallel([
        Animated.timing(scale, { toValue: k, duration: 180, useNativeDriver: true }),
        Animated.timing(move, { toValue: { x: c.x, y: c.y }, duration: 180, useNativeDriver: true }),
      ]).start();
    } else {
      scale.setValue(k);
      move.setValue({ x: c.x, y: c.y });
    }
    onZoom(k > 1.01);
  };

  useEffect(() => {
    if (!active && st.current.scale !== 1) apply(1, 0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  /* eslint-disable react-hooks/refs -- touch handlers, run after render */
  const [pan] = useState(() =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: (_, g) => g.numberActiveTouches === 2 || st.current.scale > 1.01,
        /* At normal size the pager may take a sideways swipe away from this picture. */
        onPanResponderTerminationRequest: () => st.current.scale <= 1.01,
        onPanResponderGrant: () => {
          st.current.dist = 0;
          st.current.bx = st.current.x;
          st.current.by = st.current.y;
        },
        onPanResponderMove: (e, g) => {
          const c = st.current;
          const touches = e.nativeEvent.touches;
          if (touches.length >= 2) {
            const d = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
            if (!c.dist) {
              c.dist = d;
              c.from = c.scale;
            } else apply(c.from * (d / c.dist), c.x, c.y);
          } else if (c.scale > 1.01) {
            apply(c.scale, c.bx + g.dx, c.by + g.dy);
          }
        },
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8) return;
          const time = Date.now();
          if (time - st.current.tap < 280) {
            apply(st.current.scale > 1.01 ? 1 : 2.5, 0, 0, true);
            st.current.tap = 0;
          } else st.current.tap = time;
        },
      }),
  );
  /* eslint-enable react-hooks/refs */

  return (
    <View style={{ width, height }} {...pan.panHandlers}>
      <Animated.Image
        source={{ uri }}
        resizeMode="contain"
        accessibilityLabel={label}
        style={{ width, height, transform: [{ translateX: move.x }, { translateY: move.y }, { scale }] }}
      />
    </View>
  );
}

/* ---------------- Full-screen viewer ---------------- */
export function PhotoViewer({
  photos,
  start = 0,
  label,
  visible,
  lang,
  onClose,
}: {
  photos: string[];
  start?: number;
  label: string;
  visible: boolean;
  lang: Lang;
  /** Receives the photo being looked at, so the page behind can follow. */
  onClose: (index: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(start);
  const [zoomed, setZoomed] = useState(false);
  const opened = visible ? start : -1;
  const [lastOpened, setLastOpened] = useState(opened);
  if (opened !== lastOpened) {
    setLastOpened(opened);
    if (visible) {
      setIndex(start);
      setZoomed(false);
    }
  }

  const many = photos.length > 1;
  const stage = height - insets.top - insets.bottom - 64 - (many ? 84 : 0);
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={() => onClose(index)} statusBarTranslucent>
      <View style={[s.viewer, dirStyle(), { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={s.viewerBar}>
          <IconButton icon="x" label={t(lang, 'close')} onPress={() => onClose(index)} />
          <T w="bold" size={16} lines={1} style={{ flex: 1 }}>{label}</T>
          {many && <T size={13} color={C.muted}>{t(lang, 'photoOf', { i: index + 1, n: photos.length })}</T>}
        </View>
        {visible && (
          <Pager
            count={photos.length}
            index={index}
            onIndex={(i) => {
              setZoomed(false);
              setIndex(i);
            }}
            width={width}
            height={stage}
            locked={zoomed}
            render={(i) => (
              <Zoomable
                uri={photoUrl(photos[i]) ?? ''}
                label={`${label} ${i + 1}`}
                width={width}
                height={stage}
                active={i === index}
                onZoom={setZoomed}
              />
            )}
          />
        )}
        {many && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.thumbs}>
            {photos.map((p, i) => (
              <Pressable
                key={`${i}-${p}`}
                onPress={() => {
                  setZoomed(false);
                  setIndex(i);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: i === index }}
                accessibilityLabel={t(lang, 'photoOf', { i: i + 1, n: photos.length })}
              >
                <Photo src={p} label={label} style={[s.thumb, i === index && s.thumbOn]} />
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

/* ---------------- Avatar ---------------- */
export function Avatar({
  src,
  name,
  size = 64,
  onPress,
  label,
  editable,
}: {
  src?: string | null;
  name: string;
  size?: number;
  onPress?: () => void;
  label?: string;
  /** Shows the small camera mark. */
  editable?: boolean;
}) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const uri = photoUrl(src);
  const broken = !!uri && brokenSrc === uri;
  const round = { width: size, height: size, borderRadius: size / 2 };
  const face = (
    <View style={{ width: size, height: size }}>
      {uri && !broken ? (
        <Image source={{ uri }} style={[round, s.avatarImg]} onError={() => setBrokenSrc(uri)} />
      ) : (
        <View style={[round, s.avatarBlank]}>
          <T w="bold" size={Math.round(size * 0.34)} color={C.bg} center>{initials(name)}</T>
        </View>
      )}
      {editable && (
        <View style={s.camera}>
          <Icon name="camera" size={15} color={C.brand} />
        </View>
      )}
    </View>
  );
  if (!onPress) return face;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6}>
      {face}
    </Pressable>
  );
}

const s = StyleSheet.create({
  viewer: { flex: 1, backgroundColor: C.bg },
  viewerBar: { height: 64, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  thumbs: { paddingHorizontal: 14, paddingVertical: 12, gap: 8, flexGrow: 1, justifyContent: 'center' },
  thumb: { width: 60, height: 60, borderRadius: R.sm, borderWidth: 2, borderColor: 'transparent' },
  thumbOn: { borderColor: C.brand },
  avatarImg: { backgroundColor: C.brandSoft },
  avatarBlank: { backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center' },
  camera: { position: 'absolute', bottom: 0, end: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: C.lime, borderWidth: 2, borderColor: C.bg, alignItems: 'center', justifyContent: 'center' },
});
