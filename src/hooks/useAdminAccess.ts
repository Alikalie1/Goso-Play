import { useCallback, useEffect, useState } from 'react';

import { supabase, supabaseConfigError } from '@/lib/supabase';
import { isAdmin } from '@/lib/cloud';
import { useAuth } from '@/providers/AuthProvider';

export type AppRole = 'user' | 'admin' | 'super_admin';

function isAppRole(value: unknown): value is AppRole {
  return value === 'user' || value === 'admin' || value === 'super_admin';
}

export function useAdminAccess() {
  const { session } = useAuth();
  const [role, setRole] = useState<AppRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const refresh = useCallback(() => setRefreshVersion((version) => version + 1), []);

  useEffect(() => {
    let active = true;

    if (!session) {
      setRole(null);
      setError(null);
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    if (!supabase) {
      setRole(null);
      setError(supabaseConfigError ?? 'Supabase is not configured.');
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    setIsLoading(true);
    setError(null);
    void (async () => {
      try {
        const { data, error: queryError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', session.user.id)
          .maybeSingle();
        if (!active) return;
        if (queryError) {
          setRole(null);
          setError(queryError.message);
          return;
        }
        if (!data || !isAppRole(data.role)) {
          setRole(null);
          setError('Your account role is not available. Apply the Supabase schema and try again.');
          return;
        }
        setRole(data.role);
      } catch (queryError: unknown) {
        if (!active) return;
        setRole(null);
        setError(queryError instanceof Error ? queryError.message : 'Unable to load account role.');
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [refreshVersion, session]);

  return {
    role,
    isAdmin: isAdmin(role ?? undefined),
    isSuperAdmin: role === 'super_admin',
    isLoading,
    error,
    refresh,
  };
}
