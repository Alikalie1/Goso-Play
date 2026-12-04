import { StatusBar } from 'expo-status-bar';
import { useState, type ComponentProps } from 'react';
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
import { Link, useRouter } from 'expo-router';

import { AuthBackdrop } from '@/components/AuthBackdrop';
import { GosoLogo } from '@/components/GosoLogo';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import { usePublicSettings } from '@/hooks/usePublicSettings';
import { useAuth, type Gender } from '@/providers/AuthProvider';

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

type SignupForm = {
  fullName: string;
  gender: Gender | '';
  email: string;
  password: string;
  confirmPassword: string;
};

type SignupErrors = Partial<Record<keyof SignupForm, string>>;
type InputProps = ComponentProps<typeof TextInput>;

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to create your account. Please try again.';
}

function validate(form: SignupForm): SignupErrors {
  const errors: SignupErrors = {};
  if (form.fullName.trim().length < 2) errors.fullName = 'Enter at least 2 characters.';
  if (!form.gender) errors.gender = 'Select a gender.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (form.password.length < 8) {
    errors.password = 'Use at least 8 characters.';
  } else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
    errors.password = 'Include both letters and numbers.';
  }
  if (!form.confirmPassword) errors.confirmPassword = 'Confirm your password.';
  else if (form.confirmPassword !== form.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

function Field({
  label,
  error,
  style,
  ...inputProps
}: InputProps & { label: string; error?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        placeholderTextColor={Brand.textMuted}
        style={[styles.input, error ? styles.invalidInput : null, style]}
      />
      {error && <Text accessibilityRole="alert" style={styles.fieldError}>{error}</Text>}
    </View>
  );
}

export default function SignupScreen() {
  const { configError, continueAsGuest, error: sessionError, signUp } = useAuth();
  const { settings, error: settingsError } = usePublicSettings();
  const router = useRouter();
  const [form, setForm] = useState<SignupForm>({
    fullName: '',
    gender: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<SignupErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const updateField = (field: keyof SignupForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setError(null);
    setMessage(null);
  };

  const submit = async () => {
    if (isSubmitting) return;
    const validationErrors = validate(form);
    setErrors(validationErrors);
    setError(null);
    setMessage(null);
    if (Object.keys(validationErrors).length > 0 || !form.gender) return;

    setIsSubmitting(true);
    try {
      const result = await signUp({
        fullName: form.fullName,
        gender: form.gender,
        email: form.email,
        password: form.password,
      });
      if (result.needsConfirm) {
        setMessage('Check your email for a confirmation link, then log in to your account.');
      }
    } catch (signupError: unknown) {
      setError(messageFrom(signupError));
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
      <StatusBar style="auto" />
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
              <Text style={styles.brandTitle}>Join Goso Play</Text>
              <Text style={styles.tagline}>{settings.auth_tagline}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.heading}>Create your account</Text>
              <Text style={styles.description}>Sign up to unlock your Goso Play account.</Text>

              <Field
                label="Full Name"
                value={form.fullName}
                onChangeText={(value) => updateField('fullName', value)}
                error={errors.fullName}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
              />

              <View style={styles.field}>
                <Text style={styles.label}>Gender</Text>
                <View style={styles.chips}>
                  {GENDERS.map((gender) => {
                    const selected = form.gender === gender.value;
                    return (
                      <Pressable
                        key={gender.value}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => updateField('gender', gender.value)}
                        style={({ pressed }) => [
                          styles.chip,
                          selected && styles.selectedChip,
                          pressed && styles.pressed,
                        ]}>
                        <Text style={[styles.chipText, selected && styles.selectedChipText]}>
                          {gender.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {errors.gender && (
                  <Text accessibilityRole="alert" style={styles.fieldError}>{errors.gender}</Text>
                )}
              </View>

              <Field
                label="Email"
                value={form.email}
                onChangeText={(value) => updateField('email', value)}
                error={errors.email}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                autoCorrect={false}
                returnKeyType="next"
              />
              <Field
                label="Password"
                value={form.password}
                onChangeText={(value) => updateField('password', value)}
                error={errors.password}
                autoCapitalize="none"
                autoComplete="new-password"
                secureTextEntry
                textContentType="newPassword"
                returnKeyType="next"
              />
              <Field
                label="Confirm Password"
                value={form.confirmPassword}
                onChangeText={(value) => updateField('confirmPassword', value)}
                error={errors.confirmPassword}
                autoCapitalize="none"
                autoComplete="new-password"
                secureTextEntry
                textContentType="newPassword"
                returnKeyType="done"
                onSubmitEditing={() => void submit()}
              />

              {(configError || sessionError || settingsError || error) && (
                <Text accessibilityRole="alert" style={styles.error}>
                  {error ?? configError ?? sessionError ?? `Public settings: ${settingsError}`}
                </Text>
              )}
              {message && <Text accessibilityRole="status" style={styles.message}>{message}</Text>}

              <PrimaryButton
                title="Sign up"
                onPress={() => void submit()}
                loading={isSubmitting}
              />

              <View style={styles.switchRow}>
                <Text style={styles.muted}>Already have an account? </Text>
                <Link href="/(auth)/login" style={styles.link}>Log in</Link>
              </View>
              <View style={styles.switchRow}>
                <Link href="/privacy" style={styles.link}>Privacy policy</Link>
                <Text style={styles.muted}> · </Text>
                <Link href="/terms" style={styles.link}>Terms</Link>
              </View>
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={() => void skipForNow()}
                style={({ pressed }) => [styles.skipButton, pressed && styles.pressed]}>
                <Text style={styles.skipText}>Skip for now</Text>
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
    paddingVertical: 28,
  },
  brand: {
    alignItems: 'center',
    marginBottom: 24,
  },
  brandTitle: {
    color: Brand.text,
    fontSize: 30,
    fontWeight: '800',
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
    padding: 22,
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
    marginBottom: 4,
  },
  field: {
    gap: 6,
  },
  label: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(20,8,46,0.72)',
    paddingHorizontal: 15,
    color: Brand.text,
    fontSize: 15,
  },
  invalidInput: {
    borderColor: Brand.danger,
  },
  fieldError: {
    color: Brand.danger,
    fontSize: 12,
    lineHeight: 17,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  selectedChip: {
    borderColor: Brand.violet,
    backgroundColor: Brand.violet,
  },
  chipText: {
    color: Brand.textMuted,
    fontSize: 13,
  },
  selectedChipText: {
    color: Brand.text,
    fontWeight: '700',
  },
  error: {
    color: Brand.danger,
    fontSize: 13,
    lineHeight: 19,
  },
  message: {
    color: Brand.success,
    fontSize: 13,
    lineHeight: 19,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
  },
  muted: {
    color: Brand.textMuted,
    fontSize: 14,
  },
  link: {
    color: Brand.gold,
    fontWeight: '700',
  },
  skipButton: {
    alignSelf: 'center',
    padding: 8,
  },
  pressed: {
    opacity: 0.72,
  },
  skipText: {
    color: Brand.textMuted,
    textDecorationLine: 'underline',
  },
});
