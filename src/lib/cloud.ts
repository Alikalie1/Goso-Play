import { supabase, supabaseConfigError } from '@/lib/supabase';

export type CloudProfile = {
  id: string;
  email: string;
  full_name: string;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say' | null;
  role: 'user' | 'admin' | 'super_admin';
};

export type ProfileGender = NonNullable<CloudProfile['gender']>;

export type CloudTrack = {
  id: string;
  track_key: string;
  title: string;
  artist: string | null;
  duration_ms: number;
  media_type: 'audio' | 'video';
};

export type CloudPlaylist = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
};

export type CloudPlaylistTrack = {
  id: string;
  position: number;
  tracks: CloudTrack | null;
};

export type CloudHistoryItem = {
  played_at: string;
  listened_ms: number;
  tracks: CloudTrack | null;
};

export type UserSettings = {
  user_id: string;
  volume: number;
  shuffle: boolean;
  repeat_mode: 'off' | 'all' | 'one';
  active_eq_preset: string | null;
};

export type EqPreset = {
  id: string;
  name: string;
  bands: number[];
  bass_boost: number;
  created_at: string;
};

export type TrackInput = {
  filename: string;
  title: string;
  durationMs: number;
  artist?: string;
  mediaType?: 'audio' | 'video';
};

function client() {
  if (!supabase) throw new Error(supabaseConfigError ?? 'Supabase is not configured.');
  return supabase;
}

function throwOnError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

function firstRelation<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

async function currentUserId(): Promise<string> {
  const { data, error } = await client().auth.getUser();
  throwOnError(error);
  if (!data.user) throw new Error('Sign in to use cloud features.');
  return data.user.id;
}

export async function getMyProfile(): Promise<CloudProfile | null> {
  const userId = await currentUserId();
  const { data, error } = await client()
    .from('profiles')
    .select('id,email,full_name,gender,role')
    .eq('id', userId)
    .maybeSingle();
  throwOnError(error);
  return (data as CloudProfile | null) ?? null;
}

export async function updateMyProfile(
  fullName: string,
  gender: ProfileGender,
): Promise<CloudProfile> {
  const normalizedName = fullName.trim();
  if (normalizedName.length < 2) throw new Error('Enter a name with at least 2 characters.');

  const userId = await currentUserId();
  const { data, error } = await client()
    .from('profiles')
    .update({ full_name: normalizedName, gender })
    .eq('id', userId)
    .select('id,email,full_name,gender,role')
    .maybeSingle();
  throwOnError(error);
  if (!data) throw new Error('Profile was not found or could not be updated.');
  return data as CloudProfile;
}

export const isAdmin = (role?: string): boolean => role === 'admin' || role === 'super_admin';

export async function getAppSettings(): Promise<Record<string, unknown>> {
  const { data, error } = await client().from('app_settings').select('key,value');
  throwOnError(error);
  return Object.fromEntries((data ?? []).map((row) => [row.key, row.value]));
}

export const makeTrackKey = (filename: string, durationMs: number): string =>
  `${filename.toLowerCase()}|${Math.max(0, Math.round(durationMs))}`;

export async function ensureTrack(track: TrackInput): Promise<string> {
  const ownerId = await currentUserId();
  const { data, error } = await client()
    .from('tracks')
    .upsert(
      {
        owner_id: ownerId,
        track_key: makeTrackKey(track.filename, track.durationMs),
        title: track.title,
        artist: track.artist ?? null,
        duration_ms: Math.max(0, Math.round(track.durationMs)),
        media_type: track.mediaType ?? 'audio',
      },
      { onConflict: 'owner_id,track_key' },
    )
    .select('id')
    .single();
  throwOnError(error);
  if (!data?.id) throw new Error('Supabase did not return the saved track.');
  return data.id;
}

export async function getFavoriteIds(): Promise<Set<string>> {
  const { data, error } = await client().from('favorites').select('track_id');
  throwOnError(error);
  return new Set((data ?? []).map((row) => row.track_id));
}

export async function toggleFavorite(trackId: string, isFavorite: boolean): Promise<void> {
  if (isFavorite) {
    const { data, error } = await client()
      .from('favorites')
      .delete()
      .eq('track_id', trackId)
      .select('track_id')
      .maybeSingle();
    throwOnError(error);
    if (!data) throw new Error('Favorite was not found. Refresh your cloud favorites and retry.');
    return;
  }
  const { error } = await client().from('favorites').insert({ track_id: trackId });
  throwOnError(error);
}

export async function getFavorites(): Promise<CloudTrack[]> {
  const { data, error } = await client()
    .from('favorites')
    .select('created_at,tracks(id,track_key,title,artist,duration_ms,media_type)')
    .order('created_at', { ascending: false });
  throwOnError(error);
  return (data ?? []).flatMap((row) => {
    const track = firstRelation(row.tracks);
    return track ? [track] : [];
  });
}

export async function getPlaylists(): Promise<CloudPlaylist[]> {
  const { data, error } = await client()
    .from('playlists')
    .select('id,name,created_at,updated_at')
    .order('updated_at', { ascending: false });
  throwOnError(error);
  return (data ?? []) as CloudPlaylist[];
}

export async function createPlaylist(name: string): Promise<CloudPlaylist> {
  const { data, error } = await client()
    .from('playlists')
    .insert({ name: name.trim() })
    .select('id,name,created_at,updated_at')
    .single();
  throwOnError(error);
  if (!data) throw new Error('Supabase did not return the created playlist.');
  return data as CloudPlaylist;
}

