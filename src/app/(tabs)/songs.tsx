import { SymbolView } from 'expo-symbols';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoverArt } from '@/components/CoverArt';
import { PlayingBars } from '@/components/PlayingBars';
import { PrimaryButton } from '@/components/PrimaryButton';
import { usePlayer } from '@/components/PlayerProvider';
import { Brand, Colors } from '@/constants/theme';
import { ensureTrack, getFavorites, toggleFavorite } from '@/lib/cloud';
import { getAudioPage, type LocalTrack } from '@/lib/library';
import { setLocalTracks } from '@/lib/libraryStore';
import { requireAccount } from '@/lib/requireAccount';
import { usePublicSettings } from '@/hooks/usePublicSettings';
import { useLibraryPermission } from '@/providers/LibraryPermissionProvider';
import { usePagedMedia } from '@/hooks/usePagedMedia';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';

const getTrackKey = (track: LocalTrack) => track.track_key;

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export default function SongsScreen() {
  const router = useRouter();
  const { hasAccess } = useLibraryPermission();
  const { isGuest, session } = useAuth();
  const sessionUserId = session?.user.id;
  const { colorScheme } = useAppTheme();
  const searchIconTint =
    colorScheme === 'light' ? Colors.light.textSecondary : Colors.dark.textSecondary;
  const { settings, error: settingsError } = usePublicSettings();
  const { currentTrack, isPlaying, playFrom } = usePlayer();
  const [query, setQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteKeys, setFavoriteKeys] = useState<Set<string>>(new Set());
  const [favoriteLoadingKey, setFavoriteLoadingKey] = useState<string | null>(null);
  const [isLoadingFavorites, setIsLoadingFavorites] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const { items, isLoading, isLoadingMore, hasNextPage, error, refresh, loadMore } =
    usePagedMedia(getAudioPage, getTrackKey);

  useEffect(() => {
    setLocalTracks(items);
  }, [items]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!sessionUserId || isGuest) {
        setFavoriteKeys(new Set());
        setCloudError(null);
        setIsLoadingFavorites(false);
        return () => {
          active = false;
        };
      }

      setIsLoadingFavorites(true);
      void getFavorites()
        .then((favorites) => {
          if (active) setFavoriteKeys(new Set(favorites.map((track) => track.track_key)));
        })
        .catch((favoriteError: unknown) => {
          if (active) {
            setCloudError(
              favoriteError instanceof Error ? favoriteError.message : 'Unable to load favorites.',
            );
          }
        })
        .finally(() => {
          if (active) setIsLoadingFavorites(false);
        });

      return () => {
        active = false;
      };
    }, [isGuest, sessionUserId]),
  );

  const handleFavorite = async (track: LocalTrack) => {
    if (!session || isGuest) {
      requireAccount(isGuest, 'favorites');
      return;
    }
    if (favoriteLoadingKey || isLoadingFavorites) return;
    setFavoriteLoadingKey(track.track_key);
    setCloudError(null);
    const wasFavorite = favoriteKeys.has(track.track_key);
    setFavoriteKeys((current) => {
      const next = new Set(current);
      if (wasFavorite) next.delete(track.track_key);
      else next.add(track.track_key);
      return next;
    });
    try {
      const trackId = await ensureTrack({
        filename: track.filename,
        title: track.title,
        durationMs: track.durationMs,
        mediaType: 'audio',
      });
      await toggleFavorite(trackId, wasFavorite);
    } catch (favoriteError: unknown) {
      setFavoriteKeys((current) => {
        const next = new Set(current);
        if (wasFavorite) next.add(track.track_key);
        else next.delete(track.track_key);
        return next;
      });
      setCloudError(
        favoriteError instanceof Error ? favoriteError.message : 'Unable to update favorite.',
      );
    } finally {
      setFavoriteLoadingKey(null);
    }
  };

  const filteredTracks = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return items.filter((track) => {
      const matchesSearch = !search
        || `${track.title} ${track.filename}`.toLocaleLowerCase().includes(search);
      return matchesSearch && (!favoritesOnly || favoriteKeys.has(track.track_key));
    });
  }, [favoriteKeys, favoritesOnly, items, query]);

  if (!hasAccess) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.heading}>Music access needed</Text>
        <Text style={styles.body}>Allow access to your device library to browse songs.</Text>
        <PrimaryButton title="Review permissions" onPress={() => router.push('/permissions')} />
      </SafeAreaView>
    );
  }

  if (isLoading && items.length === 0) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={Brand.gold} size="large" />
        <Text style={styles.body}>Loading songs…</Text>
      </SafeAreaView>
    );
  }

  if (error && items.length === 0) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.heading}>Could not load songs</Text>
        <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
        <PrimaryButton title="Try again" onPress={() => void refresh()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>YOUR DEVICE</Text>
          <Text style={styles.heading}>Songs</Text>
        </View>
        <Text style={styles.count}>
          {filteredTracks.length.toLocaleString()} {filteredTracks.length === 1 ? 'song' : 'songs'}
        </Text>
      </View>

      {settings.home_announcement ? (
        <Text style={styles.announcement}>{settings.home_announcement}</Text>
      ) : null}
      {settingsError && (
        <Text accessibilityRole="alert" style={styles.inlineError}>
          Public settings: {settingsError}
        </Text>
      )}
      {cloudError && (
        <Text accessibilityRole="alert" style={styles.inlineError}>
          Cloud library: {cloudError}
        </Text>
      )}

      <View style={styles.searchBox}>
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          size={18}
          tintColor={searchIconTint}
        />
        <TextInput
          accessibilityLabel="Search songs"
          onChangeText={setQuery}
          placeholder="Search songs"
          returnKeyType="search"
          style={styles.searchInput}
          value={query}
        />
      </View>

      <View style={styles.filterRow}>
        {(['All', 'Favorites'] as const).map((filter) => {
          const selected = favoritesOnly === (filter === 'Favorites');
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={filter}
              onPress={() => setFavoritesOnly(filter === 'Favorites')}
              style={[styles.filterChip, selected && styles.selectedFilterChip]}>
              <Text style={[styles.filterText, selected && styles.selectedFilterText]}>
                {filter}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error && <Text accessibilityRole="alert" style={styles.inlineError}>{error}</Text>}

      <FlatList
        contentContainerStyle={filteredTracks.length === 0 ? styles.emptyList : styles.list}
        data={filteredTracks}
        keyExtractor={getTrackKey}
        onEndReached={() => void loadMore()}
        onEndReachedThreshold={0.45}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => void refresh()}
            tintColor={Brand.gold}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {query ? 'No matching songs' : 'No songs found'}
            </Text>
            <Text style={styles.body}>
              {query
                ? 'Try another title or filename.'
                : 'Audio files on this device will appear here.'}
            </Text>
          </View>
        }
        ListFooterComponent={
          isLoadingMore ? (
            <ActivityIndicator color={Brand.gold} style={styles.footer} />
          ) : hasNextPage ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => void loadMore()}
              style={({ pressed }) => [styles.loadMore, pressed && styles.pressed]}>
              <Text style={styles.loadMoreText}>Load more songs</Text>
            </Pressable>
          ) : undefined
        }
        renderItem={({ item }) => (
          <View style={styles.trackRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const startIndex = items.findIndex((track) => track.track_key === item.track_key);
                void playFrom(items, startIndex);
              }}
              style={({ pressed }) => [
                styles.trackMain,
                currentTrack?.track_key === item.track_key && styles.playingTrack,
                pressed && styles.pressed,
              ]}>
              <View style={styles.coverWrap}>
                <CoverArt
                  style={styles.cover}
                  accessibilityLabel={`${item.title} cover`}
                />
                {currentTrack?.track_key === item.track_key && isPlaying ? <PlayingBars /> : null}
              </View>
              <View style={styles.trackDetails}>
                <Text numberOfLines={1} style={styles.trackTitle}>{item.title}</Text>
                <Text numberOfLines={1} style={styles.trackFilename}>
                  Unknown artist · {formatDuration(item.durationMs)}
                </Text>
              </View>
            </Pressable>
            <Text style={styles.duration}>{formatDuration(item.durationMs)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={favoriteKeys.has(item.track_key) ? `Remove ${item.title} from favorites` : `Add ${item.title} to favorites`}
              accessibilityState={{ disabled: isLoadingFavorites || favoriteLoadingKey !== null, selected: favoriteKeys.has(item.track_key) }}
              disabled={isLoadingFavorites || favoriteLoadingKey !== null}
              onPress={() => void handleFavorite(item)}
              style={({ pressed }) => [styles.favoriteButton, pressed && styles.pressed]}>
              {favoriteLoadingKey === item.track_key ? (
                <ActivityIndicator color={Brand.pink} size="small" />
              ) : (
                <SymbolView
                  name={{
                    ios: favoriteKeys.has(item.track_key) ? 'heart.fill' : 'heart',
                    android: favoriteKeys.has(item.track_key) ? 'favorite' : 'favorite_border',
                    web: favoriteKeys.has(item.track_key) ? 'favorite' : 'favorite_border',
                  }}
                  size={20}
                  tintColor={favoriteKeys.has(item.track_key) ? Brand.pink : Brand.textMuted}
                />
              )}
            </Pressable>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  filterChip: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: Brand.surface,
  },
  selectedFilterChip: {
    backgroundColor: Brand.violet,
  },
  filterText: {
    color: Brand.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  selectedFilterText: {
    color: '#FFFFFF',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 28,
    backgroundColor: Brand.background,
  },
  playingTrack: {
    backgroundColor: Brand.surfaceRaised,
    borderRadius: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 18,
  },
  coverWrap: {
    position: 'relative',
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
  count: {
    color: Brand.textMuted,
    fontSize: 13,
  },
  searchBox: {
    minHeight: 50,
    marginHorizontal: 20,
    marginBottom: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: Brand.surface,
  },
  searchInput: {
    flex: 1,
    color: Brand.text,
    fontSize: 15,
    paddingVertical: 10,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  trackRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  trackMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  pressed: {
    opacity: 0.72,
  },
  cover: {
    width: 54,
    height: 54,
    borderRadius: 13,
  },
  trackDetails: {
    flex: 1,
    gap: 5,
  },
  trackTitle: {
    color: Brand.text,
    fontSize: 15,
    fontWeight: '600',
  },
  trackFilename: {
    color: Brand.textMuted,
    fontSize: 12,
  },
  duration: {
    color: Brand.textMuted,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  favoriteButton: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    color: Brand.text,
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  error: {
    color: Brand.danger,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  inlineError: {
    marginHorizontal: 20,
    marginBottom: 8,
    color: Brand.danger,
    fontSize: 12,
  },
  announcement: {
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: Brand.surfaceRaised,
    color: Brand.text,
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    paddingVertical: 20,
  },
  loadMore: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadMoreText: {
    color: '#D8B4FE',
    fontSize: 14,
    fontWeight: '700',
  },
});
