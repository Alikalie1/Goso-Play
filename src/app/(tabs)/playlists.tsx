import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoverArt } from '@/components/CoverArt';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import {
  createPlaylist,
  getFavorites,
  getFeatured,
  getPlaylistTracks,
  getPlaylists,
  type CloudPlaylist,
} from '@/lib/cloud';
import { requireAccount } from '@/lib/requireAccount';
import { useAuth } from '@/providers/AuthProvider';

type CuratedPlaylist = {
  id: string;
  title: string;
  description: string;
  cover_url: string | null;
  is_featured: boolean;
};

type PlaylistCardProps = {
  title: string;
  subtitle: string;
  onPress: () => void;
  coverUri?: string | null;
  favorite?: boolean;
  dashed?: boolean;
};

function PlaylistCard({
  title,
  subtitle,
  onPress,
  coverUri,
  favorite = false,
  dashed = false,
}: PlaylistCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.cardCover, dashed && styles.dashedCover]}>
        {favorite ? (
          <Text style={styles.favoriteHeart}>♥</Text>
        ) : dashed ? (
          <Text style={styles.newPlaylistPlus}>+</Text>
        ) : (
          <CoverArt
            uri={coverUri}
            style={styles.cardArtwork}
            accessibilityLabel={`${title} cover`}
          />
        )}
      </View>
      <Text numberOfLines={1} style={[styles.cardTitle, dashed && styles.muted]}>
        {title}
      </Text>
      <Text style={styles.cardSubtitle}>{subtitle}</Text>
    </Pressable>
  );
}

function formatSongCount(count: number): string {
  return `${count} ${count === 1 ? 'song' : 'songs'}`;
}

