import { useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import {
  AuthButton,
  AuthField,
  AuthShell,
  authStyles,
  PasswordStrength,
} from '@/components/auth/AuthKit';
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

function validate(form: SignupForm): SignupErrors {
  const errors: SignupErrors = {};
  if (form.fullName.trim().length < 2) errors.fullName = 'Enter your full name.';
  if (!form.gender) errors.gender = 'Select a gender.';
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
    errors.password = 'Use 8+ characters with letters and numbers.';
  }
  if (!form.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (form.confirmPassword !== form.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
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
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const updateField = <K extends keyof SignupForm,>(field: K, value: SignupForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setError('');
    setMessage('');
  };

  async function submit() {
    if (isSubmitting) return;
    const validationErrors = validate(form);
    setErrors(validationErrors);
    setError('');
    setMessage('');
    if (Object.keys(validationErrors).length > 0) return;
    const gender = form.gender;
    if (!gender) return;

    setIsSubmitting(true);
    try {
      const result = await signUp({
        fullName: form.fullName.trim(),
        gender,
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      if (result.needsConfirm) {
        setMessage('Check your email for a confirmation link, then log in to your account.');
      }
    } catch (signupError: unknown) {
      setError(
        signupError instanceof Error
          ? signupError.message
          : 'Unable to create your account. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function skipForNow() {
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);
    try {
      await continueAsGuest();
      router.replace('/(tabs)/songs');
    } catch (guestError: unknown) {
      setError(
        guestError instanceof Error
          ? guestError.message
          : 'Unable to continue as a guest. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      big={false}
      title="Create your account"
      subtitle="Sign up to unlock your Goso Play account."
      tagline={settings.auth_tagline}>
      <AuthField
        label="Full name"
        value={form.fullName}
        onChangeText={(value) => updateField('fullName', value)}
        error={errors.fullName}
        placeholder="Your full name"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={100}
        returnKeyType="next"
      />

      <View style={{ marginTop: 12, gap: 7 }}>
        <Text style={{ color: Brand.text, fontSize: 12, fontWeight: '700' }}>Gender</Text>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 8,
            padding: errors.gender ? 5 : 0,
            margin: errors.gender ? -5 : 0,
            borderWidth: errors.gender ? 1 : 0,
            borderColor: Brand.danger,
            borderRadius: 13,
          }}>
          {GENDERS.map((gender) => {
            const selected = form.gender === gender.value;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                key={gender.value}
                onPress={() => updateField('gender', gender.value)}
                style={{
                  borderWidth: 1,
                  borderColor: selected ? Brand.violet : Brand.textMuted,
                  borderRadius: 18,
                  paddingHorizontal: 13,
                  paddingVertical: 8,
                  backgroundColor: selected ? Brand.violet : Brand.background,
                }}>
                <Text
                  style={{
                    color: selected ? '#FFFFFF' : Brand.text,
                    fontSize: 13,
                    fontWeight: selected ? '700' : '500',
                  }}>
                  {gender.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {errors.gender ? (
          <Text accessibilityRole="alert" style={authStyles.error}>{errors.gender}</Text>
        ) : null}
      </View>

      <AuthField
        label="Email"
        value={form.email}
        onChangeText={(value) => updateField('email', value)}
        error={errors.email}
        placeholder="name@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
      />
      <AuthField
        label="Password"
        password
        value={form.password}
        onChangeText={(value) => updateField('password', value)}
        error={errors.password}
        placeholder="8+ characters"
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <PasswordStrength password={form.password} />
      <AuthField
        label="Confirm password"
        password
        value={form.confirmPassword}
        onChangeText={(value) => updateField('confirmPassword', value)}
        error={errors.confirmPassword}
        placeholder="Repeat your password"
        autoComplete="new-password"
        textContentType="newPassword"
      />

      {error || configError || sessionError ? (
        <Text accessibilityRole="alert" style={authStyles.error}>
          {error || configError || sessionError}
        </Text>
      ) : null}
      {message ? <Text accessibilityRole="alert" style={authStyles.success}>{message}</Text> : null}
      {settingsError ? <Text style={authStyles.helper}>{settingsError}</Text> : null}

      <AuthButton label="Sign up" onPress={() => void submit()} busy={isSubmitting} />
      {message ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(auth)/login')}
          style={{ alignSelf: 'center', padding: 10 }}>
          <Text style={authStyles.link}>Go to log in</Text>
        </Pressable>
      ) : null}

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 18 }}>
        <Text style={authStyles.helper}>Already have an account? </Text>
        <Link href="/(auth)/login" style={authStyles.link}>Log in</Link>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={isSubmitting}
        onPress={() => void skipForNow()}
        style={{ alignSelf: 'center', padding: 14 }}>
        <Text style={[authStyles.helper, { textDecorationLine: 'underline' }]}>Skip for now</Text>
      </Pressable>
    </AuthShell>
  );
}
