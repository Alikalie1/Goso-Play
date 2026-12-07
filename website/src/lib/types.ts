export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ReleaseNote = {
  type: 'new' | 'improved' | 'fixed' | 'security';
  text: string;
};

export type AppRelease = {
  id: string;
  version: string;
  version_code: number;
  channel: 'stable' | 'beta';
  released_at: string;
  apk_url: string | null;
  apk_size_mb: number | null;
  sha256: string | null;
  min_android: string;
  is_critical: boolean;
  is_published: boolean;
  notes: ReleaseNote[];
  created_at: string;
};

export type MediaDownload = {
  id: string;
  kind: 'audio' | 'video';
  title: string;
  artist: string | null;
  description: string | null;
  file_url: string;
  cover_url: string | null;
  size_mb: number | null;
  duration_s: number | null;
  license: 'own' | 'cc0' | 'cc-by' | 'licensed';
  credit: string | null;
  is_published: boolean;
  created_at: string;
};

type Table<Row, Insert = Partial<Row>, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      app_releases: Table<AppRelease>;
      media_downloads: Table<MediaDownload>;
      app_settings: Table<{ key: string; value: Json; description: string; updated_at: string }>;
      profiles: Table<{
        id: string;
        email: string;
        full_name: string;
        gender: string | null;
        role: 'user' | 'admin' | 'super_admin';
        created_at: string;
        updated_at: string;
      }>;
      curated_playlists: Table<{
        id: string;
        title: string;
        description: string;
        cover_url: string | null;
        is_featured: boolean;
        is_published: boolean;
        created_by: string | null;
        created_at: string;
        updated_at: string;
      }>;
      curated_playlist_items: Table<{
        id: string;
        playlist_id: string;
        track_key: string;
        title: string;
        duration_ms: number;
        position: number;
        created_at: string;
      }>;
      tracks: Table<{
        id: string;
        owner_id: string;
        track_key: string;
        title: string;
        artist: string | null;
        duration_ms: number;
        media_type: 'audio' | 'video';
        created_at: string;
      }>;
      favorites: Table<{ user_id: string; track_id: string; created_at: string }>;
      playlists: Table<{
        id: string;
        user_id: string;
        name: string;
        created_at: string;
        updated_at: string;
      }>;
      playlist_items: Table<{
        id: string;
        playlist_id: string;
        track_id: string;
        position: number;
        created_at: string;
      }>;
      play_history: Table<{
        id: string;
        user_id: string;
        track_id: string;
        listened_ms: number;
        played_at: string;
      }>;
      user_settings: Table<{
        user_id: string;
        volume: number;
        shuffle: boolean;
        repeat_mode: 'off' | 'all' | 'one';
        active_eq_preset: string | null;
        created_at: string;
        updated_at: string;
      }>;
      eq_presets: Table<{
        id: string;
        user_id: string;
        name: string;
        bands: number[];
        bass_boost: number;
        created_at: string;
      }>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: { app_role: 'user' | 'admin' | 'super_admin' };
    CompositeTypes: Record<string, never>;
  };
};
