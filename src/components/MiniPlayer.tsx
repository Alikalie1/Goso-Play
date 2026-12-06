import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CoverArt } from '@/components/CoverArt';
import { usePlayer } from '@/components/PlayerProvider';
import { Brand } from '@/constants/theme';

export function MiniPlayer() {
  const router = useRouter();
  const { currentTrack, isPlaying, next, status, togglePlayback } = usePlayer();
  const progress = status.duration > 0
    ? Math.min(1, Math.max(0, status.currentTime / status.duration))
    : 0;

  if (!currentTrack) return null;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open now playing: ${currentTrack.title}`}
        onPress={() => router.push('/now-playing')}
        style={({ pressed }) => [styles.track, pressed && styles.pressed]}>
        <CoverArt style={styles.cover} />
        <View style={styles.copy}>
          <Text numberOfLines={1} style={styles.title}>{currentTrack.title}</Text>
          <Text numberOfLines={1} style={styles.subtitle}>Goso Play</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        onPress={() => void togglePlayback()}
        style={({ pressed }) => [styles.control, pressed && styles.pressed]}>
        <SymbolView
          name={{
            ios: isPlaying ? 'pause.fill' : 'play.fill',
            android: isPlaying ? 'pause' : 'play_arrow',
            web: isPlaying ? 'pause' : 'play_arrow',
          }}
          size={22}
          tintColor={Brand.text}
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next track"
        onPress={() => void next()}
        style={({ pressed }) => [styles.control, pressed && styles.pressed]}>
        <SymbolView
          name={{ ios: 'forward.end.fill', android: 'skip_next', web: 'skip_next' }}
          size={22}
          tintColor={Brand.text}
        />
      </Pressable>
      <View style={styles.progressTrack}>
        <View style={[styles.progress, { width: `${progress * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 68,
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: Brand.surfaceRaised,
    overflow: 'hidden',
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minWidth: 0,
  },
  cover: {
    width: 46,
    height: 46,
    borderRadius: 11,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '700',
  },
  subtitle: {
    color: Brand.textMuted,
    fontSize: 11,
  },
  control: {
    width: 42,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  progressTrack: {
    position: 'absolute',
    right: 12,
    bottom: 0,
    left: 12,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  progress: {
    height: 2,
    backgroundColor: Brand.gold,
  },
});
