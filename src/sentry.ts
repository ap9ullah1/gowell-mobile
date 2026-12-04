import Constants from 'expo-constants';
import * as Sentry from '@sentry/react-native';

/**
 * Error tracking (MA-Q1). Inert until a DSN exists: the owner creates the
 * Sentry projects (MASTER-PLAN app-SEN1) and the DSN lands in
 * app.json extra.sentryDsn. No personal data is sent: no user context, no
 * breadcrumbs beyond navigation, money truth stays in the ledger.
 */
const dsn: string =
  (Constants.expoConfig?.extra as { sentryDsn?: string } | undefined)?.sentryDsn ?? '';

export const sentryEnabled = !!dsn;

if (dsn) {
  Sentry.init({
    dsn,
    tracesSampleRate: 0.1,
    sendDefaultPii: false,
  });
}

/** Plain passthrough while there is no project: no spans, no startup cost. */
export const wrapWithSentry: typeof Sentry.wrap = dsn
  ? Sentry.wrap
  : ((component: unknown) => component) as typeof Sentry.wrap;
