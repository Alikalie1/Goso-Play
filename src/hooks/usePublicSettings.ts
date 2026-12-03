import { useCallback, useEffect, useState } from 'react';

import { getAppSettings } from '@/lib/cloud';
import { supabase, supabaseConfigError } from '@/lib/supabase';

export type PublicSettings = {
  auth_tagline: string;
  home_announcement: string;
};

const DEFAULT_SETTINGS: PublicSettings = {
  auth_tagline: 'Your music. Your moments.',
  home_announcement: '',
};

function isPublicSettingKey(value: unknown): value is keyof PublicSettings {
  return value === 'auth_tagline' || value === 'home_announcement';
}

export function usePublicSettings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const refresh = useCallback(() => setRefreshVersion((version) => version + 1), []);

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setError(supabaseConfigError ?? 'Supabase is not configured.');
      return () => {
        active = false;
      };
    }

    void (async () => {
      try {
        const values = await getAppSettings();
        if (!active) return;
        const next = { ...DEFAULT_SETTINGS };
        for (const [key, value] of Object.entries(values)) {
          if (isPublicSettingKey(key) && typeof value === 'string') {
            next[key] = value;
          }
        }
        setSettings(next);
        setError(null);
      } catch (queryError: unknown) {
        if (active) {
          setError(queryError instanceof Error ? queryError.message : 'Unable to load app settings.');
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [refreshVersion]);

  return { settings, error, refresh };
}
