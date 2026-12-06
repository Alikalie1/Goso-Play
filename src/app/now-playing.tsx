import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoverArt } from '@/components/CoverArt';
import { usePlayer } from '@/components/PlayerProvider';
import { ScreenNavigation } from '@/components/ScreenNavigation';
import { Brand } from '@/constants/theme';
import { ensureTrack, getFavorites, toggleFavorite } from '@/lib/cloud';
import { requireAccount } from '@/lib/requireAccount';
import { useAuth } from '@/providers/AuthProvider';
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
  const { isGuest, session } = useAuth();
  const sessionUserId = session?.user.id;
  const { colorScheme } = useAppTheme();
  const isDark = colorScheme === 'dark';
  const {
    currentTrack,
    currentIndex,
    queue,
    status,
    isPlaying,
    shuffle,
    repeatMode,
    sleepTimerMinutes,
    error,
    togglePlayback,
    next,
    previous,
    playFrom,
    seekTo,
    setSleepTimer,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();
  const [seekWidth, setSeekWidth] = useState(1);
  const [favoriteState, setFavoriteState] = useState<{
    trackKey: string;
    isFavorite: boolean;
  } | null>(null);
  const [favoriteError, setFavoriteError] = useState<string | null>(null);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [queueVisible, setQueueVisible] = useState(false);
  const [sleepTimerVisible, setSleepTimerVisible] = useState(false);
  const trackKey = currentTrack?.track_key;
  const duration = status.duration || (currentTrack?.durationMs ?? 0) / 1000;
  const progress = duration > 0 ? Math.min(status.currentTime / duration, 1) : 0;
  const isFavorite = Boolean(
    session
      && !isGuest
      && currentTrack
      && favoriteState?.trackKey === currentTrack.track_key
      && favoriteState.isFavorite,
  );

  useFocusEffect(
    useCallback(() => {
      if (!trackKey || !sessionUserId || isGuest) return undefined;
      let active = true;
      void getFavorites()
        .then((favorites) => {
          if (active) {
            setFavoriteState({
              trackKey,
              isFavorite: favorites.some((favorite) => favorite.track_key === trackKey),
            });
          }
        })
        .catch((favoriteLoadError: unknown) => {
          if (active) {
            setFavoriteError(
              favoriteLoadError instanceof Error
                ? favoriteLoadError.message
                : 'Unable to load this favorite.',
            );
          }
        });
      return () => {
        active = false;
      };
    }, [isGuest, sessionUserId, trackKey]),
  );

  const handleFavorite = async () => {
    if (!currentTrack) return;
    if (!session || isGuest) {
      requireAccount(isGuest, 'favorites');
      return;
    }
    const track = currentTrack;
    const wasFavorite = isFavorite;
    setFavoriteState({ trackKey: track.track_key, isFavorite: !wasFavorite });
    setFavoriteError(null);
    setFavoriteLoading(true);
    try {
      const trackId = await ensureTrack({
        filename: track.filename,
        title: track.title,
        durationMs: track.durationMs,
        mediaType: 'audio',
      });
      await toggleFavorite(trackId, wasFavorite);
    } catch (favoriteSaveError: unknown) {
      setFavoriteState({ trackKey: track.track_key, isFavorite: wasFavorite });
      setFavoriteError(
        favoriteSaveError instanceof Error
          ? favoriteSaveError.message
          : 'Unable to update this favorite.',
      );
    } finally {
      setFavoriteLoading(false);
    }
  };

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
          <View style={styles.trackCopy}>
            <Text numberOfLines={1} style={styles.trackTitle}>{currentTrack.title}</Text>
            <Text style={styles.artist}>Unknown artist</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            accessibilityState={{ selected: isFavorite, disabled: favoriteLoading }}
            disabled={favoriteLoading}
            onPress={() => void handleFavorite()}
            style={({ pressed }) => [styles.favoriteButton, pressed && styles.pressed]}>
            <SymbolView
              name={{
                ios: isFavorite ? 'heart.fill' : 'heart',
                android: isFavorite ? 'favorite' : 'favorite_border',
                web: isFavorite ? 'favorite' : 'favorite_border',
              }}
              size={24}
              tintColor={isFavorite ? Brand.pink : Brand.textMuted}
            />
          </Pressable>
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
        {favoriteError && (
          <Text accessibilityRole="alert" style={styles.error}>{favoriteError}</Text>
        )}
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

        <View style={styles.quickActions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(tabs)/equalizer')}
            style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}>
            <Text style={styles.quickActionText}>Equalizer</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setSleepTimerVisible(true)}
            style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}>
            <Text style={styles.quickActionText}>
              {sleepTimerMinutes ? `Sleep · ${sleepTimerMinutes}m` : 'Sleep timer'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setQueueVisible(true)}
            style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}>
            <Text style={styles.quickActionText}>Queue</Text>
          </Pressable>
        </View>
      </View>

      <Modal
        animationType="slide"
        onRequestClose={() => setSleepTimerVisible(false)}
        transparent
        visible={sleepTimerVisible}>
        <Pressable style={styles.modalScrim} onPress={() => setSleepTimerVisible(false)} />
        <View style={styles.modalSheet}>
          <Text style={styles.modalTitle}>Sleep timer</Text>
          <Text style={styles.modalDescription}>Pause playback after the selected time.</Text>
          <View style={styles.timerOptions}>
            {[15, 30, 45, 60].map((minutes) => (
              <Pressable
                accessibilityRole="button"
                key={minutes}
                onPress={() => {
                  setSleepTimer(minutes);
                  setSleepTimerVisible(false);
                }}
                style={styles.timerOption}>
                <Text style={styles.timerOptionText}>{minutes} minutes</Text>
              </Pressable>
            ))}
          </View>
          {sleepTimerMinutes !== null && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSleepTimer(null);
                setSleepTimerVisible(false);
              }}
              style={styles.cancelTimer}>
              <Text style={styles.cancelTimerText}>Cancel sleep timer</Text>
            </Pressable>
          )}
        </View>
      </Modal>

      <Modal
        animationType="slide"
        onRequestClose={() => setQueueVisible(false)}
        transparent
        visible={queueVisible}>
        <Pressable style={styles.modalScrim} onPress={() => setQueueVisible(false)} />
        <View style={styles.modalSheet}>
          <Text style={styles.modalTitle}>Queue</Text>
          <ScrollView style={styles.queueList}>
            {queue.map((track, index) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: index === currentIndex }}
                key={`${track.track_key}-${index}`}
                onPress={() => {
                  void playFrom(queue, index);
                  setQueueVisible(false);
                }}
                style={[
                  styles.queueItem,
                  index === currentIndex && styles.queueItemActive,
                ]}>
                <View style={styles.queueCopy}>
                  <Text numberOfLines={1} style={styles.queueTitle}>{track.title}</Text>
                  <Text numberOfLines={1} style={styles.queueSubtitle}>Unknown artist</Text>
                </View>
                {index === currentIndex && (
                  <Text style={styles.queueNowPlaying}>NOW PLAYING</Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 26,
  },
  trackCopy: {
    flex: 1,
    gap: 7,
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
  favoriteButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 16,
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: Brand.surfaceRaised,
  },
  quickActionText: {
    color: Brand.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  modalScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  modalSheet: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    maxHeight: '75%',
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 34,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: Brand.surface,
  },
  modalTitle: {
    color: Brand.text,
    fontSize: 20,
    fontWeight: '800',
  },
  modalDescription: {
    color: Brand.textMuted,
    fontSize: 13,
    marginTop: 6,
  },
  timerOptions: {
    gap: 8,
    marginTop: 18,
  },
  timerOption: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 13,
    backgroundColor: Brand.surfaceRaised,
  },
  timerOptionText: {
    color: Brand.text,
    fontSize: 14,
    fontWeight: '600',
  },
  cancelTimer: {
    alignSelf: 'center',
    padding: 14,
    marginTop: 6,
  },
  cancelTimerText: {
    color: Brand.pink,
    fontSize: 13,
    fontWeight: '700',
  },
  queueList: {
    marginTop: 14,
  },
  queueItem: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  queueItemActive: {
    backgroundColor: Brand.surfaceRaised,
  },
  queueCopy: {
    flex: 1,
    gap: 4,
  },
  queueTitle: {
    color: Brand.text,
    fontSize: 14,
    fontWeight: '700',
  },
  queueSubtitle: {
    color: Brand.textMuted,
    fontSize: 12,
  },
  queueNowPlaying: {
    color: Brand.gold,
    fontSize: 9,
    fontWeight: '800',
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
