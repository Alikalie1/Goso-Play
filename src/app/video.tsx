import { useEvent } from 'expo';
import * as MediaLibrary from 'expo-media-library/legacy';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { VideoView, useVideoPlayer, type VideoPlayer } from 'expo-video';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Component, useCallback, useEffect, useRef, useState, type ErrorInfo, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand } from '@/constants/theme';
import { usePlayer } from '@/components/PlayerProvider';
import { useLibraryPermission } from '@/providers/LibraryPermissionProvider';

const GOLD = '#FBBF24';
const SPEEDS = [1, 1.25, 1.5, 2];

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function formatTime(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(safeSeconds % 60).padStart(2, '0')}`;
}

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to control video playback.';
}

function updatePlaybackRate(player: VideoPlayer, rate: number): void {
  player.playbackRate = rate;
}

class VideoErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('Video screen crashed.', error, info.componentStack);
  }

  render() {
    if (this.state.failed) {
      return (
        <SafeAreaView style={styles.root}>
          <StatusBar hidden />
          <View style={styles.centered}>
            <Text style={styles.title}>Video playback stopped safely</Text>
            <Text style={styles.message}>Close this screen and try the video again.</Text>
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

export default function VideoRoute() {
  return (
    <VideoErrorBoundary>
      <VideoScreen />
    </VideoErrorBoundary>
  );
}

function VideoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    uri?: string | string[];
    assetId?: string | string[];
    title?: string | string[];
  }>();
  const videoUri = firstParam(params.uri);
  const assetId = firstParam(params.assetId);
  const title = firstParam(params.title) ?? 'Video';
  const { pauseForVideo } = usePlayer();
  const { hasAccess } = useLibraryPermission();
  const player = useVideoPlayer(null, (videoPlayer) => {
    videoPlayer.timeUpdateEventInterval = 0.25;
  });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { currentTime } = useEvent(player, 'timeUpdate', {
    currentTime: player.currentTime,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });
  const { status, error: playerError } = useEvent(player, 'statusChange', {
    status: player.status,
  });
  const [controlsVisible, setControlsVisible] = useState(true);
  const [locked, setLocked] = useState(false);
  const [fill, setFill] = useState(false);
  const [audioOnly, setAudioOnly] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [isLandscape, setIsLandscape] = useState(false);
  const [controlError, setControlError] = useState<string | null>(null);
  const seekWidth = useRef(1);
  const duration = Number.isFinite(player.duration) ? player.duration : 0;
  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  useEffect(() => {
    let active = true;
    pauseForVideo();

    void (async () => {
      if (!videoUri) return;
      try {
        let resolvedUri = videoUri;
        if (assetId) {
          const info = await MediaLibrary.getAssetInfoAsync(assetId);
          if (Platform.OS === 'android' && info.localUri) resolvedUri = info.localUri;
        }
        if (!active) return;
        await player.replaceAsync({ uri: resolvedUri, metadata: { title } });
        if (active) player.play();
      } catch (loadError: unknown) {
        if (active) {
          setControlError(
            Platform.OS === 'android'
              ? 'This video format isn\'t supported on this phone.'
              : messageFrom(loadError),
          );
        }
      }
    })();

    return () => {
      active = false;
      try {
        player.pause();
      } catch (cleanupError: unknown) {
        console.error('Could not pause video player during unmount.', cleanupError);
      }
    };
  }, [assetId, pauseForVideo, player, title, videoUri]);

  const seek = (x: number) => {
    if (!duration) return;
    try {
      const target = Math.max(0, Math.min(duration, (x / seekWidth.current) * duration));
      player.seekBy(target - player.currentTime);
      setControlError(null);
    } catch (seekError: unknown) {
      setControlError(messageFrom(seekError));
    }
  };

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

  useEffect(() => {
    if (!controlsVisible || !isPlaying || locked) return;
    const timer = setTimeout(() => setControlsVisible(false), 3500);
    return () => clearTimeout(timer);
  }, [controlsVisible, isPlaying, locked]);

  const togglePlayback = () => {
    setControlError(null);
    try {
      if (isPlaying) player.pause();
      else player.play();
    } catch (playbackError: unknown) {
      setControlError(messageFrom(playbackError));
    }
  };

  const skip = (seconds: number) => {
    setControlError(null);
    try {
      const target = Math.max(0, Math.min(duration, currentTime + seconds));
      player.seekBy(target - player.currentTime);
    } catch (seekError: unknown) {
      setControlError(messageFrom(seekError));
    }
  };

  const toggleOrientation = async () => {
    if (Platform.OS === 'web') return;
    const landscape = !isLandscape;
    setControlError(null);
    try {
      await ScreenOrientation.lockAsync(
        landscape
          ? ScreenOrientation.OrientationLock.LANDSCAPE
          : ScreenOrientation.OrientationLock.PORTRAIT_UP,
      );
      setIsLandscape(landscape);
    } catch (orientationError: unknown) {
      setControlError(messageFrom(orientationError));
    }
  };

  const cycleSpeed = () => {
    const nextSpeed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setControlError(null);
    try {
      updatePlaybackRate(player, nextSpeed);
      setSpeed(nextSpeed);
    } catch (speedError: unknown) {
      setControlError(messageFrom(speedError));
    }
  };

  if (!hasAccess || !videoUri) {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar hidden />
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

  if (String(status) === 'error') {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar hidden />
        <View style={styles.centered}>
          <Text style={styles.title}>This video format isn't supported on this phone</Text>
          <Text style={styles.message}>Try a small MP4 or choose another video.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)/videos');
            }}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
            <Text style={styles.actionText}>Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const playbackError =
    status === 'error'
      ? playerError?.message ?? 'Unable to load this video.'
      : controlError;

  return (
    <SafeAreaView style={styles.root} edges={[]}>
      <StatusBar hidden />
      <View style={styles.videoViewport}>
        <VideoView
          player={player}
          nativeControls={false}
          contentFit={fill ? 'cover' : 'contain'}
          surfaceType="textureView"
          style={[StyleSheet.absoluteFill, audioOnly && styles.audioOnlyVideo]}
        />
        {audioOnly && (
          <View pointerEvents="none" style={styles.audioOnlyCard}>
            <SymbolView
              name={{ ios: 'waveform', android: 'graphic_eq', web: 'graphic_eq' }}
              size={54}
              tintColor={GOLD}
            />
            <Text style={styles.audioOnlyTitle}>Audio only</Text>
            <Text numberOfLines={1} style={styles.audioOnlySubtitle}>{title}</Text>
          </View>
        )}

        <Pressable
          accessibilityLabel={controlsVisible ? 'Hide video controls' : 'Show video controls'}
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!locked) setControlsVisible((visible) => !visible);
          }}
        />

        {playbackError && controlsVisible && (
          <View pointerEvents="none" style={styles.errorBanner}>
            <Text accessibilityRole="alert" style={styles.errorText}>{playbackError}</Text>
          </View>
        )}

        {locked ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Unlock video controls"
            onPress={() => {
              setLocked(false);
              setControlsVisible(true);
            }}
            style={[styles.unlock, { top: insets.top + 16 }]}>
            <Text style={styles.unlockText}>Unlock</Text>
          </Pressable>
        ) : controlsVisible ? (
          <>
            <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={() => {
                  if (router.canGoBack()) router.back();
                  else router.replace('/(tabs)/videos');
                }}
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
                <SymbolView
                  name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                  size={22}
                  tintColor="#FFFFFF"
                />
              </Pressable>
              <Text numberOfLines={1} style={styles.videoTitle}>{title}</Text>
              {Platform.OS !== 'web' ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isLandscape ? 'Switch to portrait' : 'Rotate to landscape'}
                  onPress={() => void toggleOrientation()}
                  style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
                  <SymbolView
                    name={{ ios: 'rotate.right', android: 'screen_rotation', web: 'screen_rotation' }}
                    size={22}
                    tintColor="#FFFFFF"
                  />
                </Pressable>
              ) : (
                <View style={styles.iconButton} />
              )}
            </View>

            <View pointerEvents="box-none" style={styles.centerControls}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Skip back 10 seconds"
                onPress={() => skip(-10)}
                style={({ pressed }) => [styles.skip, pressed && styles.pressed]}>
                <Text style={styles.skipText}>−10</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isPlaying ? 'Pause video' : 'Play video'}
                onPress={togglePlayback}
                style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}>
                <SymbolView
                  name={{
                    ios: isPlaying ? 'pause.fill' : 'play.fill',
                    android: isPlaying ? 'pause' : 'play_arrow',
                    web: isPlaying ? 'pause' : 'play_arrow',
                  }}
                  size={30}
                  tintColor="#14082E"
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Skip forward 10 seconds"
                onPress={() => skip(10)}
                style={({ pressed }) => [styles.skip, pressed && styles.pressed]}>
                <Text style={styles.skipText}>+10</Text>
              </Pressable>
            </View>

            <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 14) }]}>
              <View
                accessibilityRole="adjustable"
                accessibilityLabel="Video position"
                accessibilityValue={{
                  min: 0,
                  max: Math.floor(duration),
                  now: Math.floor(currentTime),
                }}
                onLayout={(event) => {
                  seekWidth.current = Math.max(event.nativeEvent.layout.width, 1);
                }}
                style={styles.seekBar}
                onStartShouldSetResponder={() => duration > 0}
                onMoveShouldSetResponder={() => duration > 0}
                onResponderGrant={(event) => seek(event.nativeEvent.locationX)}
                onResponderMove={(event) => seek(event.nativeEvent.locationX)}
                onResponderTerminationRequest={() => false}>
                <View style={styles.seekTrack}>
                  <View style={[styles.seekFill, { width: `${progress * 100}%` }]} />
                </View>
                <View style={[styles.seekThumb, { left: `${progress * 100}%` }]} />
              </View>
              <View style={styles.bottomRow}>
                <Text style={styles.time}>
                  {formatTime(currentTime)} <Text style={styles.duration}>/ {formatTime(duration)}</Text>
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Playback speed ${speed} times`}
                  onPress={cycleSpeed}
                  style={({ pressed }) => [styles.tag, pressed && styles.pressed]}>
                  <Text style={styles.tagText}>{speed}x</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={fill ? 'Fit video to screen' : 'Fill screen with video'}
                  onPress={() => setFill((current) => !current)}
                  style={({ pressed }) => [styles.tag, fill && styles.tagActive, pressed && styles.pressed]}>
                  <Text style={[styles.tagText, fill && styles.tagTextActive]}>
                    {fill ? 'Fill' : 'Fit'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={audioOnly ? 'Show video' : 'Audio only'}
                  onPress={() => setAudioOnly((current) => !current)}
                  style={({ pressed }) => [styles.tag, audioOnly && styles.tagActive, pressed && styles.pressed]}>
                  <Text style={[styles.tagText, audioOnly && styles.tagTextActive]}>
                    {audioOnly ? 'Video' : 'Audio'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Lock video controls"
                  onPress={() => {
                    setLocked(true);
                    setControlsVisible(false);
                  }}
                  style={({ pressed }) => [styles.tag, pressed && styles.pressed]}>
                  <Text style={styles.tagText}>Lock</Text>
                </Pressable>
              </View>
            </View>
          </>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const BAR = 'rgba(8,3,20,0.68)';
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B0418',
  },
  videoViewport: {
    flex: 1,
    backgroundColor: '#000000',
  },
  audioOnlyVideo: {
    opacity: 0,
  },
  audioOnlyCard: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#0B0418',
  },
  audioOnlyTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  audioOnlySubtitle: {
    maxWidth: '80%',
    color: '#C8BEDA',
    fontSize: 14,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingBottom: 10,
    backgroundColor: BAR,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  videoTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  centerControls: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
  },
  skip: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
    borderRadius: 24,
    backgroundColor: BAR,
  },
  skipText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  playButton: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 34,
    backgroundColor: GOLD,
  },
  bottomBar: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    gap: 6,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: BAR,
  },
  seekBar: {
    height: 28,
    justifyContent: 'center',
  },
  seekTrack: {
    height: 4,
    overflow: 'hidden',
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  seekFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: GOLD,
  },
  seekThumb: {
    position: 'absolute',
    top: 7,
    width: 14,
    height: 14,
    marginLeft: -7,
    borderRadius: 7,
    backgroundColor: GOLD,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  time: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  duration: {
    color: 'rgba(255,255,255,0.62)',
  },
  tag: {
    minWidth: 44,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 14,
  },
  tagActive: {
    borderColor: GOLD,
    backgroundColor: GOLD,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  tagTextActive: {
    color: '#14082E',
  },
  unlock: {
    position: 'absolute',
    left: 16,
    paddingHorizontal: 14,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: BAR,
  },
  unlockText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 28,
    backgroundColor: Brand.background,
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
  errorBanner: {
    position: 'absolute',
    top: 90,
    left: 18,
    right: 18,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(80,0,20,0.8)',
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 13,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
