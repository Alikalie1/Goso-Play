import { createClient } from '@supabase/supabase-js';

import type { Database } from './types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const supabaseConfigError =
  supabaseUrl && supabaseAnonKey
    ? null
    : 'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable cloud-backed website features.';

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
        auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
      })
    : null;
