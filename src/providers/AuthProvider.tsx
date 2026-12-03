import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { supabase, supabaseConfigError } from '@/lib/supabase';

const GUEST_KEY = 'goso:guest';

export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export type SignUpInput = {
  fullName: string;
  gender: Gender;
  email: string;
  password: string;
};

type AuthContextValue = {
  session: Session | null;
  isGuest: boolean;
  loading: boolean;
  isLoading: boolean;
  error: string | null;
  configError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<{ needsConfirm: boolean }>;
  signOut: () => Promise<void>;
  continueAsGuest: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected authentication error occurred.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const subscription = supabase?.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setError(null);
      if (nextSession) {
        setIsGuest(false);
        void AsyncStorage.removeItem(GUEST_KEY).catch((storageError: unknown) => {
          setError(errorMessage(storageError));
        });
      }
    }).data.subscription;

    void (async () => {
      try {
        const guestFlag = await AsyncStorage.getItem(GUEST_KEY);
        if (!active) return;
        if (!supabase) {
          setIsGuest(guestFlag === '1');
          return;
        }

        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!active) return;
        setSession(data.session);
        setIsGuest(!data.session && guestFlag === '1');
      } catch (sessionError: unknown) {
        if (active) setError(errorMessage(sessionError));
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error(supabaseConfigError ?? 'Supabase is not configured.');
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (signInError) throw signInError;
    setSession(data.session);
    setIsGuest(false);
    await AsyncStorage.removeItem(GUEST_KEY);
  }, []);

  const signUp = useCallback(async ({ fullName, gender, email, password }: SignUpInput) => {
    if (!supabase) throw new Error(supabaseConfigError ?? 'Supabase is not configured.');
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: fullName.trim(), gender } },
    });
    if (signUpError) throw signUpError;
    if (data.session) {
      setSession(data.session);
      setIsGuest(false);
      await AsyncStorage.removeItem(GUEST_KEY);
    }
    return { needsConfirm: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    if (session) {
      if (!supabase) throw new Error(supabaseConfigError ?? 'Supabase is not configured.');
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
    }
    await AsyncStorage.removeItem(GUEST_KEY);
    setSession(null);
    setIsGuest(false);
  }, [session]);

  const continueAsGuest = useCallback(async () => {
    if (session) throw new Error('Sign out before continuing as a guest.');
    await AsyncStorage.setItem(GUEST_KEY, '1');
    setIsGuest(true);
  }, [session]);

  const value = useMemo(
    () => ({
      session,
      isGuest,
      loading: isLoading,
      isLoading,
      error,
      configError: supabaseConfigError,
      signIn,
      signUp,
      signOut,
      continueAsGuest,
    }),
    [session, isGuest, isLoading, error, signIn, signUp, signOut, continueAsGuest],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
