import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { Brand } from '@/constants/theme';
import { PlayerProvider } from '@/components/PlayerProvider';
import { AnimatedSplash } from '@/components/AnimatedSplash';
import { AuthProvider, useAuth } from '@/providers/AuthProvider';
import { ThemeProvider, useAppTheme } from '@/providers/ThemeProvider';
import {
  LibraryPermissionProvider,
  useLibraryPermission,
} from '@/providers/LibraryPermissionProvider';

void SplashScreen.preventAutoHideAsync().catch((error: unknown) => {
  console.error('Could not keep the native splash screen visible during startup.', error);
});

function RootNavigator() {
  const { isGuest, isLoading, session } = useAuth();
  const { colorScheme } = useAppTheme();
  const { hasAccess, isLoading: isPermissionLoading } = useLibraryPermission();
  const segments = useSegments();
  const router = useRouter();
  const currentGroup = segments[0];

  useEffect(() => {
    if (Platform.OS === 'web') return;

    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(
      (error: unknown) => {
        console.error('Could not set the initial portrait orientation.', error);
      },
    );
  }, []);

  useEffect(() => {
    if (isLoading) return;
    const inAuthGroup = currentGroup === '(auth)';
    const inPermissionScreen = currentGroup === 'permissions';
    const hasIdentity = Boolean(session) || isGuest;
    if (!hasIdentity && !inAuthGroup) {
      router.replace('/(auth)/signup');
      return;
    }
    if (!hasIdentity || (inAuthGroup && isGuest) || isPermissionLoading) return;
    if (session && inAuthGroup) {
      router.replace('/(tabs)/songs');
      return;
    }
    if (!hasAccess && !inPermissionScreen) {
      router.replace('/permissions');
    } else if (hasAccess && (inAuthGroup || inPermissionScreen || !currentGroup)) {
      router.replace('/(tabs)/songs');
    }
  }, [currentGroup, hasAccess, isGuest, isLoading, isPermissionLoading, router, session]);

  return (
    <NavigationThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Brand.background },
        }}>
        <Stack.Screen name="video" options={{ orientation: 'default' }} />
      </Stack>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  const [splashVisible, setSplashVisible] = useState(true);
  const finishSplash = useCallback(() => setSplashVisible(false), []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <LibraryPermissionProvider>
          <PlayerProvider>
            <RootNavigator />
            {splashVisible && <AnimatedSplash onFinish={finishSplash} />}
          </PlayerProvider>
        </LibraryPermissionProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
