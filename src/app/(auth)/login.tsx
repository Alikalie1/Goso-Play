import { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AuthButton, AuthField, AuthShell, authStyles } from '@/components/auth/AuthKit';
import { useAuth } from '@/providers/AuthProvider';
import { usePublicSettings } from '@/hooks/usePublicSettings';
import { supabase, supabaseConfigError } from '@/lib/supabase';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export default function LoginScreen() {
  const { signIn, continueAsGuest } = useAuth();
  const { settings, error: settingsError } = usePublicSettings();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [authError, setAuthError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  async function submit() {
    const nextErrors: typeof errors = {};
    if (!EMAIL_PATTERN.test(email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'Enter your password.';
    setErrors(nextErrors);
    setAuthError('');
    setNotice('');
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      await signIn(email.trim().toLowerCase(), password);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to log in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!EMAIL_PATTERN.test(email.trim())) {
      setErrors((current) => ({ ...current, email: 'Enter a valid email address first.' }));
      return;
    }
    if (!supabase) {
      setAuthError(supabaseConfigError ?? 'Password reset is unavailable right now.');
      return;
    }

    setResetBusy(true);
    setAuthError('');
    setNotice('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
      if (error) throw error;
      setNotice('If an account exists for that email, a reset link is on its way.');
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to send a reset email.');
    } finally {
      setResetBusy(false);
    }
  }

  async function skipForNow() {
    setBusy(true);
    setAuthError('');
    try {
      await continueAsGuest();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to continue as a guest.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      big
      title="Welcome back"
      subtitle="Log in to sync your playlists and favorites"
      tagline={settings.auth_tagline}>
      <AuthField
        label="Email"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setErrors((current) => ({ ...current, email: undefined }));
        }}
        error={errors.email}
        placeholder="name@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="emailAddress"
        autoComplete="email"
      />
      <AuthField
        label="Password"
        password
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setErrors((current) => ({ ...current, password: undefined }));
        }}
        error={errors.password}
        placeholder="Your password"
        textContentType="password"
        autoComplete="current-password"
      />

      <Pressable
        accessibilityRole="button"
        disabled={resetBusy}
        onPress={() => void resetPassword()}
        style={{ alignSelf: 'flex-end', paddingVertical: 10 }}>
        <Text style={authStyles.link}>
          {resetBusy ? 'Sending reset email...' : 'Forgot password?'}
        </Text>
      </Pressable>

      {authError ? <Text accessibilityRole="alert" style={authStyles.error}>{authError}</Text> : null}
      {notice ? <Text accessibilityRole="alert" style={authStyles.success}>{notice}</Text> : null}
      {settingsError ? <Text style={authStyles.helper}>{settingsError}</Text> : null}
      {supabaseConfigError ? <Text style={authStyles.error}>{supabaseConfigError}</Text> : null}

      <AuthButton label="Log in" onPress={() => void submit()} busy={busy} />

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 18 }}>
        <Text style={authStyles.helper}>New to Goso Play? </Text>
        <Link href="/(auth)/signup" style={authStyles.link}>Sign up</Link>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() => void skipForNow()}
        style={{ alignSelf: 'center', padding: 14 }}>
        <Text style={[authStyles.helper, { textDecorationLine: 'underline' }]}>Skip for now</Text>
      </Pressable>
    </AuthShell>
  );
}
