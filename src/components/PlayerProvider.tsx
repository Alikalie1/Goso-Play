import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioStatus,
} from 'expo-audio';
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

export type RepeatMode = 'off' | 'all' | 'one';

type PlayerContextValue = {
  queue: LocalTrack[];
  currentTrack: LocalTrack | null;
  currentIndex: number;
  status: AudioStatus;
  isPlaying: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  error: string | null;
  playFrom: (tracks: LocalTrack[], index: number) => Promise<void>;
  togglePlayback: () => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  seekTo: (seconds: number) => Promise<void>;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Audio playback failed.';
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [queue, setQueue] = useState<LocalTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [operationError, setOperationError] = useState<string | null>(null);
  const audioMode = useRef<Promise<void>>(Promise.resolve());
  const finishHandled = useRef(false);
  const currentTrack = queue[currentIndex] ?? null;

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

  const playTrackAt = useCallback(
    async (tracks: LocalTrack[], index: number) => {
      const selected = tracks[index];
      if (!selected) return;

      setOperationError(null);
      setQueue(tracks);
      setCurrentIndex(index);
      finishHandled.current = false;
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
    [player],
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

  const toggleShuffle = useCallback(() => setShuffle((current) => !current), []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((current) => {
      if (current === 'off') return 'all';
      if (current === 'all') return 'one';
      return 'off';
    });
  }, []);

  useEffect(() => {
    if (!status.didJustFinish || finishHandled.current) return;
    finishHandled.current = true;
    if (repeatMode === 'one') {
      void player
        .seekTo(0)
        .then(() => player.play())
        .catch((playbackError: unknown) => setOperationError(messageFrom(playbackError)));
    } else {
      void next();
    }
  }, [next, player, repeatMode, status.didJustFinish]);

  const value = useMemo(
    () => ({
      queue,
      currentTrack,
      currentIndex,
      status,
      isPlaying: status.playing,
      shuffle,
      repeatMode,
      error: status.error || operationError,
      playFrom,
      togglePlayback,
      next,
      previous,
      seekTo,
      toggleShuffle,
      cycleRepeat,
    }),
    [
      queue,
      currentTrack,
      currentIndex,
      status,
      shuffle,
      repeatMode,
      operationError,
      playFrom,
      togglePlayback,
      next,
      previous,
      seekTo,
      toggleShuffle,
      cycleRepeat,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerContextValue {
  const context = useContext(PlayerContext);
  if (!context) throw new Error('usePlayer must be used within PlayerProvider.');
  return context;
}
