import { I18nManager } from 'react-native';
import { registerRootComponent } from 'expo';
import * as SecureStore from 'expo-secure-store';

import { wrapWithSentry } from './src/sentry';
import App from './App';

// Arabic first: the app boots right-to-left unless the member saved English.
let english = false;
try {
  english = SecureStore.getItem('lang') === 'en';
} catch {
  /* first launch */
}
I18nManager.allowRTL(true);
I18nManager.forceRTL(!english);

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(wrapWithSentry(App));