export async function renamePlaylist(id: string, name: string): Promise<void> {
  const { data, error } = await client()
    .from('playlists')
    .update({ name: name.trim() })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  throwOnError(error);
  if (!data) throw new Error('Playlist was not found or you do not have permission to rename it.');
}

export async function deletePlaylist(id: string): Promise<void> {
  const { data, error } = await client()
    .from('playlists')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();
  throwOnError(error);
  if (!data) throw new Error('Playlist was not found or you do not have permission to delete it.');
}

export async function getPlaylistTracks(playlistId: string): Promise<CloudPlaylistTrack[]> {
  const { data, error } = await client()
    .from('playlist_items')
    .select('id,position,tracks(id,track_key,title,artist,duration_ms,media_type)')
    .eq('playlist_id', playlistId)
    .order('position');
  throwOnError(error);
  return (data ?? []).map((row) => ({
    id: row.id,
    position: row.position,
    tracks: firstRelation(row.tracks),
  }));
}

export async function addToPlaylist(playlistId: string, trackId: string): Promise<void> {
  const { data: lastItem, error: positionError } = await client()
    .from('playlist_items')
    .select('position')
    .eq('playlist_id', playlistId)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();
  throwOnError(positionError);
  const position = (lastItem?.position ?? -1) + 1;
  const { error } = await client()
    .from('playlist_items')
    .insert({ playlist_id: playlistId, track_id: trackId, position });
  throwOnError(error);
}

export async function removeFromPlaylist(itemId: string): Promise<void> {
  const { data, error } = await client()
    .from('playlist_items')
    .delete()
    .eq('id', itemId)
    .select('id')
    .maybeSingle();
  throwOnError(error);
  if (!data) throw new Error('Playlist track was not found or you do not have permission to remove it.');
}

export async function updatePlaylistPositions(
  items: { id: string; position: number }[],
): Promise<void> {
  await Promise.all(
    items.map(async ({ id, position }) => {
      const { data, error } = await client()
        .from('playlist_items')
        .update({ position })
        .eq('id', id)
        .select('id')
        .maybeSingle();
      throwOnError(error);
      if (!data) throw new Error('A playlist track could not be reordered.');
    }),
  );
}

export async function logPlay(trackId: string, listenedMs: number): Promise<void> {
  const { error } = await client()
    .from('play_history')
    .insert({ track_id: trackId, listened_ms: Math.max(0, Math.round(listenedMs)) });
  throwOnError(error);
}

export async function getRecentlyPlayed(): Promise<CloudHistoryItem[]> {
  const { data, error } = await client()
    .from('play_history')
    .select('played_at,listened_ms,tracks(id,track_key,title,artist,duration_ms,media_type)')
    .order('played_at', { ascending: false })
    .limit(30);
  throwOnError(error);
  return (data ?? []).map((row) => ({
    played_at: row.played_at,
    listened_ms: row.listened_ms,
    tracks: firstRelation(row.tracks),
  }));
}

export async function getSettings(): Promise<UserSettings | null> {
  const userId = await currentUserId();
  const { data, error } = await client()
    .from('user_settings')
    .select('user_id,volume,shuffle,repeat_mode,active_eq_preset')
    .eq('user_id', userId)
    .maybeSingle();
  throwOnError(error);
  return (data as UserSettings | null) ?? null;
}

export async function saveSettings(patch: Partial<Omit<UserSettings, 'user_id'>>): Promise<void> {
  const userId = await currentUserId();
  const { error } = await client().from('user_settings').upsert(
    { user_id: userId, ...patch },
    { onConflict: 'user_id' },
  );
  throwOnError(error);
}

export async function getEqPresets(): Promise<EqPreset[]> {
  const { data, error } = await client()
    .from('eq_presets')
    .select('id,name,bands,bass_boost,created_at')
    .order('created_at');
  throwOnError(error);
  return (data ?? []) as EqPreset[];
}

export async function saveEqPreset(
  name: string,
  bands: number[],
  bassBoost: number,
): Promise<EqPreset> {
  if (bands.some((band) => !Number.isFinite(band)) || !Number.isFinite(bassBoost)) {
    throw new Error('Equalizer preset values must be finite numbers.');
  }
  const { data, error } = await client()
    .from('eq_presets')
    .insert({ name: name.trim(), bands, bass_boost: bassBoost })
    .select('id,name,bands,bass_boost,created_at')
    .single();
  throwOnError(error);
  if (!data) throw new Error('Supabase did not return the saved equalizer preset.');
  return data as EqPreset;
}

export async function deleteEqPreset(id: string): Promise<void> {
  const { data, error } = await client()
    .from('eq_presets')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();
  throwOnError(error);
  if (!data) throw new Error('Preset was not found or you do not have permission to delete it.');
}

export async function getFeatured() {
  const { data, error } = await client()
    .from('curated_playlists')
    .select('id,title,description,cover_url,is_featured,is_published,created_at')
    .eq('is_published', true)
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false });
  throwOnError(error);
  return data ?? [];
}

export async function getCuratedItems(playlistId: string) {
  const { data, error } = await client()
    .from('curated_playlist_items')
    .select('id,playlist_id,track_key,title,duration_ms,position')
    .eq('playlist_id', playlistId)
    .order('position');
  throwOnError(error);
  return data ?? [];
}
