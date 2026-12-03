import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CoverArt } from '@/components/CoverArt';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import { requireAccount } from '@/lib/requireAccount';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

type CuratedPlaylist = {
  id: string;
  title: string;
  description: string;
  cover_url: string | null;
  is_featured: boolean;
};

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to load curated playlists.';
}

export default function PlaylistsScreen() {
  const { isGuest, session } = useAuth();
  const router = useRouter();
  const [playlists, setPlaylists] = useState<CuratedPlaylist[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      requireAccount(isGuest, 'playlists');
    }, [isGuest]),
  );

  const loadPlaylists = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const { data, error: queryError } = await supabase
        .from('curated_playlists')
        .select('id,title,description,cover_url,is_featured')
        .eq('is_published', true)
        .order('is_featured', { ascending: false })
        .order('title');
      if (queryError) throw queryError;
      setPlaylists((data ?? []) as CuratedPlaylist[]);
      setError(null);
    } catch (loadError: unknown) {
      setError(messageFrom(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isGuest && session) void loadPlaylists();
  }, [isGuest, loadPlaylists, session]);

  if (isGuest || !session) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.title}>Curated playlists</Text>
        <Text style={styles.description}>Sign in to browse playlists curated by Goso Play.</Text>
        <PrimaryButton title="Sign up" onPress={() => router.push('/(auth)/signup')} />
      </SafeAreaView>
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={Brand.gold} size="large" />
        <Text style={styles.description}>Loading playlists…</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.title}>Could not load playlists</Text>
        <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
        <PrimaryButton title="Retry" onPress={() => void loadPlaylists()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>GOSO PLAY</Text>
        <Text style={styles.title}>Playlists</Text>
      </View>
      {playlists.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.description}>No curated playlists have been published yet.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {playlists.map((playlist) => (
            <View key={playlist.id} style={styles.card}>
              <CoverArt
                uri={playlist.cover_url}
                style={styles.cover}
                accessibilityLabel={`${playlist.title} cover`}
              />
              <View style={styles.details}>
                <View style={styles.titleRow}>
                  <Text style={styles.playlistTitle}>{playlist.title}</Text>
                  {playlist.is_featured && <Text style={styles.featured}>FEATURED</Text>}
                </View>
                {!!playlist.description && (
                  <Text style={styles.description}>{playlist.description}</Text>
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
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
    padding: 28,
    backgroundColor: Brand.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 18,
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
    marginTop: 4,
  },
  list: {
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: 18,
    backgroundColor: Brand.surface,
  },
  cover: {
    width: 68,
    height: 68,
    borderRadius: 13,
  },
  details: {
    flex: 1,
    gap: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  playlistTitle: {
    color: Brand.text,
    fontSize: 16,
    fontWeight: '700',
  },
  featured: {
    color: Brand.gold,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  description: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  error: {
    color: Brand.danger,
    fontSize: 14,
    textAlign: 'center',
  },
});
