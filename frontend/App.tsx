import React from 'react';
import { Sentry, sentryEnabled } from './src/monitoring/sentry';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/context/AuthContext';
import { NotificationsProvider } from './src/notifications/NotificationsContext';
import RootNavigator from './src/navigation/RootNavigator';
import { navigationRef } from './src/navigation/ref';
import { colors } from './src/theme';

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.background, card: colors.background },
};

function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NotificationsProvider>
          <NavigationContainer ref={navigationRef} theme={navTheme}>
            <StatusBar style="auto" />
            <RootNavigator />
          </NavigationContainer>
        </NotificationsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default sentryEnabled ? Sentry.wrap(App) : App;
