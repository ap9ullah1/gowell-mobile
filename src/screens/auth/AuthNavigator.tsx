import React from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { C, Loading } from '../../components';
import { useApp } from '../../store';
import { AuthProvider, useAuth } from '../../features/auth/AuthProvider';
import { authNavRef } from '../../features/auth/nav';
import type { AuthRoutes } from '../../features/auth/types';
import { WelcomeScreen } from './welcome/WelcomeScreen';
import { LoginScreen } from './login/LoginScreen';
import { SignupScreen } from './signup/SignupScreen';
import { VerifyScreen } from './verify/VerifyScreen';
import { ForgotScreen } from './forgot/ForgotScreen';
import { ResetScreen } from './reset/ResetScreen';

const Stack = createNativeStackNavigator<AuthRoutes>();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: C.brand, background: C.bg, card: C.bg, text: C.ink, border: C.line },
};

function AuthStack() {
  const { lang } = useApp();
  const { initialRoute } = useAuth();
  if (!initialRoute) return <Loading lang={lang} />;
  return (
    <NavigationContainer ref={authNavRef} theme={navTheme}>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{ headerShown: false, gestureEnabled: false, contentStyle: { backgroundColor: C.bg } }}
      >
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="Verify" component={VerifyScreen} />
        <Stack.Screen name="Forgot" component={ForgotScreen} />
        <Stack.Screen name="Reset" component={ResetScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

/** Signed-out flow. The provider holds the draft and the calls; the stack is only the steps. */
export function AuthNavigator() {
  return (
    <AuthProvider>
      <AuthStack />
    </AuthProvider>
  );
}
