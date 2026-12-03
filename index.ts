import { I18nManager } from 'react-native';
import { registerRootComponent } from 'expo';

import App from './App';

// Arabic first: the app boots RTL (the store reloads once into English LTR
// if the member had saved English as their language).
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
