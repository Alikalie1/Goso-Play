import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioStatus,
} from 'expo-audio';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import type { LocalTrack } from '@/lib/library';
import { getAudioPage } from '@/lib/library';
import { ensureTrack, getSettings, logPlay, saveSettings } from '@/lib/cloud';
import { useAuth } from '@/providers/AuthProvider';

export type RepeatMode = 'off' | 'all' | 'one';

type PlayerContextValue = {
  queue: LocalTrack[];
  currentTrack: LocalTrack | null;
  currentIndex: number;
  status: AudioStatus;
  isPlaying: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  sleepTimerMinutes: number | null;
  volume: number;
  error: string | null;
  playFrom: (tracks: LocalTrack[], index: number) => Promise<void>;
  togglePlayback: () => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  seekTo: (seconds: number) => Promise<void>;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setSleepTimer: (minutes: number | null) => void;
  setVolume: (volume: number) => void;
  pauseForVideo: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

const SERVER_PLAYER_VALUE: PlayerContextValue = {
  queue: [],
  currentTrack: null,
  currentIndex: -1,
  status: {
    id: 'server-render',
    currentTime: 0,
    playbackState: 'idle',
    timeControlStatus: 'paused',
    reasonForWaitingToPlay: '',
    mute: false,
    duration: 0,
    playing: false,
    loop: false,
    didJustFinish: false,
    isBuffering: false,
    isLoaded: false,
    playbackRate: 1,
    shouldCorrectPitch: true,
    isLive: false,
    currentOffsetFromLive: null,
    error: null,
  },
  isPlaying: false,
  shuffle: false,
  repeatMode: 'off',
  sleepTimerMinutes: null,
  volume: 1,
  error: null,
  playFrom: async () => {},
  togglePlayback: async () => {},
  next: async () => {},
  previous: async () => {},
  seekTo: async () => {},
  toggleShuffle: () => {},
  cycleRepeat: () => {},
  setSleepTimer: () => {},
  setVolume: () => {},
  pauseForVideo: () => {},
};

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Audio playback failed.';
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [isClientMounted, setIsClientMounted] = useState(false);

  useEffect(() => {
    setIsClientMounted(true);
  }, []);

  if (!isClientMounted) {
    return <PlayerContext.Provider value={SERVER_PLAYER_VALUE}>{children}</PlayerContext.Provider>;
  }

  return <AudioPlayerProvider>{children}</AudioPlayerProvider>;
}

