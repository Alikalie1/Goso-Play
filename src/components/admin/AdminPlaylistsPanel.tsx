import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

type CuratedPlaylist = {
  id: string;
  title: string;
  description: string;
  cover_url: string | null;
  is_featured: boolean;
  is_published: boolean;
};

type PlaylistItem = {
  id: string;
  track_key: string;
  title: string;
  duration_ms: number;
  position: number;
};

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to save playlist changes.';
}

export function AdminPlaylistsPanel() {
  const [playlists, setPlaylists] = useState<CuratedPlaylist[]>([]);
  const [items, setItems] = useState<PlaylistItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [trackKey, setTrackKey] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [durationMs, setDurationMs] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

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
        .select('id,title,description,cover_url,is_featured,is_published')
        .order('title');
      if (queryError) throw queryError;
      const next = (data ?? []) as CuratedPlaylist[];
      setPlaylists(next);
      if (selectedId && !next.some((playlist) => playlist.id === selectedId)) {
        setSelectedId(null);
      }
      setError(null);
    } catch (loadError: unknown) {
      setError(messageFrom(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [selectedId]);

  const loadItems = useCallback(async (playlistId: string) => {
    if (!supabase) return;
    try {
      const { data, error: queryError } = await supabase
        .from('curated_playlist_items')
        .select('id,track_key,title,duration_ms,position')
        .eq('playlist_id', playlistId)
        .order('position');
      if (queryError) throw queryError;
      setItems((data ?? []) as PlaylistItem[]);
      setError(null);
    } catch (loadError: unknown) {
      setError(messageFrom(loadError));
    }
  }, []);

  useEffect(() => {
    void loadPlaylists();
  }, [loadPlaylists]);

  const selectPlaylist = (playlist: CuratedPlaylist) => {
    setSelectedId(playlist.id);
    setTitle(playlist.title);
    setDescription(playlist.description);
    setCoverUrl(playlist.cover_url ?? '');
    setIsFeatured(playlist.is_featured);
    setIsPublished(playlist.is_published);
    setEditingItemId(null);
    setTrackKey('');
    setTrackTitle('');
    setDurationMs('');
    setError(null);
    setMessage(null);
    void loadItems(playlist.id);
  };

  const startNew = () => {
    setSelectedId(null);
    setItems([]);
    setTitle('');
    setDescription('');
    setCoverUrl('');
    setIsFeatured(false);
    setIsPublished(false);
    setEditingItemId(null);
    setTrackKey('');
    setTrackTitle('');
    setDurationMs('');
    setError(null);
    setMessage(null);
  };

  const savePlaylist = async () => {
    if (!supabase || !title.trim()) {
      setError('Enter a playlist title.');
      return;
    }
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const values = {
        title: title.trim(),
        description: description.trim(),
        cover_url: coverUrl.trim() || null,
        is_featured: isFeatured,
        is_published: isPublished,
      };
      if (selectedId) {
        const { error: saveError } = await supabase
          .from('curated_playlists')
          .update(values)
          .eq('id', selectedId);
        if (saveError) throw saveError;
      } else {
        const { data, error: saveError } = await supabase
          .from('curated_playlists')
          .insert(values)
          .select('id')
          .single();
        if (saveError) throw saveError;
        setSelectedId(data.id);
      }
      setMessage('Playlist saved.');
      await loadPlaylists();
    } catch (saveError: unknown) {
      setError(messageFrom(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const deletePlaylist = async () => {
    if (!supabase || !selectedId) return;
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const { error: deleteError } = await supabase
        .from('curated_playlists')
        .delete()
        .eq('id', selectedId);
      if (deleteError) throw deleteError;
      startNew();
      setMessage('Playlist deleted.');
      await loadPlaylists();
    } catch (deleteError: unknown) {
      setError(messageFrom(deleteError));
    } finally {
      setIsSaving(false);
    }
  };

  const selectItem = (item: PlaylistItem) => {
    setEditingItemId(item.id);
    setTrackKey(item.track_key);
    setTrackTitle(item.title);
    setDurationMs(String(item.duration_ms));
  };

  const saveItem = async () => {
    if (!supabase || !selectedId) {
      setError('Save the playlist before adding its tracks.');
      return;
    }
    if (!trackKey.trim() || !trackTitle.trim()) {
      setError('Enter a track key and title.');
      return;
    }
    const parsedDuration = durationMs.trim() ? Number(durationMs) : 0;
    if (!Number.isInteger(parsedDuration) || parsedDuration < 0) {
      setError('Duration must be a non-negative whole number of milliseconds.');
      return;
    }

    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const existing = items.find((item) => item.id === editingItemId);
      const values = {
        playlist_id: selectedId,
        track_key: trackKey.trim().toLowerCase(),
        title: trackTitle.trim(),
        duration_ms: parsedDuration,
        position: existing?.position ?? items.length,
      };
      const query = existing
        ? supabase.from('curated_playlist_items').update(values).eq('id', existing.id)
        : supabase.from('curated_playlist_items').insert(values);
      const { error: saveError } = await query;
      if (saveError) throw saveError;
      setEditingItemId(null);
      setTrackKey('');
      setTrackTitle('');
      setDurationMs('');
      setMessage('Track saved.');
      await loadItems(selectedId);
    } catch (saveError: unknown) {
      setError(messageFrom(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const deleteItem = async (itemId: string) => {
    if (!supabase || !selectedId) return;
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const { error: deleteError } = await supabase
        .from('curated_playlist_items')
        .delete()
        .eq('id', itemId);
      if (deleteError) throw deleteError;
      setMessage('Track removed.');
      await loadItems(selectedId);
    } catch (deleteError: unknown) {
      setError(messageFrom(deleteError));
    } finally {
      setIsSaving(false);
    }
  };

  const reloadData = async () => {
    await loadPlaylists();
    if (selectedId) await loadItems(selectedId);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Curated playlists</Text>
      <Text style={styles.helper}>
        Playlist tracks use the stable device track key, not a local URI or asset ID.
      </Text>

      <View style={styles.playlistList}>
        {isLoading ? (
          <Text style={styles.muted}>Loading playlists…</Text>
        ) : playlists.length === 0 ? (
          <Text style={styles.muted}>No curated playlists yet.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.playlistRows}>
              {playlists.map((playlist) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedId === playlist.id }}
                  key={playlist.id}
                  onPress={() => selectPlaylist(playlist)}
                  style={({ pressed }) => [
                    styles.playlistChip,
                    selectedId === playlist.id && styles.selectedChip,
                    pressed && styles.pressed,
                  ]}>
                  <Text numberOfLines={1} style={styles.playlistChipText}>{playlist.title}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        )}
      </View>

      <TextInput
        onChangeText={setTitle}
        placeholder="Playlist title"
        placeholderTextColor={Brand.textMuted}
        style={styles.input}
        value={title}
      />
      <TextInput
        multiline
        onChangeText={setDescription}
        placeholder="Description"
        placeholderTextColor={Brand.textMuted}
        style={[styles.input, styles.multiline]}
        value={description}
      />
      <TextInput
        autoCapitalize="none"
        keyboardType="url"
        onChangeText={setCoverUrl}
        placeholder="Cover image URL (optional)"
        placeholderTextColor={Brand.textMuted}
        style={styles.input}
        value={coverUrl}
      />

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Featured</Text>
        <Switch
          accessibilityLabel="Featured playlist"
          disabled={isSaving}
          value={isFeatured}
          onValueChange={setIsFeatured}
          trackColor={{ true: Brand.violet }}
        />
        <Text style={styles.switchLabel}>Published</Text>
        <Switch
          accessibilityLabel="Published playlist"
          disabled={isSaving}
          value={isPublished}
          onValueChange={setIsPublished}
          trackColor={{ true: Brand.violet }}
        />
      </View>

      <View style={styles.actions}>
        <View style={styles.action}>
          <PrimaryButton title="Save playlist" onPress={() => void savePlaylist()} loading={isSaving} />
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={isSaving}
          onPress={startNew}
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
          <Text style={styles.secondaryText}>New</Text>
        </Pressable>
        {selectedId && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete selected playlist"
            disabled={isSaving}
            onPress={() => void deletePlaylist()}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        )}
      </View>

      {selectedId && (
        <View style={styles.itemsSection}>
          <Text style={styles.subheading}>Tracks ({items.length})</Text>
          {items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Edit ${item.title}`}
                disabled={isSaving}
                onPress={() => selectItem(item)}
                style={({ pressed }) => [styles.itemDetails, pressed && styles.pressed]}>
                <Text numberOfLines={1} style={styles.itemTitle}>{item.title}</Text>
                <Text numberOfLines={1} style={styles.muted}>{item.track_key}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${item.title}`}
                disabled={isSaving}
                onPress={() => void deleteItem(item.id)}
                style={styles.removeButton}>
                <Text style={styles.deleteText}>Remove</Text>
              </Pressable>
            </View>
          ))}
          <TextInput
            autoCapitalize="none"
            onChangeText={setTrackKey}
            placeholder="track_key (filename|duration_ms)"
            placeholderTextColor={Brand.textMuted}
            style={styles.input}
            value={trackKey}
          />
          <TextInput
            onChangeText={setTrackTitle}
            placeholder="Track title"
            placeholderTextColor={Brand.textMuted}
            style={styles.input}
            value={trackTitle}
          />
          <TextInput
            keyboardType="number-pad"
            onChangeText={setDurationMs}
            placeholder="Duration in milliseconds (optional)"
            placeholderTextColor={Brand.textMuted}
            style={styles.input}
            value={durationMs}
          />
          <PrimaryButton
            title={editingItemId ? 'Update track' : 'Add track'}
            onPress={() => void saveItem()}
            loading={isSaving}
          />
        </View>
      )}

      {error && (
        <>
          <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
          <PrimaryButton title="Reload playlist data" onPress={() => void reloadData()} loading={isLoading} />
        </>
      )}
      {message && <Text accessibilityRole="status" style={styles.success}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    paddingBottom: 24,
  },
  heading: {
    color: Brand.text,
    fontSize: 20,
    fontWeight: '800',
  },
  subheading: {
    color: Brand.text,
    fontSize: 16,
    fontWeight: '700',
  },
  helper: {
    color: Brand.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  playlistList: {
    minHeight: 38,
    justifyContent: 'center',
  },
  playlistRows: {
    flexDirection: 'row',
    gap: 8,
  },
  playlistChip: {
    maxWidth: 190,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: Brand.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectedChip: {
    borderColor: Brand.gold,
  },
  playlistChipText: {
    color: Brand.text,
    fontSize: 12,
  },
  muted: {
    color: Brand.textMuted,
    fontSize: 12,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    backgroundColor: Brand.surface,
    color: Brand.text,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
  },
  multiline: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  switchLabel: {
    color: Brand.textMuted,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  action: {
    flexGrow: 1,
    minWidth: 150,
  },
  secondaryButton: {
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Brand.surfaceRaised,
  },
  pressed: {
    opacity: 0.72,
  },
  secondaryText: {
    color: Brand.text,
    fontWeight: '700',
  },
  deleteText: {
    color: Brand.danger,
    fontWeight: '700',
  },
  itemsSection: {
    gap: 10,
    marginTop: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: Brand.surfaceRaised,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemDetails: {
    flex: 1,
    gap: 3,
  },
  itemTitle: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '600',
  },
  removeButton: {
    padding: 8,
  },
  error: {
    color: Brand.danger,
    fontSize: 13,
  },
  success: {
    color: Brand.success,
    fontSize: 13,
  },
});
