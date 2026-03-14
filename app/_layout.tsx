import '@/global.css';

import { getStoredAppTheme } from '@/lib/app-settings';
import { NAV_THEME } from '@/lib/theme';
import { ThemeProvider } from '@react-navigation/native';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'nativewind';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

import { AuthProvider } from '@/components/AuthProvider';

export default function RootLayout() {
  const { colorScheme, setColorScheme } = useColorScheme();
  const [themeReady, setThemeReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const hydrateTheme = async () => {
      try {
        const storedTheme = await getStoredAppTheme();

        if (mounted && storedTheme) {
          setColorScheme(storedTheme);
        }
      } finally {
        if (mounted) {
          setThemeReady(true);
        }
      }
    };

    void hydrateTheme();

    return () => {
      mounted = false;
    };
  }, [setColorScheme]);

  if (!themeReady) {
    return (
      <SafeAreaProvider>
        <View className="bg-background flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <AuthProvider>
      <SafeAreaProvider>
        <ThemeProvider value={NAV_THEME[colorScheme ?? 'light']}>
          <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
          <View className="bg-background flex-1">
            <Stack screenOptions={{ headerShown: false }} />
            <PortalHost />
          </View>
        </ThemeProvider>
      </SafeAreaProvider>
    </AuthProvider>
  );
}