function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const { isGuest, session } = useAuth();
  const userId = session?.user.id;
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [queue, setQueue] = useState<LocalTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);
  const [volume, setVolumeState] = useState(player.volume);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const audioMode = useRef<Promise<void>>(Promise.resolve());
  const sleepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishHandled = useRef(false);
  const cloudPlayRef = useRef<{
    trackId: Promise<string>;
    logged: boolean;
  } | null>(null);
  const currentTrack = queue[currentIndex] ?? null;

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [queueJson, positionJson] = await Promise.all([
          AsyncStorage.getItem('goso:queue'),
          AsyncStorage.getItem('goso:position'),
        ]);
        if (!active || !queueJson) return;
        const savedKeys = JSON.parse(queueJson) as string[];
        const page = await getAudioPage();
        const restoredQueue = page.items.filter((track) => savedKeys.includes(track.track_key));
        const savedIndex = Math.max(
          0,
          restoredQueue.findIndex((track) => track.track_key === savedKeys[0]),
        );
        if (restoredQueue.length === 0) return;
        setQueue(restoredQueue);
        setCurrentIndex(savedIndex);
        const position = Number(positionJson);
        if (Number.isFinite(position) && position > 0) {
          await audioMode.current;
          player.replace({ uri: restoredQueue[savedIndex].uri, name: restoredQueue[savedIndex].title });
          await player.seekTo(position);
        }
      } catch (restoreError: unknown) {
        setOperationError(messageFrom(restoreError));
      }
    })();
    return () => {
      active = false;
    };
  }, [player]);

  useEffect(() => {
    void AsyncStorage.setItem(
      'goso:queue',
      JSON.stringify(queue.map((track) => track.track_key)),
    ).catch(() => {});
  }, [queue]);

  useEffect(() => {
    if (!Number.isFinite(status.currentTime)) return;
    void AsyncStorage.setItem('goso:position', String(status.currentTime)).catch(() => {});
  }, [status.currentTime]);

  useEffect(() => {
    audioMode.current = setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
    void audioMode.current.catch((audioError: unknown) => {
      setOperationError(messageFrom(audioError));
    });
  }, []);

  useEffect(() => {
    let active = true;
    setCloudError(null);
    cloudPlayRef.current = null;
    if (!userId || isGuest) {
      setVolumeState(1);
      setShuffle(false);
      setRepeatMode('off');
      try {
        player.volume = 1;
      } catch (volumeError: unknown) {
        setOperationError(messageFrom(volumeError));
      }
      return () => {
        active = false;
      };
    }

    void (async () => {
      try {
        const settings = await getSettings();
        if (!active) return;
        if (!settings) {
          await saveSettings({ volume: 1, shuffle: false, repeat_mode: 'off' });
          return;
        }
        player.volume = 1;
        setVolumeState(1);
        setShuffle(settings.shuffle);
        setRepeatMode(settings.repeat_mode);
      } catch (settingsError: unknown) {
        if (active) {
          setCloudError(
            settingsError instanceof Error ? settingsError.message : 'Unable to load playback settings.',
          );
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [isGuest, player, userId]);

  const persistSettings = useCallback(
    (patch: { volume?: number; shuffle?: boolean; repeat_mode?: RepeatMode }) => {
      if (!userId || isGuest) return;
      void saveSettings(patch).then(
        () => setCloudError(null),
        (settingsError: unknown) => {
          setCloudError(
            settingsError instanceof Error ? settingsError.message : 'Unable to save playback settings.',
          );
        },
      );
    },
    [isGuest, userId],
  );

  const recordCloudPlay = useCallback((listenedMs: number) => {
    const activePlay = cloudPlayRef.current;
    if (!activePlay || activePlay.logged) return;
    activePlay.logged = true;
    void activePlay.trackId
      .then((trackId) => logPlay(trackId, listenedMs))
      .then(() => setCloudError(null))
      .catch((historyError: unknown) => {
        setCloudError(
          historyError instanceof Error ? historyError.message : 'Unable to save playback history.',
        );
      });
  }, []);

  const playTrackAt = useCallback(
    async (tracks: LocalTrack[], index: number) => {
      const selected = tracks[index];
      if (!selected) return;

      recordCloudPlay(Math.round(status.currentTime * 1000));
      setOperationError(null);
      setQueue(tracks);
      setCurrentIndex(index);
      finishHandled.current = false;
      if (userId && !isGuest) {
        const trackId = ensureTrack({
          filename: selected.filename,
          title: selected.title,
          durationMs: selected.durationMs,
          mediaType: 'audio',
        });
        cloudPlayRef.current = { trackId, logged: false };
        void trackId.catch((trackError: unknown) => {
          setCloudError(
            trackError instanceof Error ? trackError.message : 'Unable to sync this track.',
          );
        });
      } else {
        cloudPlayRef.current = null;
      }
      try {
        await audioMode.current;
        player.replace({ uri: selected.uri, name: selected.title });
        player.setActiveForLockScreen(true, {
          title: selected.title,
          artist: 'Goso Play',
          albumTitle: 'Goso Play',
        });
        player.play();
      } catch (playbackError: unknown) {
        setOperationError(messageFrom(playbackError));
      }
    },
    [isGuest, player, recordCloudPlay, status.currentTime, userId],
  );

  const playFrom = useCallback(
    async (tracks: LocalTrack[], index: number) => {
      await playTrackAt(tracks, index);
    },
    [playTrackAt],
  );

  const next = useCallback(async () => {
    if (queue.length === 0 || currentIndex < 0) return;

    let nextIndex = currentIndex + 1;
    if (shuffle && queue.length > 1) {
      nextIndex = Math.floor(Math.random() * (queue.length - 1));
      if (nextIndex >= currentIndex) nextIndex += 1;
    } else if (nextIndex >= queue.length) {
      if (repeatMode !== 'all') {
        player.pause();
        return;
      }
      nextIndex = 0;
    }

    await playTrackAt(queue, nextIndex);
  }, [currentIndex, player, playTrackAt, queue, repeatMode, shuffle]);

  const previous = useCallback(async () => {
    if (queue.length === 0 || currentIndex < 0) return;
    try {
      if (status.currentTime > 3) {
        await player.seekTo(0);
        return;
      }
      const previousIndex =
        currentIndex > 0 ? currentIndex - 1 : repeatMode === 'all' ? queue.length - 1 : 0;
      await playTrackAt(queue, previousIndex);
    } catch (playbackError: unknown) {
      setOperationError(messageFrom(playbackError));
    }
  }, [currentIndex, player, playTrackAt, queue, repeatMode, status.currentTime]);

  const togglePlayback = useCallback(async () => {
    if (!currentTrack) return;
    setOperationError(null);
    try {
      await audioMode.current;
      if (status.playing) {
        player.pause();
      } else {
        player.play();
      }
    } catch (playbackError: unknown) {
      setOperationError(messageFrom(playbackError));
    }
  }, [currentTrack, player, status.playing]);

  const seekTo = useCallback(
    async (seconds: number) => {
      const duration = status.duration || currentTrack?.durationMs / 1000 || 0;
      const position = Math.min(Math.max(seconds, 0), duration);
      try {
        await player.seekTo(position);
        setOperationError(null);
      } catch (playbackError: unknown) {
        setOperationError(messageFrom(playbackError));
      }
    },
    [currentTrack, player, status.duration],
  );

  const toggleShuffle = useCallback(() => {
    const nextShuffle = !shuffle;
    setShuffle(nextShuffle);
    persistSettings({ shuffle: nextShuffle });
  }, [persistSettings, shuffle]);

  const cycleRepeat = useCallback(() => {
    const nextMode = repeatMode === 'off' ? 'all' : repeatMode === 'all' ? 'one' : 'off';
    setRepeatMode(nextMode);
    persistSettings({ repeat_mode: nextMode });
  }, [persistSettings, repeatMode]);

  const setSleepTimer = useCallback(
    (minutes: number | null) => {
      if (sleepTimer.current) clearTimeout(sleepTimer.current);
      sleepTimer.current = null;
      if (minutes === null) {
        setSleepTimerMinutes(null);
        return;
      }
      if (!Number.isFinite(minutes) || minutes < 1) {
        setSleepTimerMinutes(null);
        setOperationError('Sleep timer duration must be at least one minute.');
        return;
      }
      setOperationError(null);
      setSleepTimerMinutes(minutes);
      sleepTimer.current = setTimeout(() => {
        sleepTimer.current = null;
        setSleepTimerMinutes(null);
        try {
          player.pause();
        } catch (timerError: unknown) {
          setOperationError(messageFrom(timerError));
        }
      }, minutes * 60_000);
    },
    [player],
  );

  useEffect(
    () => () => {
      if (sleepTimer.current) clearTimeout(sleepTimer.current);
    },
    [],
  );

  const setVolume = useCallback(
    (nextVolume: number) => {
      try {
        player.volume = 1;
        setVolumeState(1);
        setOperationError(null);
      } catch (volumeError: unknown) {
        setOperationError(messageFrom(volumeError));
      }
    },
    [persistSettings, player],
  );

  const pauseForVideo = useCallback(() => {
    try {
      player.pause();
    } catch (playbackError: unknown) {
      setOperationError(messageFrom(playbackError));
    }
  }, [player]);

  useEffect(() => {
    if (!status.didJustFinish) {
      finishHandled.current = false;
      return;
    }
    if (finishHandled.current) return;
    finishHandled.current = true;
    if (repeatMode === 'one') {
      void player
        .seekTo(0)
        .then(() => player.play())
        .catch((playbackError: unknown) => setOperationError(messageFrom(playbackError)));
    } else {
      recordCloudPlay(Math.round(status.currentTime * 1000));
      void next();
    }
  }, [next, player, recordCloudPlay, repeatMode, status.currentTime, status.didJustFinish]);

  const value = useMemo(
    () => ({
      queue,
      currentTrack,
      currentIndex,
      status,
      isPlaying: status.playing,
      shuffle,
      repeatMode,
      sleepTimerMinutes,
      volume,
      error: status.error || operationError || cloudError,
      playFrom,
      togglePlayback,
      next,
      previous,
      seekTo,
      toggleShuffle,
      cycleRepeat,
      setSleepTimer,
      setVolume,
      pauseForVideo,
    }),
    [
      queue,
      currentTrack,
      currentIndex,
      status,
      shuffle,
      repeatMode,
      sleepTimerMinutes,
      volume,
      operationError,
      cloudError,
      playFrom,
      togglePlayback,
      next,
      previous,
      seekTo,
      toggleShuffle,
      cycleRepeat,
      setSleepTimer,
      setVolume,
      pauseForVideo,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerContextValue {
  const context = useContext(PlayerContext);
  if (!context) throw new Error('usePlayer must be used within PlayerProvider.');
  return context;
}
