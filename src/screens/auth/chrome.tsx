import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { C, F, Icon } from '../../components';
import { t, uiDir, type Lang } from '../../i18n';
import { useAuth } from '../../features/auth/AuthProvider';
import type { AuthRoutes } from '../../features/auth/types';

const isRtl = () => uiDir() === 'rtl';

/** Round bordered back button, same as the web member app's top bar. */
function BackBtn({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={authStyles.ib}>
      <View style={isRtl() ? authStyles.flip : undefined}>
        <Icon name="back" size={20} color={C.ink} />
      </View>
    </Pressable>
  );
}

export function AuthTopBar({ lang, backTo }: { lang: Lang; backTo: keyof AuthRoutes }) {
  const nav = useNavigation<NativeStackNavigationProp<AuthRoutes>>();
  const { clearFeedback } = useAuth();
  return (
    <View style={[authStyles.topbar, { direction: lang === 'ar' ? 'rtl' : 'ltr' }]}>
      <BackBtn
        label={t(lang, 'back')}
        onPress={() => {
          clearFeedback();
          nav.navigate(backTo);
        }}
      />
    </View>
  );
}

export const authStyles = StyleSheet.create({
  topbar: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, marginBottom: 4 },
  ib: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flip: { transform: [{ scaleX: -1 }] },
  label: { fontFamily: F.semibold, fontSize: 13, color: C.ink, marginBottom: 6 },
  fieldGap: { marginBottom: 14 },
  errText: { fontFamily: F.regular, fontSize: 13, color: C.bad, marginTop: 5 },
  hintText: { fontFamily: F.regular, fontSize: 12.5, color: C.muted, marginTop: 5 },
  centerText: { textAlign: 'center' },
  centerSmall: { fontFamily: F.regular, fontSize: 13, color: C.muted, textAlign: 'center', marginTop: 14 },
  link: { fontFamily: F.semibold, color: C.accent },
});
