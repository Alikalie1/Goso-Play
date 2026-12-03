import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { AuthBackdrop } from '@/components/AuthBackdrop';
import { GosoLogo } from '@/components/GosoLogo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import { usePublicSettings } from '@/hooks/usePublicSettings';
import { useAuth } from '@/providers/AuthProvider';

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to authenticate. Please try again.';
}

export default function LoginScreen() {
  const { configError, continueAsGuest, error: sessionError, signIn } = useAuth();
  const { settings, error: settingsError } = usePublicSettings();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await signIn(email, password);
    } catch (authError: unknown) {
      setError(messageFrom(authError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const skipForNow = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await continueAsGuest();
      router.replace('/(tabs)/songs');
    } catch (guestError: unknown) {
      setError(messageFrom(guestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <AuthBackdrop />
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboard}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.brand}>
              <GosoLogo />
              <Text style={styles.brandTitle}>Goso Play</Text>
              <Text style={styles.tagline}>{settings.auth_tagline}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.heading}>
                Welcome back
              </Text>
              <Text style={styles.description}>Sign in to pick up where you left off.</Text>

              <Text style={styles.label}>Email</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={Brand.textMuted}
                style={styles.input}
                textContentType="emailAddress"
                value={email}
              />

              <Text style={styles.label}>Password</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="current-password"
                onChangeText={setPassword}
                placeholder="Your password"
                placeholderTextColor={Brand.textMuted}
                secureTextEntry
                style={styles.input}
                textContentType="password"
                value={password}
                onSubmitEditing={() => void submit()}
              />

              {(configError || sessionError || settingsError || error) && (
                <Text accessibilityRole="alert" style={styles.error}>
                  {error ?? configError ?? sessionError ?? `Public settings: ${settingsError}`}
                </Text>
              )}
              <PrimaryButton
                title="Log in"
                onPress={() => void submit()}
                loading={isSubmitting}
                disabled={!email.trim() || !password}
              />

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/(auth)/signup')}
                style={({ pressed }) => [styles.switchMode, pressed && styles.pressed]}>
                <Text style={styles.switchModeText}>
                  Don't have an account? <Text style={styles.switchModeAccent}>Sign up</Text>
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={() => void skipForNow()}
                style={({ pressed }) => [styles.switchMode, pressed && styles.pressed]}>
                <Text style={styles.switchModeAccent}>Skip for now</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  safeArea: {
    flex: 1,
  },
  keyboard: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 36,
  },
  brand: {
    alignItems: 'center',
    marginBottom: 34,
  },
  brandTitle: {
    color: Brand.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  tagline: {
    color: Brand.textMuted,
    fontSize: 15,
    marginTop: 6,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(33,17,59,0.92)',
    padding: 24,
    gap: 12,
  },
  heading: {
    color: Brand.text,
    fontSize: 24,
    fontWeight: '700',
  },
  description: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  label: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  input: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(20,8,46,0.72)',
    paddingHorizontal: 15,
    color: Brand.text,
    fontSize: 15,
  },
  error: {
    color: Brand.danger,
    fontSize: 13,
    lineHeight: 19,
  },
  switchMode: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  pressed: {
    opacity: 0.72,
  },
  switchModeText: {
    color: Brand.textMuted,
    fontSize: 14,
  },
  switchModeAccent: {
    color: '#D8B4FE',
    fontWeight: '700',
  },
});
