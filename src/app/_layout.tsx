import {
  Stack,
  ThemeProvider as NavigationThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { Brand } from '@/constants/theme';
import { PlayerProvider } from '@/components/PlayerProvider';
import { AnimatedSplash } from '@/components/AnimatedSplash';
import { AuthProvider, useAuth } from '@/providers/AuthProvider';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { colors } from '@/theme/tokens';
import {
  LibraryPermissionProvider,
  useLibraryPermission,
} from '@/providers/LibraryPermissionProvider';
import { hasCompletedProfileSetup } from '@/lib/profileSetup';

void SplashScreen.preventAutoHideAsync().catch((error: unknown) => {
  console.error('Could not keep the native splash screen visible during startup.', error);
});

function RootNavigator({
  splashVisible,
  onSplashFinish,
}: {
  splashVisible: boolean;
  onSplashFinish: () => void;
}) {
  const { isGuest, isLoading, session } = useAuth();
  const { hasAccess, isLoading: isPermissionLoading } = useLibraryPermission();
  const segments = useSegments();
  const router = useRouter();
  const currentGroup = segments[0];
  const [profileSetupComplete, setProfileSetupComplete] = useState(false);
  const [profileSetupCheckKey, setProfileSetupCheckKey] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;

    let active = true;
    const checkKey = `${session.user.id}:${currentGroup ?? ''}`;
    void hasCompletedProfileSetup(session.user.id)
      .then((complete) => {
        if (active) {
          setProfileSetupComplete(complete);
          setProfileSetupCheckKey(checkKey);
        }
      })
      .catch((storageError: unknown) => {
        console.error('Could not check profile setup status.', storageError);
        if (active) {
          setProfileSetupComplete(false);
          setProfileSetupCheckKey(checkKey);
        }
      });

    return () => {
      active = false;
    };
  }, [currentGroup, session]);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(
      (error: unknown) => console.error('Could not set the initial portrait orientation.', error),
    );
    NavigationBar.setStyle('dark');
  }, []);

  useEffect(() => {
    if (isLoading) return;
    if (currentGroup === '(website)' || (Platform.OS === 'web' && !currentGroup)) return;
    const inAuthGroup = currentGroup === '(auth)';
    const inPermissionScreen = currentGroup === 'permissions';
    const inProfileSetup = currentGroup === 'profile-setup';
    const hasIdentity = Boolean(session) || isGuest;
    if (!hasIdentity && !inAuthGroup) {
      router.replace('/(auth)/signup');
      return;
    }
    if (!hasIdentity || isPermissionLoading) return;
    if (isGuest) {
      if (inProfileSetup) router.replace('/(tabs)/songs');
      return;
    }
    if (!session) return;

    const checkKey = `${session.user.id}:${currentGroup ?? ''}`;
    if (profileSetupCheckKey !== checkKey) return;
    if (!profileSetupComplete) {
      if (!inProfileSetup) router.replace('/profile-setup');
      return;
    }
    if (inProfileSetup) {
      router.replace(hasAccess ? '/(tabs)/songs' : '/permissions');
      return;
    }
    if (inAuthGroup) {
      router.replace(hasAccess ? '/(tabs)/songs' : '/permissions');
      return;
    }
    if (!hasAccess && !inPermissionScreen) {
      router.replace('/permissions');
    } else if (hasAccess && (inAuthGroup || inPermissionScreen || !currentGroup)) {
      router.replace('/(tabs)/songs');
    }
  }, [
    currentGroup,
    hasAccess,
    isGuest,
    isLoading,
    isPermissionLoading,
    profileSetupCheckKey,
    profileSetupComplete,
    router,
    session,
  ]);

  return (
    <NavigationThemeProvider
      value={{
        dark: true,
        colors: {
          primary: colors.primary,
          background: colors.bg,
          card: colors.surface,
          text: colors.text,
          border: colors.border,
          notification: colors.accent,
        },
        fonts: { regular: {}, medium: {}, bold: {}, heavy: {} } as never,
      }}>
      <NavigationBar style="dark" />
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Brand.background },
        }}>
        <Stack.Screen name="video" options={{ orientation: 'default' }} />
      </Stack>
      {splashVisible
        && !(Platform.OS === 'web' && (!currentGroup || currentGroup === '(website)')) && (
        <AnimatedSplash onFinish={onSplashFinish} />
      )}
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
            <RootNavigator
              splashVisible={splashVisible}
              onSplashFinish={finishSplash}
            />
          </PlayerProvider>
        </LibraryPermissionProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
