import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoverArt } from '@/components/CoverArt';
import { PlayingBars } from '@/components/PlayingBars';
import { usePlayer } from '@/components/PlayerProvider';
import { Brand } from '@/constants/theme';
import {
  addToPlaylist,
  deletePlaylist,
  ensureTrack,
  getCuratedItems,
  getFavorites,
  getPlaylistTracks,
  removeFromPlaylist,
  renamePlaylist,
  updatePlaylistPositions,
  type CloudPlaylistTrack,
} from '@/lib/cloud';
import { getAudioPage, type LocalTrack } from '@/lib/library';
import { findLocal, setLocalTracks } from '@/lib/libraryStore';
import { usePagedMedia } from '@/hooks/usePagedMedia';
import { requireAccount } from '@/lib/requireAccount';
import { useAuth } from '@/providers/AuthProvider';

type PlaylistType = 'user' | 'fav' | 'curated';
const getTrackKey = (track: LocalTrack) => track.track_key;

type PlaylistRow = {
  id: string;
  trackKey: string | null;
  title: string;
  artist: string;
  durationMs: number;
  position: number;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function formatDuration(durationMs: number): string {
  const seconds = Math.max(0, Math.floor(durationMs / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function shuffleTracks(tracks: LocalTrack[]): LocalTrack[] {
  const shuffled = [...tracks];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

function normalizePlaylistTracks(tracks: CloudPlaylistTrack[]): PlaylistRow[] {
  return tracks.map((item, index) => ({
    id: item.id,
    trackKey: item.tracks?.track_key ?? null,
    title: item.tracks?.title ?? 'Unavailable track',
    artist: item.tracks?.artist ?? 'Unknown artist',
    durationMs: item.tracks?.duration_ms ?? 0,
    position: item.position ?? index,
  }));
}

export default function PlaylistDetailScreen() {
  const params = useLocalSearchParams<{
    id?: string | string[];
    name?: string | string[];
    type?: string | string[];
    cover?: string | string[];
  }>();
  const id = firstParam(params.id);
  const name = firstParam(params.name) ?? 'Playlist';
  const coverUri = firstParam(params.cover) || undefined;
  const typeValue = firstParam(params.type);
  const type: PlaylistType | null =
    typeValue === 'user' || typeValue === 'fav' || typeValue === 'curated'
      ? typeValue
      : null;
  const router = useRouter();
  const { isGuest, session } = useAuth();
  const { currentIndex, currentTrack, isPlaying, playFrom, queue } = usePlayer();
  const {
    items: localTracks,
    isLoading: isLoadingLocalTracks,
    isLoadingMore,
    hasNextPage,
    error: localLibraryError,
    loadMore,
  } = usePagedMedia(getAudioPage, getTrackKey);
  const [rows, setRows] = useState<PlaylistRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [playlistName, setPlaylistName] = useState(name);

  useEffect(() => {
    setLocalTracks(localTracks);
  }, [localTracks]);

  const load = useCallback(async () => {
    if (!id || !type) {
      setError('This playlist link is incomplete.');
      setIsLoading(false);
      return;
    }
    if (type !== 'curated' && (!session || isGuest)) return;

    setIsLoading(true);
    setError(null);
    try {
      if (type === 'user') {
        setRows(normalizePlaylistTracks(await getPlaylistTracks(id)));
      } else if (type === 'fav') {
        const favorites = await getFavorites();
        setRows(favorites.map((track, index) => ({
          id: track.id,
          trackKey: track.track_key,
          title: track.title,
          artist: track.artist ?? 'Unknown artist',
          durationMs: track.duration_ms,
          position: index,
        })));
      } else {
        const curated = await getCuratedItems(id);
        setRows(curated.map((track, index) => ({
          id: track.id,
          trackKey: track.track_key,
          title: track.title,
          artist: 'Goso Play',
          durationMs: track.duration_ms,
          position: track.position ?? index,
        })));
      }
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load this playlist.');
    } finally {
      setIsLoading(false);
    }
  }, [id, isGuest, session, type]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const playable = useMemo(
    () => rows.flatMap((row) => {
      if (!row.trackKey) return [];
      const local = localTracks.find((track) => track.track_key === row.trackKey)
        ?? findLocal(row.trackKey);
      return local ? [local] : [];
    }),
    [localTracks, rows],
  );
  const filteredLocalTracks = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return query
      ? localTracks.filter((track) =>
        `${track.title} ${track.filename}`.toLocaleLowerCase().includes(query),
      )
      : localTracks;
  }, [localTracks, search]);
  const totalMinutes = Math.round(rows.reduce((total, row) => total + row.durationMs, 0) / 60_000);
  const isCurrentTrack = (trackKey: string | null) =>
    Boolean(trackKey && currentTrack?.track_key === trackKey);

  const playAt = (row: PlaylistRow) => {
    if (!row.trackKey) return;
    const playIndex = playable.findIndex((track) => track.track_key === row.trackKey);
    if (playIndex < 0) {
      setMessage('This song is not available in the device library.');
      return;
    }
    void playFrom(playable, playIndex);
  };

  const playAll = () => {
    if (!playable.length) {
      setMessage('None of these songs are available in the device library.');
      return;
    }
    void playFrom(playable, 0);
  };

  const playShuffled = () => {
    if (!playable.length) {
      setMessage('None of these songs are available in the device library.');
      return;
    }
    void playFrom(shuffleTracks(playable), 0);
  };

  const moveRow = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length || isSaving) return;
    const previousRows = rows;
    const reordered = [...rows];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    const updated = reordered.map((row, position) => ({ ...row, position }));
    setRows(updated);
    setIsSaving(true);
    setError(null);
    try {
      await updatePlaylistPositions(updated.map((row) => ({ id: row.id, position: row.position })));
    } catch (moveError: unknown) {
      setRows(previousRows);
      setError(moveError instanceof Error ? moveError.message : 'Unable to reorder tracks.');
    } finally {
      setIsSaving(false);
    }
  };

  const removeRow = async (row: PlaylistRow) => {
    if (isSaving) return;
    const previousRows = rows;
    setRows((current) => current.filter((item) => item.id !== row.id));
    setIsSaving(true);
    setError(null);
    try {
      await removeFromPlaylist(row.id);
      setMessage(`Removed “${row.title}”.`);
    } catch (removeError: unknown) {
      setRows(previousRows);
      setError(removeError instanceof Error ? removeError.message : 'Unable to remove this track.');
    } finally {
      setIsSaving(false);
    }
  };

  const addTrack = async (track: LocalTrack) => {
    if (!id || type !== 'user' || isSaving) return;
    if (rows.some((row) => row.trackKey === track.track_key)) {
      setMessage('This song is already in the playlist.');
      return;
    }
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const trackId = await ensureTrack({
        filename: track.filename,
        title: track.title,
        durationMs: track.durationMs,
        mediaType: 'audio',
      });
      await addToPlaylist(id, trackId);
      setMessage(`Added “${track.title}”.`);
      await load();
    } catch (addError: unknown) {
      setError(addError instanceof Error ? addError.message : 'Unable to add this song.');
    } finally {
      setIsSaving(false);
    }
  };

  const savePlaylistName = async () => {
    const normalizedName = playlistName.trim();
    if (!id || normalizedName.length === 0) {
      setError('Enter a playlist name.');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await renamePlaylist(id, normalizedName);
      setMessage('Playlist renamed.');
    } catch (renameError: unknown) {
      setError(renameError instanceof Error ? renameError.message : 'Unable to rename this playlist.');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!id) return;
    Alert.alert('Delete playlist', `Delete “${playlistName}”? The songs stay in your library.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deletePlaylist(id)
            .then(() => router.back())
            .catch((deleteError: unknown) => {
              setError(
                deleteError instanceof Error ? deleteError.message : 'Unable to delete this playlist.',
              );
            });
        },
      },
    ]);
  };

  if ((isGuest || !session) && type !== 'curated') {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.title}>Sign in to view this playlist</Text>
        <Text style={styles.muted}>Your playlists and favorites are saved to your account.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => requireAccount(isGuest, 'playlists and favorites')}
          style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Sign up</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const Header = (
    <View style={styles.playlistHeader}>
      <CoverArt
        uri={coverUri}
        style={styles.heroCover}
        accessibilityLabel={`${name} cover`}
      />
      {isEditing && type === 'user' ? (
        <View style={styles.renameRow}>
          <TextInput
            accessibilityLabel="Rename playlist"
            onChangeText={setPlaylistName}
            onSubmitEditing={() => void savePlaylistName()}
            placeholder="Playlist name"
            placeholderTextColor={Brand.textMuted}
            returnKeyType="done"
            style={styles.renameInput}
            value={playlistName}
          />
          <Pressable
            accessibilityRole="button"
            disabled={isSaving}
            onPress={() => void savePlaylistName()}
            style={styles.smallAction}>
            <Text style={styles.smallActionText}>Save</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={styles.title}>{playlistName.trim() || name}</Text>
      )}
      <Text style={styles.muted}>
        {formatSongCount(rows.length)} · {totalMinutes} min
      </Text>
      <View style={styles.playActions}>
        <Pressable
          accessibilityRole="button"
          onPress={playAll}
          style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}>
          <Text style={styles.playButtonText}>▶  Play</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={playShuffled}
          style={({ pressed }) => [styles.shuffleButton, pressed && styles.pressed]}>
          <Text style={styles.shuffleText}>⇄  Shuffle</Text>
        </Pressable>
      </View>
      {isEditing && type === 'user' ? (
        <Pressable
          accessibilityRole="button"
          onPress={confirmDelete}
          style={styles.deletePlaylistButton}>
          <Text style={styles.deletePlaylistText}>Delete playlist</Text>
        </Pressable>
      ) : null}
      {message ? <Text accessibilityRole="status" style={styles.success}>{message}</Text> : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {localLibraryError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          Device songs unavailable: {localLibraryError}
        </Text>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={styles.navigation}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.navigationTitle}>
          {type === 'curated' ? 'FROM GOSO PLAY' : 'PLAYLIST'}
        </Text>
        {type === 'user' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setIsEditing((editing) => !editing)}
            style={styles.editButton}>
            <Text style={styles.editText}>{isEditing ? 'Done' : 'Edit'}</Text>
          </Pressable>
        ) : (
          <View style={styles.editButton} />
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator color={Brand.gold} style={styles.loading} />
      ) : (
        <FlatList
          contentContainerStyle={styles.listContent}
          data={rows}
          keyExtractor={(row) => row.id}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {type === 'fav' ? 'No favorites yet. Tap a heart on a song.' : 'No songs in this playlist yet.'}
            </Text>
          }
          ListFooterComponent={
            type === 'user' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setSearch('');
                  setIsAddModalVisible(true);
                }}
                style={({ pressed }) => [styles.addSongsRow, pressed && styles.pressed]}>
                <Text style={styles.addSongsText}>+  Add songs</Text>
              </Pressable>
            ) : undefined
          }
          ListHeaderComponent={Header}
          renderItem={({ item, index }) => {
            const local = item.trackKey
              ? localTracks.find((track) => track.track_key === item.trackKey)
                ?? findLocal(item.trackKey)
              : undefined;
            const playing = isCurrentTrack(item.trackKey);
            return (
              <View style={[styles.trackRow, playing && styles.trackRowPlaying]}>
                {isEditing && type === 'user' ? (
                  <View style={styles.reorderControls}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Move ${item.title} up`}
                      disabled={index === 0 || isSaving}
                      onPress={() => void moveRow(index, -1)}
                      style={styles.reorderButton}>
                      <Text style={styles.reorderText}>▲</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Move ${item.title} down`}
                      disabled={index === rows.length - 1 || isSaving}
                      onPress={() => void moveRow(index, 1)}
                      style={styles.reorderButton}>
                      <Text style={styles.reorderText}>▼</Text>
                    </Pressable>
                  </View>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={local ? `Play ${item.title}` : `${item.title}, not on this device`}
                  disabled={!local}
                  onPress={() => playAt(item)}
                  style={({ pressed }) => [
                    styles.trackMain,
                    !local && styles.trackUnavailable,
                    pressed && styles.pressed,
                  ]}>
                  <View style={styles.coverWrap}>
                    <CoverArt style={styles.trackCover} accessibilityLabel={`${item.title} cover`} />
                    {playing && isPlaying && queue[currentIndex] ? <PlayingBars /> : null}
                  </View>
                  <View style={styles.trackCopy}>
                    <Text numberOfLines={1} style={styles.trackTitle}>{item.title}</Text>
                    <Text numberOfLines={1} style={styles.trackSubtitle}>
                      {local
                        ? `${item.artist} · ${formatDuration(item.durationMs)}`
                        : 'Not on this device'}
                    </Text>
                  </View>
                </Pressable>
                {isEditing && type === 'user' ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${item.title} from playlist`}
                    disabled={isSaving}
                    onPress={() => void removeRow(item)}
                    style={styles.removeButton}>
                    <Text style={styles.removeText}>×</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
        />
      )}

      <Modal
        animationType="slide"
        onRequestClose={() => setIsAddModalVisible(false)}
        transparent
        visible={isAddModalVisible}>
        <Pressable
          style={styles.modalScrim}
          onPress={() => setIsAddModalVisible(false)}
        />
        <View style={styles.modalSheet}>
          <Text style={styles.modalTitle}>Add songs</Text>
          <TextInput
            accessibilityLabel="Search device songs"
            onChangeText={setSearch}
            placeholder="Search songs"
            placeholderTextColor={Brand.textMuted}
            style={styles.searchInput}
            value={search}
          />
          {localLibraryError ? (
            <Text accessibilityRole="alert" style={styles.error}>{localLibraryError}</Text>
          ) : null}
          <ScrollView style={styles.addSongList}>
            {filteredLocalTracks.map((track) => {
              const added = rows.some((row) => row.trackKey === track.track_key);
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: added || isSaving, selected: added }}
                  key={track.track_key}
                  disabled={added || isSaving}
                  onPress={() => void addTrack(track)}
                  style={({ pressed }) => [
                    styles.addSongItem,
                    added && styles.addedSongItem,
                    pressed && styles.pressed,
                  ]}>
                  <View style={styles.trackCopy}>
                    <Text numberOfLines={1} style={styles.trackTitle}>{track.title}</Text>
                    <Text style={styles.trackSubtitle}>
                      Unknown artist · {formatDuration(track.durationMs)}
                    </Text>
                  </View>
                  <Text style={styles.addSongAction}>{added ? 'Added' : '+'}</Text>
                </Pressable>
              );
            })}
            {hasNextPage ? (
              <Pressable
                accessibilityRole="button"
                disabled={isLoadingMore}
                onPress={() => void loadMore()}
                style={styles.loadMoreButton}>
                <Text style={styles.addSongAction}>
                  {isLoadingMore ? 'Loading…' : 'Load more songs'}
                </Text>
              </Pressable>
            ) : null}
            {isLoadingLocalTracks && localTracks.length === 0 ? (
              <ActivityIndicator color={Brand.gold} style={styles.loading} />
            ) : null}
          </ScrollView>
          {message ? <Text accessibilityRole="status" style={styles.success}>{message}</Text> : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => setIsAddModalVisible(false)}
            style={styles.modalDone}>
            <Text style={styles.editText}>Done</Text>
          </Pressable>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function formatSongCount(count: number): string {
  return `${count} ${count === 1 ? 'song' : 'songs'}`;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 28,
    backgroundColor: Brand.background,
  },
  navigation: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  backText: {
    color: Brand.text,
    fontSize: 32,
  },
  navigationTitle: {
    color: Brand.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  editButton: {
    width: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  editText: {
    color: Brand.pink,
    fontSize: 13,
    fontWeight: '700',
  },
  loading: {
    marginTop: 32,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  playlistHeader: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 18,
  },
  heroCover: {
    width: 176,
    height: 176,
    borderRadius: 24,
    marginBottom: 15,
  },
  title: {
    color: Brand.text,
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
  },
  muted: {
    color: Brand.textMuted,
    fontSize: 13,
    marginTop: 6,
  },
  renameRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 7,
  },
  renameInput: {
    flex: 1,
    height: 42,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 12,
    color: Brand.text,
    backgroundColor: Brand.surface,
  },
  smallAction: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: Brand.surfaceRaised,
  },
  smallActionText: {
    color: Brand.text,
    fontSize: 12,
    fontWeight: '700',
  },
  playActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15,
  },
  playButton: {
    minWidth: 112,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 22,
    backgroundColor: Brand.gold,
  },
  playButtonText: {
    color: Brand.background,
    fontSize: 13,
    fontWeight: '800',
  },
  shuffleButton: {
    minWidth: 112,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: Brand.violet,
    borderRadius: 22,
  },
  shuffleText: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '700',
  },
  deletePlaylistButton: {
    marginTop: 14,
    padding: 8,
  },
  deletePlaylistText: {
    color: Brand.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  success: {
    color: Brand.success,
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
  },
  error: {
    color: Brand.danger,
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
  },
  empty: {
    color: Brand.textMuted,
    fontSize: 13,
    padding: 20,
    textAlign: 'center',
  },
  trackRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 7,
    borderRadius: 14,
  },
  trackRowPlaying: {
    backgroundColor: Brand.surfaceRaised,
  },
  reorderControls: {
    width: 22,
    alignItems: 'center',
  },
  reorderButton: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reorderText: {
    color: Brand.textMuted,
    fontSize: 11,
  },
  trackMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  trackUnavailable: {
    opacity: 0.52,
  },
  coverWrap: {
    position: 'relative',
  },
  trackCover: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  trackCopy: {
    flex: 1,
    minWidth: 0,
  },
  trackTitle: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '700',
  },
  trackSubtitle: {
    color: Brand.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  removeButton: {
    width: 34,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: Brand.danger,
    fontSize: 23,
  },
  addSongsRow: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginTop: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 14,
  },
  addSongsText: {
    color: Brand.gold,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
  modalScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalSheet: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    maxHeight: '82%',
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 28,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: Brand.surface,
  },
  modalTitle: {
    color: Brand.text,
    fontSize: 19,
    fontWeight: '800',
  },
  searchInput: {
    height: 42,
    paddingHorizontal: 12,
    marginTop: 12,
    marginBottom: 7,
    borderRadius: 12,
    backgroundColor: Brand.background,
    color: Brand.text,
  },
  addSongList: {
    maxHeight: 380,
  },
  addSongItem: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 9,
    borderRadius: 12,
  },
  addedSongItem: {
    opacity: 0.55,
  },
  addSongAction: {
    color: Brand.gold,
    fontSize: 13,
    fontWeight: '800',
  },
  loadMoreButton: {
    alignItems: 'center',
    padding: 15,
  },
  modalDone: {
    alignSelf: 'flex-end',
    padding: 12,
  },
  primaryButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: Brand.violet,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
