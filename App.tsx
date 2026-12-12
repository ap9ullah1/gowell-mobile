import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
  useFonts,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/store';
import { C, ErrorState, Loading, dirStyle, ToastProvider } from './src/design';
import { RootNavigator } from './src/navigation/RootNavigator';
import { UpdateGate } from './src/features/app/UpdateGate';
import { CrashBoundary } from './src/features/app/CrashBoundary';
import { AuthNavigator } from './src/screens/auth/AuthNavigator';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { ready, me, lang, stranded, refreshAll } = useApp();
  return (
    <View style={[styles.root, dirStyle()]}>
      <StatusBar style="dark" />
      <CrashBoundary>
        <ToastProvider>
          {!ready ? <Loading lang={lang} /> : me ? <RootNavigator /> : stranded ? <ErrorState lang={lang} onRetry={refreshAll} /> : <AuthNavigator />}
          <UpdateGate />
        </ToastProvider>
      </CrashBoundary>
    </View>
  );
}

export default function App() {
  // The design tokens name these four faces; load them before first paint so
  // no screen ever falls back to a system font (COMPONENTS.md §1).
  const [fontsLoaded, fontError] = useFonts({
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
  });
  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, fontError]);
  if (!fontsLoaded && !fontError) return null; // native splash stays up
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
});
