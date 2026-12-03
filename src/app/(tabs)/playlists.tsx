import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import type { ImageStyle } from 'expo-image';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoverArt } from '@/components/CoverArt';
import { usePlayer } from '@/components/PlayerProvider';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import {
  addToPlaylist,
  createPlaylist,
  deletePlaylist,
  ensureTrack,
  getCuratedItems,
  getFavorites,
  getFeatured,
  getPlaylistTracks,
  getPlaylists,
  removeFromPlaylist,
  renamePlaylist,
  type CloudPlaylist,
  type CloudPlaylistTrack,
  type CloudTrack,
} from '@/lib/cloud';
import { getAudioPage, type LocalTrack } from '@/lib/library';
import { requireAccount } from '@/lib/requireAccount';
import { useAuth } from '@/providers/AuthProvider';
import { usePagedMedia } from '@/hooks/usePagedMedia';

type CuratedPlaylist = {
  id: string;
  title: string;
  description: string;
  cover_url: string | null;
  is_featured: boolean;
};

type CuratedItem = {
  id: string;
  track_key: string;
  title: string;
  duration_ms: number;
  position: number;
};

const getTrackKey = (track: LocalTrack) => track.track_key;
const coverStyle: ImageStyle = { width: 58, height: 58, borderRadius: 12 };

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to load cloud playlists.';
}

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000);
  return `${Math.floor(totalSeconds / 60)}:${(totalSeconds % 60).toString().padStart(2, '0')}`;
}

