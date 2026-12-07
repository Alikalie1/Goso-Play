import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GosoLogo } from '@/components/GosoLogo';
import { Brand } from '@/constants/theme';

type AuthShellProps = {
  big: boolean;
  title: string;
  subtitle: string;
  tagline: string;
  children: ReactNode;
};

export function AuthShell({ big, title, subtitle, tagline, children }: AuthShellProps) {
  return (
    <SafeAreaView style={styles.page}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.hero, big ? styles.heroLarge : styles.heroCompact]}>
            <GosoLogo size={big ? 84 : 62} />
            <Text style={styles.brandTitle}>Goso Play</Text>
            {big ? <Text style={styles.tagline}>{tagline}</Text> : null}
          </View>
          <View style={styles.card}>
            <Text style={styles.heading}>{title}</Text>
            <Text style={styles.description}>{subtitle}</Text>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type AuthFieldProps = TextInputProps & {
  label: string;
  error?: string;
  password?: boolean;
};

export function AuthField({ label, error, password = false, style, ...inputProps }: AuthFieldProps) {
  const [hidden, setHidden] = useState(password);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          {...inputProps}
          secureTextEntry={password ? hidden : inputProps.secureTextEntry}
          keyboardAppearance="dark"
          placeholderTextColor={Brand.textMuted}
          selectionColor={Brand.primarySoft}
          cursorColor={Brand.gold}
          style={[
            styles.input,
            error ? styles.invalidInput : null,
            password && styles.passwordInput,
            style,
          ]}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((current) => !current)}
            style={styles.passwordToggle}>
            <Text style={styles.passwordToggleText}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;

  const strength = password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)
    ? 1
    : password.length >= 12 && /[^A-Za-z0-9]/.test(password)
      ? 3
      : 2;
  const color = strength === 1
    ? Brand.danger
    : strength === 2
      ? Brand.gold
      : Brand.success;

  return (
    <View
      accessibilityLabel={`Password strength: ${strength} of 3`}
      style={styles.strengthBar}>
      {[0, 1, 2].map((step) => (
        <View
          key={step}
          style={[
            styles.strengthSegment,
            { backgroundColor: step < strength ? color : Brand.surfaceRaised },
          ]}
        />
      ))}
    </View>
  );
}

export function AuthButton({
  label,
  onPress,
  busy = false,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.primaryButton, pressed && !busy && styles.pressed]}>
      {busy ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={styles.primaryButtonText}>{label}</Text>
      )}
    </Pressable>
  );
}

export const authStyles = StyleSheet.create({
  link: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '700',
  },
  helper: {
    color: Brand.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  error: {
    color: Brand.danger,
    fontSize: 13,
    lineHeight: 19,
  },
  success: {
    color: Brand.success,
    fontSize: 13,
    lineHeight: 19,
  },
});

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  keyboard: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 28,
  },
  hero: {
    alignItems: 'center',
    backgroundColor: Brand.violet,
    paddingHorizontal: 24,
  },
  heroLarge: {
    paddingTop: 42,
    paddingBottom: 52,
  },
  heroCompact: {
    paddingTop: 26,
    paddingBottom: 42,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
    marginTop: 5,
  },
  tagline: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 14,
    marginTop: 4,
  },
  card: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 34,
    marginTop: -24,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: Brand.surface,
  },
  heading: {
    color: Brand.text,
    fontSize: 23,
    fontWeight: '800',
  },
  description: {
    color: Brand.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
    marginBottom: 5,
  },
  field: {
    gap: 6,
    marginTop: 12,
  },
  label: {
    color: Brand.text,
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: Brand.textMuted,
    borderRadius: 12,
    backgroundColor: Brand.background,
    color: Brand.text,
    fontSize: 15,
  },
  passwordInput: {
    paddingRight: 64,
  },
  invalidInput: {
    borderColor: Brand.danger,
  },
  passwordToggle: {
    position: 'absolute',
    top: 0,
    right: 12,
    bottom: 0,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  passwordToggleText: {
    color: Brand.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  fieldError: {
    color: Brand.danger,
    fontSize: 12,
    lineHeight: 17,
  },
  strengthBar: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 7,
  },
  strengthSegment: {
    flex: 1,
    height: 4,
    borderRadius: 3,
  },
  primaryButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    borderRadius: 14,
    backgroundColor: Brand.gold,
  },
  primaryButtonText: {
    color: '#14082E',
    fontSize: 15,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.76,
  },
});
