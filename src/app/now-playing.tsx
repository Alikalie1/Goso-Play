import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoverArt } from '@/components/CoverArt';
import { usePlayer } from '@/components/PlayerProvider';
import { ScreenNavigation } from '@/components/ScreenNavigation';
import { Brand } from '@/constants/theme';
import { useLibraryPermission } from '@/providers/LibraryPermissionProvider';
import { useAppTheme } from '@/providers/ThemeProvider';

function formatTime(seconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${(totalSeconds % 60).toString().padStart(2, '0')}`;
}

function MusicBackdrop({ isDark }: { isDark: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image
        source={require('@/assets/images/goso-background.png')}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={
          isDark
            ? ['rgba(20,8,46,0.28)', 'rgba(20,8,46,0.9)']
            : ['rgba(248,245,252,0.28)', 'rgba(248,245,252,0.9)']
        }
        locations={[0, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

export default function NowPlayingScreen() {
  const router = useRouter();
  const { hasAccess } = useLibraryPermission();
  const { colorScheme } = useAppTheme();
  const isDark = colorScheme === 'dark';
  const {
    currentTrack,
    status,
    isPlaying,
    shuffle,
    repeatMode,
    error,
    togglePlayback,
    next,
    previous,
    seekTo,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();
  const [seekWidth, setSeekWidth] = useState(1);
  const duration = status.duration || (currentTrack?.durationMs ?? 0) / 1000;
  const progress = duration > 0 ? Math.min(status.currentTime / duration, 1) : 0;

  if (!hasAccess) {
    return (
      <SafeAreaView style={styles.container}>
        <MusicBackdrop isDark={isDark} />
        <ScreenNavigation title="NOW PLAYING" />
        <View style={styles.empty}>
          <Text style={styles.title}>Library access needed</Text>
          <Text style={styles.subtitle}>Grant media access before opening the player.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/permissions')}
            style={styles.linkButton}>
            <Text style={styles.link}>Review permissions</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentTrack) {
    return (
      <SafeAreaView style={styles.container}>
        <MusicBackdrop isDark={isDark} />
        <ScreenNavigation title="NOW PLAYING" />
        <View style={styles.empty}>
          <Text style={styles.title}>Nothing playing</Text>
          <Text style={styles.subtitle}>Choose a song from your library to get started.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/(tabs)/songs')}
            style={styles.linkButton}>
            <Text style={styles.link}>Browse songs</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <MusicBackdrop isDark={isDark} />
      <ScreenNavigation title="NOW PLAYING" />

      <View style={styles.content}>
        <CoverArt
          style={styles.cover}
          accessibilityLabel={`${currentTrack.title} cover`}
        />
        <View style={styles.trackInfo}>
          <Text numberOfLines={1} style={styles.trackTitle}>{currentTrack.title}</Text>
          <Text style={styles.artist}>Goso Play</Text>
        </View>

        <Pressable
          accessibilityRole="adjustable"
          accessibilityLabel="Seek"
          accessibilityValue={{
            min: 0,
            max: Math.floor(duration),
            now: Math.floor(status.currentTime),
          }}
          accessibilityActions={[
            { name: 'increment', label: 'Seek forward 10 seconds' },
            { name: 'decrement', label: 'Seek backward 10 seconds' },
          ]}
          onAccessibilityAction={({ nativeEvent }) => {
            if (nativeEvent.actionName === 'increment') void seekTo(status.currentTime + 10);
            if (nativeEvent.actionName === 'decrement') void seekTo(status.currentTime - 10);
          }}
          onLayout={(event) => setSeekWidth(event.nativeEvent.layout.width)}
          onPress={(event) =>
            void seekTo((event.nativeEvent.locationX / Math.max(seekWidth, 1)) * duration)
          }
          style={({ pressed }) => [styles.seekTrack, pressed && styles.seekPressed]}>
          <View style={[styles.seekFill, { width: `${progress * 100}%` }]} />
          <View style={[styles.seekThumb, { left: `${progress * 100}%` }]} />
        </Pressable>
        <View style={styles.timeRow}>
          <Text style={styles.time}>{formatTime(status.currentTime)}</Text>
          <Text style={styles.time}>{formatTime(duration)}</Text>
        </View>

        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!status.isLoaded && !error && (
          <Text style={styles.loading}>{status.isBuffering ? 'Buffering…' : 'Loading track…'}</Text>
        )}

        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
            onPress={toggleShuffle}
            style={({ pressed }) => [styles.sideControl, pressed && styles.pressed]}>
            <SymbolView
              name={{ ios: 'shuffle', android: 'shuffle', web: 'shuffle' }}
              size={22}
              tintColor={shuffle ? Brand.gold : Brand.textMuted}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous track"
            onPress={() => void previous()}
            style={({ pressed }) => [styles.control, pressed && styles.pressed]}>
            <SymbolView
              name={{ ios: 'backward.end.fill', android: 'skip_previous', web: 'skip_previous' }}
              size={30}
              tintColor={Brand.text}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
            onPress={() => void togglePlayback()}
            style={({ pressed }) => [styles.playButton, pressed && styles.playPressed]}>
            <SymbolView
              name={{
                ios: isPlaying ? 'pause.fill' : 'play.fill',
                android: isPlaying ? 'pause' : 'play_arrow',
                web: isPlaying ? 'pause' : 'play_arrow',
              }}
              size={34}
              tintColor={Brand.background}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next track"
            onPress={() => void next()}
            style={({ pressed }) => [styles.control, pressed && styles.pressed]}>
            <SymbolView
              name={{ ios: 'forward.end.fill', android: 'skip_next', web: 'skip_next' }}
              size={30}
              tintColor={Brand.text}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Repeat ${repeatMode}`}
            onPress={cycleRepeat}
            style={({ pressed }) => [styles.sideControl, pressed && styles.pressed]}>
            <SymbolView
              name={{ ios: 'repeat', android: 'repeat', web: 'repeat' }}
              size={22}
              tintColor={repeatMode === 'off' ? Brand.textMuted : Brand.gold}
            />
            {repeatMode === 'one' && <Text style={styles.repeatOne}>1</Text>}
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 26,
  },
  cover: {
    width: '100%',
    maxWidth: 360,
    aspectRatio: 1,
    alignSelf: 'center',
    borderRadius: 28,
    marginBottom: 30,
  },
  trackInfo: {
    gap: 7,
    marginBottom: 26,
  },
  trackTitle: {
    color: Brand.text,
    fontSize: 24,
    fontWeight: '800',
  },
  artist: {
    color: Brand.textMuted,
    fontSize: 15,
  },
  seekTrack: {
    height: 20,
    justifyContent: 'center',
  },
  seekPressed: {
    opacity: 0.72,
  },
  seekFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Brand.gold,
  },
  seekThumb: {
    position: 'absolute',
    width: 12,
    height: 12,
    marginLeft: -6,
    borderRadius: 6,
    backgroundColor: Brand.gold,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 3,
  },
  time: {
    color: Brand.textMuted,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  loading: {
    color: Brand.textMuted,
    textAlign: 'center',
    marginTop: 10,
  },
  error: {
    color: Brand.danger,
    textAlign: 'center',
    marginTop: 10,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
  },
  sideControl: {
    width: 38,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  control: {
    width: 50,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 34,
    backgroundColor: Brand.gold,
  },
  playPressed: {
    transform: [{ scale: 0.94 }],
  },
  repeatOne: {
    position: 'absolute',
    right: 3,
    top: 5,
    color: Brand.gold,
    fontSize: 9,
    fontWeight: '800',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 28,
    backgroundColor: Brand.background,
  },
  title: {
    color: Brand.text,
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: Brand.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  link: {
    color: '#D8B4FE',
    fontSize: 14,
    fontWeight: '700',
  },
  linkButton: {
    padding: 8,
  },
});
