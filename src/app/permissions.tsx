import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenNavigation } from '@/components/ScreenNavigation';
import { Brand } from '@/constants/theme';
import { useLibraryPermission } from '@/providers/LibraryPermissionProvider';

export default function PermissionsScreen() {
  const { permission, isLoading, error, requestAccess } = useLibraryPermission();
  const [isOpeningSettings, setIsOpeningSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  const requestMediaAccess = async () => {
    setSettingsError(null);
    await requestAccess();
  };

  const openSettings = async () => {
    setIsOpeningSettings(true);
    setSettingsError(null);
    try {
      await Linking.openSettings();
    } catch (settingsFailure: unknown) {
      setSettingsError(
        settingsFailure instanceof Error
          ? settingsFailure.message
          : 'Unable to open device settings.',
      );
    } finally {
      setIsOpeningSettings(false);
    }
  };

  if (isLoading && !permission) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenNavigation title="LIBRARY ACCESS" showHome={false} />
        <View style={styles.centered}>
          <ActivityIndicator color={Brand.gold} size="large" />
          <Text style={styles.body}>Checking media access…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const denied = permission?.status === 'denied';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenNavigation title="LIBRARY ACCESS" showHome={false} />
      <View style={styles.content}>
        <LinearGradient
          colors={[Brand.violet, Brand.pink]}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={styles.iconFrame}>
          <Text style={styles.icon}>♫</Text>
        </LinearGradient>

        <Text style={styles.title}>{denied ? 'Library access is off' : 'Your library, together'}</Text>
        <Text style={styles.body}>
          {Platform.OS === 'web'
            ? 'Local music and video libraries are only available in the Android and iOS apps.'
            : 'Goso Play needs access to your music and videos to show your library.'}
        </Text>

        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {settingsError && (
          <Text accessibilityRole="alert" style={styles.error}>{settingsError}</Text>
        )}

        {Platform.OS === 'web' ? (
          <Text style={styles.hint}>
            Open Goso Play on a supported mobile device to browse and play local media.
          </Text>
        ) : denied ? (
          <>
            <Text style={styles.hint}>
              Allow music and video access in your device settings to show your local library.
            </Text>
            <PrimaryButton
              title="Open Settings"
              onPress={openSettings}
              loading={isOpeningSettings}
            />
            {permission?.canAskAgain && (
              <Pressable
                accessibilityRole="button"
                disabled={isLoading}
                onPress={() => void requestMediaAccess()}
                style={({ pressed }) => [styles.tryAgainButton, pressed && styles.pressed]}>
                <Text style={styles.tryAgain}>
                  Try requesting access again
                </Text>
              </Pressable>
            )}
          </>
        ) : (
          <PrimaryButton
            title={error ? 'Try again' : 'Continue'}
            onPress={() => void requestMediaAccess()}
            loading={isLoading}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
    paddingHorizontal: 28,
    gap: 18,
  },
  iconFrame: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  icon: {
    color: Brand.text,
    fontSize: 44,
    fontWeight: '700',
  },
  title: {
    color: Brand.text,
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 36,
  },
  body: {
    color: Brand.textMuted,
    fontSize: 16,
    lineHeight: 24,
  },
  hint: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  error: {
    color: Brand.danger,
    fontSize: 14,
    lineHeight: 20,
  },
  tryAgain: {
    color: '#D8B4FE',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  tryAgainButton: {
    alignSelf: 'center',
    paddingVertical: 10,
  },
  pressed: {
    opacity: 0.72,
  },
});
