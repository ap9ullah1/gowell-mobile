import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../../design/text';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Btn, C, F, alpha } from '../../../design';
import { t } from '../../../i18n';
import { useApp } from '../../../store';
import { useAuth } from '../../../features/auth/AuthProvider';
import type { AuthRoutes } from '../../../features/auth/types';
import { BRAND } from '../../../../shared/core/src/brand.js';

/** First screen: create an account, or sign in. */
export function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { lang, setLang } = useApp();
  const { clearFeedback } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<AuthRoutes>>();
  const open = (step: keyof AuthRoutes) => {
    clearFeedback();
    nav.navigate(step);
  };
  return (
    <View style={styles.welcome}>
      <Image source={require('../../../../assets/welcome.jpg')} style={styles.welcomePhoto} resizeMode="cover" />
      <LinearGradient
        colors={[alpha(C.ink, 0.15), alpha(C.ink, 0.15), alpha(C.ink, 0.85)]}
        locations={[0, 0.2, 0.72]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.welcomeTop, { direction: lang === 'ar' ? 'rtl' : 'ltr', top: insets.top + 8 }]}>
        <View style={styles.logoRow}>
          <Image source={require('../../../../assets/brand-mark.png')} style={styles.logoMark} />
          <Text style={styles.logoText}>{BRAND.name[lang]}</Text>
        </View>
        <Pressable style={styles.langBtn} onPress={() => setLang(lang === 'ar' ? 'en' : 'ar')} accessibilityRole="button">
          <Text style={styles.langBtnText}>{t(lang, 'langSwitch')}</Text>
        </Pressable>
      </View>
      <View style={[styles.welcomeIn, { paddingBottom: 30 + insets.bottom }]}>
        <Text style={styles.welcomeTitle}>{t(lang, 'wTitle')}</Text>
        <Text style={styles.welcomeSub}>{t(lang, 'wSub')}</Text>
        <Btn title={t(lang, 'wCreate')} onPress={() => open('Signup')} />
        <Pressable style={styles.welcomeSecondary} onPress={() => open('Login')} accessibilityRole="button">
          <Text style={styles.welcomeSecondaryText}>{t(lang, 'wLogin')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  welcome: { flex: 1, backgroundColor: C.ink },
  welcomePhoto: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, width: '100%', height: '100%' },
  welcomeTop: {
    position: 'absolute',
    start: 20,
    end: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoMark: { width: 34, height: 34 },
  logoText: { fontFamily: F.bold, fontSize: 20, color: C.bg },
  langBtn: {
    backgroundColor: alpha(C.surface, 0.18),
    borderWidth: 1,
    borderColor: alpha(C.surface, 0.35),
    borderRadius: 12,
    minHeight: 38,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnText: { fontFamily: F.semibold, fontSize: 14, color: C.bg },
  welcomeIn: { position: 'relative', zIndex: 2, marginTop: 'auto', paddingHorizontal: 22, paddingTop: 24, paddingBottom: 30 },
  welcomeTitle: { fontFamily: F.bold, fontSize: 32, lineHeight: 40, color: C.bg, marginBottom: 8 },
  welcomeSub: { fontFamily: F.regular, fontSize: 15, lineHeight: 23, color: alpha(C.surface, 0.9), marginBottom: 22 },
  welcomeSecondary: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: alpha(C.surface, 0.35),
    backgroundColor: alpha(C.surface, 0.14),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  welcomeSecondaryText: { fontFamily: F.bold, fontSize: 16, color: C.bg },
});
