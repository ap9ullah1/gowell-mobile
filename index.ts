import { I18nManager } from 'react-native';
import { registerRootComponent } from 'expo';
import { wrapWithSentry } from './src/sentry';
import { savedOrDeviceLang } from './src/lang-boot';
import App from './App';

// Direction follows the language we will show: a saved choice, else the device, else Arabic.
const english = savedOrDeviceLang() === 'en';
I18nManager.allowRTL(true);
I18nManager.forceRTL(!english);

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(wrapWithSentry(App));