export default function PlaylistsScreen() {
  const { isGuest, session } = useAuth();
  const userId = session?.user.id;
  const router = useRouter();
  const { currentTrack, playFrom } = usePlayer();
  const {
    items: localTracks,
    error: localLibraryError,
    hasNextPage: hasMoreLocalTracks,
    isLoadingMore: isLoadingMoreTracks,
    loadMore: loadMoreLocalTracks,
  } = usePagedMedia(getAudioPage, getTrackKey);
  const [playlists, setPlaylists] = useState<CloudPlaylist[]>([]);
  const [favorites, setFavorites] = useState<CloudTrack[]>([]);
  const [curatedPlaylists, setCuratedPlaylists] = useState<CuratedPlaylist[]>([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [playlistTracks, setPlaylistTracks] = useState<CloudPlaylistTrack[]>([]);
  const [selectedCuratedId, setSelectedCuratedId] = useState<string | null>(null);
  const [curatedItems, setCuratedItems] = useState<CuratedItem[]>([]);
  const [playlistName, setPlaylistName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadCloudData = useCallback(async () => {
    if (!userId || isGuest) return;
    setIsLoading(true);
    try {
      const [nextPlaylists, nextFavorites, nextFeatured] = await Promise.all([
        getPlaylists(),
        getFavorites(),
        getFeatured(),
      ]);
      setPlaylists(nextPlaylists);
      setFavorites(nextFavorites);
      setCuratedPlaylists(nextFeatured as CuratedPlaylist[]);
      setError(null);
    } catch (loadError: unknown) {
      setError(messageFrom(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [isGuest, userId]);

  useFocusEffect(
    useCallback(() => {
      requireAccount(isGuest, 'cloud playlists and favorites');
      if (!userId || isGuest) return;
      void loadCloudData();
    }, [isGuest, loadCloudData, userId]),
  );

  useEffect(() => {
    let active = true;
    if (!selectedPlaylistId || !userId || isGuest) {
      setPlaylistTracks([]);
      return () => {
        active = false;
      };
    }
    setPlaylistTracks([]);
    void getPlaylistTracks(selectedPlaylistId)
      .then((tracks) => {
        if (active) setPlaylistTracks(tracks);
      })
      .catch((loadError: unknown) => {
        if (active) setError(messageFrom(loadError));
      });
    return () => {
      active = false;
    };
  }, [isGuest, selectedPlaylistId, userId]);

  useEffect(() => {
    let active = true;
    if (!selectedCuratedId) {
      setCuratedItems([]);
      return () => {
        active = false;
      };
    }
    void getCuratedItems(selectedCuratedId)
      .then((items) => {
        if (active) setCuratedItems(items as CuratedItem[]);
      })
      .catch((loadError: unknown) => {
        if (active) setError(messageFrom(loadError));
      });
    return () => {
      active = false;
    };
  }, [selectedCuratedId]);

  const selectedPlaylist = playlists.find((playlist) => playlist.id === selectedPlaylistId) ?? null;

  const refreshSelectedPlaylist = async (playlistId: string) => {
    const tracks = await getPlaylistTracks(playlistId);
    setPlaylistTracks(tracks);
  };

  const savePlaylistName = async () => {
    const normalizedName = playlistName.trim();
    if (!normalizedName) {
      setError('Enter a playlist name.');
      return;
    }
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      if (selectedPlaylistId) {
        await renamePlaylist(selectedPlaylistId, normalizedName);
        setMessage('Playlist renamed.');
      } else {
        const created = await createPlaylist(normalizedName);
        setSelectedPlaylistId(created.id);
        setMessage('Playlist created.');
      }
      await loadCloudData();
    } catch (saveError: unknown) {
      setError(messageFrom(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const removeSelectedPlaylist = async () => {
    if (!selectedPlaylistId) return;
    setIsSaving(true);
    setError(null);
    try {
      await deletePlaylist(selectedPlaylistId);
      setSelectedPlaylistId(null);
      setPlaylistName('');
      setConfirmDelete(false);
      setPlaylistTracks([]);
      setMessage('Playlist deleted.');
      await loadCloudData();
    } catch (deleteError: unknown) {
      setError(messageFrom(deleteError));
    } finally {
      setIsSaving(false);
    }
  };

  const addCurrentTrack = async () => {
    if (!selectedPlaylistId || !currentTrack) {
      setError('Choose a playlist and start a song before adding it.');
      return;
    }
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const trackId = await ensureTrack({
        filename: currentTrack.filename,
        title: currentTrack.title,
        durationMs: currentTrack.durationMs,
        mediaType: 'audio',
      });
      await addToPlaylist(selectedPlaylistId, trackId);
      await refreshSelectedPlaylist(selectedPlaylistId);
      setMessage(`Added “${currentTrack.title}” to the playlist.`);
    } catch (addError: unknown) {
      setError(messageFrom(addError));
    } finally {
      setIsSaving(false);
    }
  };

  const removeTrack = async (itemId: string) => {
    if (!selectedPlaylistId) return;
    setError(null);
    try {
      await removeFromPlaylist(itemId);
      await refreshSelectedPlaylist(selectedPlaylistId);
    } catch (removeError: unknown) {
      setError(messageFrom(removeError));
    }
  };

  const playLocalTrack = (trackKey: string) => {
    const index = localTracks.findIndex((track) => track.track_key === trackKey);
    if (index < 0) {
      setMessage('This track is not available in the device library.');
      return;
    }
    void playFrom(localTracks, index);
  };

  if (isGuest || !userId) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.title}>Your cloud library</Text>
        <Text style={styles.description}>
          Sign in to manage playlists, favorites, and curated collections.
        </Text>
        <PrimaryButton title="Sign up" onPress={() => router.push('/(auth)/signup')} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>GOSO PLAY</Text>
          <Text style={styles.title}>Playlists</Text>
          <Text style={styles.description}>Your playlists and favorites are synced to your account.</Text>
        </View>

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={Brand.gold} size="large" />
            <Text style={styles.muted}>Syncing your cloud library…</Text>
          </View>
        ) : null}
        {error && (
          <View style={styles.notice}>
            <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
            <PrimaryButton title="Retry sync" onPress={() => void loadCloudData()} loading={isLoading} />
          </View>
        )}
        {message && <Text accessibilityRole="status" style={styles.success}>{message}</Text>}
        {localLibraryError && (
          <Text accessibilityRole="alert" style={styles.error}>
            Device songs unavailable: {localLibraryError}
          </Text>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your playlists</Text>
          <View style={styles.inputRow}>
            <TextInput
              accessibilityLabel={selectedPlaylist ? 'Rename playlist' : 'New playlist name'}
              onChangeText={setPlaylistName}
              onSubmitEditing={() => void savePlaylistName()}
              placeholder={selectedPlaylist ? 'Playlist name' : 'New playlist name'}
              placeholderTextColor={Brand.textMuted}
              returnKeyType="done"
              style={styles.input}
              value={playlistName}
            />
            <PrimaryButton
              title={selectedPlaylist ? 'Save' : 'Create'}
              onPress={() => void savePlaylistName()}
              loading={isSaving}
            />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chipRow}>
              {playlists.map((playlist) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedPlaylistId === playlist.id }}
                  key={playlist.id}
                  onPress={() => {
                    setSelectedPlaylistId(playlist.id);
                    setPlaylistName(playlist.name);
                    setConfirmDelete(false);
                    setMessage(null);
                  }}
                  style={({ pressed }) => [
                    styles.chip,
                    selectedPlaylistId === playlist.id && styles.selectedChip,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.chipText}>{playlist.name}</Text>
                </Pressable>
              ))}
              {selectedPlaylistId ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setSelectedPlaylistId(null);
                    setPlaylistName('');
                    setPlaylistTracks([]);
                    setConfirmDelete(false);
                  }}
                  style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
                  <Text style={styles.chipText}>New playlist</Text>
                </Pressable>
              ) : null}
            </View>
          </ScrollView>

          {selectedPlaylist ? (
            <View style={styles.subsection}>
              <View style={styles.rowBetween}>
                <Text style={styles.subsectionTitle}>{selectedPlaylist.name}</Text>
                {!confirmDelete ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={isSaving}
                    onPress={() => setConfirmDelete(true)}
                    style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
                    <Text style={styles.deleteText}>Delete</Text>
                  </Pressable>
                ) : (
                  <View style={styles.row}>
                    <Text style={styles.muted}>Delete this playlist?</Text>
                    <Pressable
                      accessibilityRole="button"
                      disabled={isSaving}
                      onPress={() => void removeSelectedPlaylist()}
                      style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
                      <Text style={styles.deleteText}>Confirm</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setConfirmDelete(false)}
                      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                      <Text style={styles.secondaryText}>Cancel</Text>
                    </Pressable>
                  </View>
                )}
              </View>
              <PrimaryButton
                title={currentTrack ? `Add “${currentTrack.title}”` : 'Play a song to add it'}
                onPress={() => void addCurrentTrack()}
                loading={isSaving}
              />
              {playlistTracks.length === 0 ? (
                <Text style={styles.muted}>No tracks in this playlist yet.</Text>
              ) : (
                playlistTracks.map((item) => (
                  <View key={item.id} style={styles.trackRow}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Play ${item.tracks?.title ?? 'track'} if available on this device`}
                      onPress={() => item.tracks && playLocalTrack(item.tracks.track_key)}
                      style={({ pressed }) => [styles.trackDetails, pressed && styles.pressed]}>
                      <Text numberOfLines={1} style={styles.trackTitle}>
                        {item.tracks?.title ?? 'Unavailable track'}
                      </Text>
                      <Text style={styles.muted}>
                        {item.tracks ? formatDuration(item.tracks.duration_ms) : 'Track metadata missing'}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.tracks?.title ?? 'track'} from playlist`}
                      onPress={() => void removeTrack(item.id)}
                      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                      <Text style={styles.secondaryText}>Remove</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </View>
          ) : playlists.length === 0 ? (
            <Text style={styles.muted}>Create a playlist, then add the song currently playing.</Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Favorites ({favorites.length})</Text>
          {favorites.length === 0 ? (
            <Text style={styles.muted}>Favorite a song from the Songs tab to see it here.</Text>
          ) : (
            favorites.map((track) => (
              <Pressable
                accessibilityRole="button"
                key={track.id}
                onPress={() => playLocalTrack(track.track_key)}
                style={({ pressed }) => [styles.trackRow, pressed && styles.pressed]}>
                <View style={styles.trackDetails}>
                  <Text numberOfLines={1} style={styles.trackTitle}>{track.title}</Text>
                  <Text style={styles.muted}>{formatDuration(track.duration_ms)}</Text>
                </View>
                <Text style={styles.goldText}>Play</Text>
              </Pressable>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Goso playlists</Text>
          {curatedPlaylists.length === 0 ? (
            <Text style={styles.muted}>No curated playlists have been published yet.</Text>
          ) : (
            curatedPlaylists.map((playlist) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: selectedCuratedId === playlist.id }}
                key={playlist.id}
                onPress={() => setSelectedCuratedId(
                  selectedCuratedId === playlist.id ? null : playlist.id,
                )}
                style={({ pressed }) => [
                  styles.curatedCard,
                  selectedCuratedId === playlist.id && styles.selectedCard,
                  pressed && styles.pressed,
                ]}>
                <CoverArt
                  uri={playlist.cover_url}
                  style={coverStyle}
                  accessibilityLabel={`${playlist.title} cover`}
                />
                <View style={styles.trackDetails}>
                  <Text style={styles.trackTitle}>{playlist.title}</Text>
                  {playlist.description ? (
                    <Text numberOfLines={2} style={styles.muted}>{playlist.description}</Text>
                  ) : null}
                  {playlist.is_featured ? <Text style={styles.goldText}>FEATURED</Text> : null}
                </View>
              </Pressable>
            ))
          )}
          {selectedCuratedId && curatedItems.map((item) => (
            <Pressable
              accessibilityRole="button"
              key={item.id}
              onPress={() => playLocalTrack(item.track_key)}
              style={({ pressed }) => [styles.trackRow, pressed && styles.pressed]}>
              <View style={styles.trackDetails}>
                <Text numberOfLines={1} style={styles.trackTitle}>{item.title}</Text>
                <Text style={styles.muted}>
                  {localTracks.some((track) => track.track_key === item.track_key)
                    ? formatDuration(item.duration_ms)
                    : 'Not on this device'}
                </Text>
              </View>
              <Text style={styles.goldText}>Play</Text>
            </Pressable>
          ))}
          {hasMoreLocalTracks && (
            <Pressable
              accessibilityRole="button"
              disabled={isLoadingMoreTracks}
              onPress={() => void loadMoreLocalTracks()}
              style={({ pressed }) => [styles.loadMore, pressed && styles.pressed]}>
              {isLoadingMoreTracks ? (
                <ActivityIndicator color={Brand.gold} />
              ) : (
                <Text style={styles.goldText}>Load more device songs</Text>
              )}
            </Pressable>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    gap: 20,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 36,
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
    gap: 5,
  },
  eyebrow: {
    color: Brand.gold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  title: {
    color: Brand.text,
    fontSize: 26,
    fontWeight: '800',
  },
  description: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  loading: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  section: {
    gap: 12,
    padding: 15,
    borderRadius: 18,
    backgroundColor: Brand.surface,
  },
  sectionTitle: {
    color: Brand.text,
    fontSize: 18,
    fontWeight: '800',
  },
  subsection: {
    gap: 11,
    padding: 12,
    borderRadius: 14,
    backgroundColor: Brand.surfaceRaised,
  },
  subsectionTitle: {
    flex: 1,
    color: Brand.text,
    fontSize: 15,
    fontWeight: '700',
  },
  inputRow: {
    gap: 8,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    backgroundColor: Brand.surfaceRaised,
    color: Brand.text,
    paddingHorizontal: 13,
    fontSize: 14,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: Brand.surfaceRaised,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  selectedChip: {
    borderColor: Brand.gold,
  },
  chipText: {
    color: Brand.text,
    fontSize: 12,
    fontWeight: '600',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  trackRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.09)',
  },
  trackDetails: {
    flex: 1,
    gap: 4,
  },
  trackTitle: {
    color: Brand.text,
    fontSize: 14,
    fontWeight: '600',
  },
  muted: {
    color: Brand.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  goldText: {
    color: Brand.gold,
    fontSize: 12,
    fontWeight: '700',
  },
  curatedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 14,
    backgroundColor: Brand.surfaceRaised,
  },
  selectedCard: {
    borderWidth: 1,
    borderColor: Brand.violet,
  },
  deleteButton: {
    padding: 8,
  },
  deleteText: {
    color: Brand.danger,
    fontWeight: '700',
  },
  secondaryButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Brand.surface,
  },
  secondaryText: {
    color: Brand.text,
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
  notice: {
    gap: 8,
  },
  loadMore: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  error: {
    color: Brand.danger,
    fontSize: 13,
    lineHeight: 18,
  },
  success: {
    color: Brand.success,
    fontSize: 13,
  },
});