export default function PlaylistsScreen() {
  const router = useRouter();
  const { isGuest, session } = useAuth();
  const userId = session?.user.id;
  const [playlists, setPlaylists] = useState<CloudPlaylist[]>([]);
  const [playlistCounts, setPlaylistCounts] = useState<Record<string, number>>({});
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [featured, setFeatured] = useState<CuratedPlaylist[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const curated = await getFeatured();
      setFeatured(curated as CuratedPlaylist[]);
      if (!userId || isGuest) {
        setPlaylists([]);
        setPlaylistCounts({});
        setFavoriteCount(0);
        return;
      }

      const [nextPlaylists, favorites] = await Promise.all([getPlaylists(), getFavorites()]);
      const counts = await Promise.all(
        nextPlaylists.map(async (playlist) => [
          playlist.id,
          (await getPlaylistTracks(playlist.id)).length,
        ] as const),
      );
      setPlaylists(nextPlaylists);
      setPlaylistCounts(Object.fromEntries(counts));
      setFavoriteCount(favorites.length);
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error ? loadError.message : 'Unable to load playlists.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [isGuest, userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openNewPlaylist = () => {
    if (!userId || isGuest) {
      if (isGuest) requireAccount(true, 'playlists');
      else router.push('/(auth)/signup');
      return;
    }
    setPlaylistName('');
    setError(null);
    setModalVisible(true);
  };

  const saveNewPlaylist = async () => {
    const normalizedName = playlistName.trim();
    if (!normalizedName) {
      setError('Enter a playlist name.');
      return;
    }
    setIsCreating(true);
    setError(null);
    try {
      const playlist = await createPlaylist(normalizedName);
      setModalVisible(false);
      setPlaylistName('');
      router.push({
        pathname: '/playlist/[id]',
        params: { id: playlist.id, type: 'user', name: playlist.name },
      });
    } catch (createError: unknown) {
      setError(createError instanceof Error ? createError.message : 'Unable to create playlist.');
    } finally {
      setIsCreating(false);
    }
  };

  const openFavorites = () => {
    if (!userId || isGuest) {
      if (isGuest) requireAccount(true, 'favorites');
      else router.push('/(auth)/signup');
      return;
    }
    router.push({
      pathname: '/playlist/[id]',
      params: { id: 'favorites', type: 'fav', name: 'Favorites' },
    });
  };

  const openPlaylist = (playlist: CloudPlaylist) => {
    router.push({
      pathname: '/playlist/[id]',
      params: { id: playlist.id, type: 'user', name: playlist.name },
    });
  };

  const openCurated = (playlist: CuratedPlaylist) => {
    router.push({
      pathname: '/playlist/[id]',
      params: {
        id: playlist.id,
        type: 'curated',
        name: playlist.title,
        cover: playlist.cover_url ?? '',
      },
    });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => void load()}
            tintColor="#FBBF24"
          />
        }
        contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>GOSO PLAY</Text>
            <Text style={styles.heading}>Playlists</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create playlist"
            onPress={openNewPlaylist}
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
            <Text style={styles.addButtonText}>+</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <ActivityIndicator color={Brand.gold} style={styles.loading} />
        ) : null}
        {error && (
          <View style={styles.errorBox}>
            <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
            <PrimaryButton title="Try again" onPress={() => void load()} />
          </View>
        )}

        <Text style={styles.sectionTitle}>Your playlists</Text>
        {isGuest ? (
          <View style={styles.grid}>
            <PlaylistCard
              title="Favorites"
              subtitle="Sign up to save songs"
              favorite
              onPress={openFavorites}
            />
            <PlaylistCard
              title="New playlist"
              subtitle="Create a collection"
              dashed
              onPress={openNewPlaylist}
            />
          </View>
        ) : (
          <View style={styles.grid}>
            <PlaylistCard
              title="Favorites"
              subtitle={formatSongCount(favoriteCount)}
              favorite
              onPress={openFavorites}
            />
            {playlists.map((playlist) => (
              <PlaylistCard
                key={playlist.id}
                title={playlist.name}
                subtitle={formatSongCount(playlistCounts[playlist.id] ?? 0)}
                onPress={() => openPlaylist(playlist)}
              />
            ))}
            <PlaylistCard
              title="New playlist"
              subtitle="Create a collection"
              dashed
              onPress={openNewPlaylist}
            />
          </View>
        )}

        <View style={styles.curatedSection}>
          <Text style={styles.sectionTitle}>From Goso Play</Text>
          {!isLoading && featured.length === 0 ? (
            <Text style={styles.emptyText}>No curated playlists have been published yet.</Text>
          ) : null}
          {featured.map((playlist) => (
            <Pressable
              accessibilityRole="button"
              key={playlist.id}
              onPress={() => openCurated(playlist)}
              style={({ pressed }) => [styles.curatedRow, pressed && styles.pressed]}>
              <CoverArt
                uri={playlist.cover_url}
                style={styles.curatedCover}
                accessibilityLabel={`${playlist.title} cover`}
              />
              <View style={styles.curatedCopy}>
                <Text numberOfLines={1} style={styles.cardTitle}>{playlist.title}</Text>
                <Text numberOfLines={2} style={styles.cardSubtitle}>
                  {playlist.description || 'Curated by Goso Play'}
                </Text>
              </View>
              {playlist.is_featured ? (
                <Text style={styles.featuredBadge}>FEATURED</Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <Modal
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
        transparent
        visible={modalVisible}>
        <Pressable style={styles.modalScrim} onPress={() => setModalVisible(false)} />
        <View style={styles.modalSheet}>
          <Text style={styles.modalTitle}>New playlist</Text>
          <TextInput
            accessibilityLabel="Playlist name"
            autoFocus
            onChangeText={(value) => {
              setPlaylistName(value);
              setError(null);
            }}
            onSubmitEditing={() => void saveNewPlaylist()}
            placeholder="Playlist name"
            placeholderTextColor={Brand.textMuted}
            returnKeyType="done"
            style={styles.input}
            value={playlistName}
          />
          {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
          <View style={styles.modalActions}>
            <Pressable
              accessibilityRole="button"
              disabled={isCreating}
              onPress={() => setModalVisible(false)}
              style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <PrimaryButton
              title="Create"
              disabled={isCreating}
              loading={isCreating}
              onPress={() => void saveNewPlaylist()}
            />
          </View>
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
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  eyebrow: {
    color: Brand.gold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  heading: {
    color: Brand.text,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  addButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    borderWidth: 1,
    borderColor: Brand.gold,
    backgroundColor: 'transparent',
  },
  addButtonText: {
    color: Brand.gold,
    fontSize: 27,
    fontWeight: '500',
    marginTop: -2,
  },
  loading: {
    marginVertical: 18,
  },
  errorBox: {
    gap: 10,
    marginBottom: 16,
  },
  errorText: {
    color: Brand.danger,
    fontSize: 13,
  },
  sectionTitle: {
    color: Brand.textMuted,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
  },
  card: {
    width: '48%',
  },
  cardCover: {
    width: '100%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 17,
    backgroundColor: Brand.surfaceRaised,
  },
  cardArtwork: {
    width: '100%',
    height: '100%',
  },
  favoriteHeart: {
    color: Brand.gold,
    fontSize: 48,
  },
  newPlaylistPlus: {
    color: Brand.textMuted,
    fontSize: 38,
  },
  dashedCover: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'transparent',
  },
  cardTitle: {
    color: Brand.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 7,
  },
  cardSubtitle: {
    color: Brand.textMuted,
    fontSize: 12,
    marginTop: 3,
  },
  muted: {
    color: Brand.textMuted,
  },
  curatedSection: {
    marginTop: 26,
  },
  curatedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 9,
    marginBottom: 8,
    borderRadius: 15,
    backgroundColor: Brand.surface,
  },
  curatedCover: {
    width: 56,
    height: 56,
    borderRadius: 12,
  },
  curatedCopy: {
    flex: 1,
  },
  featuredBadge: {
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: Brand.gold,
    color: Brand.background,
    fontSize: 9,
    fontWeight: '800',
  },
  emptyText: {
    color: Brand.textMuted,
    fontSize: 13,
    marginBottom: 12,
  },
  pressed: {
    opacity: 0.72,
  },
  modalScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.56)',
  },
  modalSheet: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 34,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: Brand.surface,
  },
  modalTitle: {
    color: Brand.text,
    fontSize: 19,
    fontWeight: '800',
  },
  input: {
    height: 46,
    paddingHorizontal: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    backgroundColor: Brand.background,
    color: Brand.text,
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
  cancelButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  cancelText: {
    color: Brand.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
});
