import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useVideoPlayer, type VideoThumbnail } from 'expo-video';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand } from '@/constants/theme';
import { getVideoPage, type LocalVideo } from '@/lib/library';
import { usePublicSettings } from '@/hooks/usePublicSettings';
import { useLibraryPermission } from '@/providers/LibraryPermissionProvider';
import { usePagedMedia } from '@/hooks/usePagedMedia';

const getVideoKey = (video: LocalVideo) => video.video_key;

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
    : `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function VideoCard({
  video,
  onPress,
}: {
  video: LocalVideo;
  onPress: () => void;
}) {
  const player = useVideoPlayer(video.uri);
  const [thumbnail, setThumbnail] = useState<VideoThumbnail | null>(null);
  const [thumbnailError, setThumbnailError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void player
      .generateThumbnailsAsync([0])
      .then(([generated]) => {
        if (active && generated) setThumbnail(generated);
      })
      .catch((error: unknown) => {
        if (active) {
          setThumbnailError(
            error instanceof Error ? error.message : 'Unable to create video thumbnail.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [player]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Play video ${video.title}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.thumbnailFrame}>
        {thumbnail ? (
          <Image source={thumbnail} contentFit="cover" style={styles.thumbnail} />
        ) : (
          <View style={styles.thumbnailPlaceholder}>
            {thumbnailError ? (
              <Text numberOfLines={2} style={styles.thumbnailError}>Thumbnail unavailable</Text>
            ) : (
              <ActivityIndicator color={Brand.gold} />
            )}
          </View>
        )}
        <View style={styles.playBadge}>
          <SymbolView
            name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
            size={18}
            tintColor={Brand.text}
          />
        </View>
        <Text style={styles.duration}>{formatDuration(video.durationMs)}</Text>
      </View>
      <Text numberOfLines={1} style={styles.videoTitle}>{video.title}</Text>
    </Pressable>
  );
}

export default function VideosScreen() {
  const router = useRouter();
  const { hasAccess } = useLibraryPermission();
  const { settings, error: settingsError } = usePublicSettings();
  const [query, setQuery] = useState('');
  const { items, isLoading, isLoadingMore, hasNextPage, error, refresh, loadMore } =
    usePagedMedia(getVideoPage, getVideoKey);
  const filteredVideos = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return search ? items.filter((video) => video.title.toLocaleLowerCase().includes(search)) : items;
  }, [items, query]);

  if (!hasAccess) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.heading}>Video access needed</Text>
        <Text style={styles.body}>Allow access to your device videos to browse them.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/permissions')}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
          <Text style={styles.retryText}>Review permissions</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (isLoading && items.length === 0) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={Brand.gold} size="large" />
        <Text style={styles.body}>Loading videos…</Text>
      </SafeAreaView>
    );
  }

  if (error && items.length === 0) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.heading}>Could not load videos</Text>
        <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void refresh()}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>YOUR DEVICE</Text>
          <Text style={styles.heading}>Videos</Text>
        </View>
        <Text style={styles.count}>{items.length.toLocaleString()}</Text>
      </View>

      {settings.home_announcement ? (
        <Text style={styles.announcement}>{settings.home_announcement}</Text>
      ) : null}
      {(error || settingsError) && (
        <Text accessibilityRole="alert" style={styles.inlineError}>
          {error ?? `Public settings: ${settingsError}`}
        </Text>
      )}

      <FlatList
        contentContainerStyle={filteredVideos.length ? styles.grid : styles.emptyGrid}
        data={filteredVideos}
        keyExtractor={getVideoKey}
        numColumns={2}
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
            <Text style={styles.emptyTitle}>{query ? 'No matching videos' : 'No videos found'}</Text>
            <Text style={styles.body}>
              {query ? 'Try another title or filename.' : 'Videos on this device will appear here.'}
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
              <Text style={styles.retryText}>Load more videos</Text>
            </Pressable>
          ) : undefined
        }
        renderItem={({ item }) => (
          <VideoCard
            video={item}
            onPress={() =>
              router.push({
                pathname: '/video',
                params: { uri: item.uri, assetId: item.asset_id, title: item.title },
              })
            }
          />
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 28,
    backgroundColor: Brand.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 18,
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
  grid: {
    paddingHorizontal: 12,
    paddingBottom: 16,
  },
  emptyGrid: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    flex: 1,
    maxWidth: '50%',
    padding: 8,
  },
  pressed: {
    opacity: 0.75,
  },
  thumbnailFrame: {
    width: '100%',
    aspectRatio: 1.18,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: Brand.surface,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  thumbnailError: {
    color: Brand.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
  playBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: 'rgba(20,8,46,0.72)',
  },
  duration: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 7,
    backgroundColor: 'rgba(20,8,46,0.8)',
    color: Brand.text,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  videoTitle: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
    paddingHorizontal: 2,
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
  retryButton: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: Brand.surfaceRaised,
  },
  retryText: {
    color: '#D8B4FE',
    fontWeight: '700',
    textAlign: 'center',
  },
  footer: {
    paddingVertical: 20,
  },
  loadMore: {
    alignItems: 'center',
    paddingVertical: 20,
  },
});
