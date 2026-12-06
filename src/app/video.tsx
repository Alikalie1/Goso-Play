import { useEvent } from 'expo';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenNavigation } from '@/components/ScreenNavigation';
import { Brand } from '@/constants/theme';
import { useLibraryPermission } from '@/providers/LibraryPermissionProvider';

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function VideoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ uri?: string | string[]; title?: string | string[] }>();
  const videoUri = firstParam(params.uri);
  const title = firstParam(params.title) ?? 'Video';
  const { hasAccess } = useLibraryPermission();
  const player = useVideoPlayer(videoUri ?? '', (videoPlayer) => {
    videoPlayer.play();
  });
  const { status, error: playerError } = useEvent(player, 'statusChange', {
    status: player.status,
  });
  const [isLandscape, setIsLandscape] = useState(false);
  const [orientationError, setOrientationError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(
      () => () => {
        if (Platform.OS === 'web') return;

        void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(
          (error: unknown) => {
            console.error('Could not restore portrait orientation after video playback.', error);
          },
        );
      },
      [],
    ),
  );

  const toggleOrientation = async () => {
    if (Platform.OS === 'web') return;

    const landscape = !isLandscape;
    setOrientationError(null);
    try {
      await ScreenOrientation.lockAsync(
        landscape
          ? ScreenOrientation.OrientationLock.LANDSCAPE
          : ScreenOrientation.OrientationLock.PORTRAIT_UP,
      );
      setIsLandscape(landscape);
    } catch (error: unknown) {
      setOrientationError(
        error instanceof Error ? error.message : 'Unable to change screen orientation.',
      );
    }
  };

  if (!hasAccess || !videoUri) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <ScreenNavigation title="VIDEO PLAYER" fallbackHref="/(tabs)/videos" />
        <View style={styles.centered}>
          <Text style={styles.title}>{!hasAccess ? 'Video access needed' : 'Video unavailable'}</Text>
          <Text style={styles.message}>
            {!hasAccess
              ? 'Grant media library access to play this video.'
              : 'This video link is missing or no longer available.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/(tabs)/videos')}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
            <Text style={styles.actionText}>Browse videos</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const playbackError =
    status === 'error'
      ? playerError?.message ?? 'Unable to load this video.'
      : null;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScreenNavigation title={title} fallbackHref="/(tabs)/videos" />
      <View style={styles.header}>
        {Platform.OS !== 'web' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isLandscape ? 'Switch to portrait' : 'Switch to landscape'}
            onPress={() => void toggleOrientation()}
            style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}>
            <Text style={styles.headerButtonText}>{isLandscape ? 'Portrait' : 'Rotate'}</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.videoFrame}>
        {playbackError ? (
          <View style={styles.centered}>
            <Text accessibilityRole="alert" style={styles.error}>{playbackError}</Text>
          </View>
        ) : (
          <VideoView
            player={player}
            nativeControls
            contentFit="contain"
            style={styles.video}
          />
        )}
      </View>

      {orientationError && (
        <Text accessibilityRole="alert" style={styles.orientationError}>{orientationError}</Text>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080411',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 28,
    backgroundColor: Brand.background,
  },
  header: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
  },
  headerButton: {
    minWidth: 64,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: Brand.surface,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  headerButtonText: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '700',
  },
  videoFrame: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#000000',
  },
  video: {
    width: '100%',
    aspectRatio: 16 / 9,
    maxHeight: '100%',
  },
  title: {
    color: Brand.text,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    color: Brand.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  actionButton: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 13,
    backgroundColor: Brand.surfaceRaised,
  },
  actionText: {
    color: Brand.text,
    fontWeight: '700',
  },
  error: {
    color: Brand.danger,
    fontSize: 15,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  orientationError: {
    color: Brand.danger,
    padding: 10,
    textAlign: 'center',
  },
});
