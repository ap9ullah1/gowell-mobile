import React from 'react';
import { StyleSheet, View } from 'react-native';
import * as Updates from 'expo-updates';
import * as Sentry from '@sentry/react-native';
import { Btn, C, T, dirStyle } from '../../design';
import { t } from '../../i18n';
import { savedOrDeviceLang } from '../../lang-boot';
import { sentryEnabled } from '../../sentry';

/**
 * The last net under every screen (MOBILE-APP-PLAN MA-Q3). A render error
 * shows one calm page with a way back instead of the bare red/white crash,
 * and reaches Sentry once a DSN exists. Reads the language straight from the
 * phone because the app store may be the thing that broke.
 */
export class CrashBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    if (sentryEnabled) Sentry.captureException(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const lang = savedOrDeviceLang();
    return (
      <View style={[styles.page, dirStyle()]}>
        <T w="bold" size={20} center>{t(lang, 'crashT')}</T>
        <T color={C.muted} center>{t(lang, 'crashP')}</T>
        <Btn title={t(lang, 'crashBtn')} onPress={() => Updates.reloadAsync().catch(() => this.setState({ failed: false }))} />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
});
