import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import { useAuth, type Gender } from '@/providers/AuthProvider';
import { useAppTheme, type ThemeMode } from '@/providers/ThemeProvider';
import { getMyProfile, updateMyProfile } from '@/lib/cloud';
import {
  getProfileAvatarUri,
  markProfileSetupComplete,
  saveProfileAvatarUri,
} from '@/lib/profileSetup';

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

const THEME_MODES: ThemeMode[] = ['dark', 'light', 'system'];

export default function ProfileSetupScreen() {
  const { isGuest, session } = useAuth();
  const router = useRouter();
  const { mode, setMode } = useAppTheme();
  const userId = session?.user.id;
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [genderError, setGenderError] = useState<string | null>(null);
  const [profileLoadAttempt, setProfileLoadAttempt] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void Promise.all([getMyProfile(), getProfileAvatarUri(userId)])
      .then(([profile, avatar]) => {
        if (!active) return;
        if (!profile) throw new Error('Your profile could not be found. Try again.');
        setName(profile.full_name);
        setGender(profile.gender);
        setPhotoUri(avatar);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load your profile.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profileLoadAttempt, userId]);

  const initials = name.trim()
    ? name.trim().split(/\s+/).map((part) => part.charAt(0)).slice(0, 2).join('').toUpperCase()
    : 'GP';

  const pickPhoto = async () => {
    setError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!result.canceled) setPhotoUri(result.assets[0].uri);
    } catch (pickerError: unknown) {
      setError(pickerError instanceof Error ? pickerError.message : 'Unable to select a profile photo.');
    }
  };

  const finishSetup = async () => {
    if (!userId || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      const cleanName = name.trim();
      if (cleanName.length < 2) {
        setNameError('Enter at least 2 characters.');
        return;
      }
      if (!gender) {
        setGenderError('Select a gender.');
        return;
      }
      setNameError(null);
      setGenderError(null);

      await updateMyProfile(cleanName, gender);
      if (photoUri) await saveProfileAvatarUri(userId, photoUri);
      await setMode(mode);
      await markProfileSetupComplete(userId);
      router.replace('/(tabs)/songs');
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const skipForNow = async () => {
    if (!userId || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      await markProfileSetupComplete(userId);
      router.replace('/(tabs)/songs');
    } catch (skipError: unknown) {
      setError(skipError instanceof Error ? skipError.message : 'Unable to skip profile setup.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!session || isGuest) return <Redirect href="/(tabs)/songs" />;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>WELCOME TO GOSO PLAY</Text>
        <Text style={styles.title}>Set up your profile</Text>
        <Text style={styles.subtitle}>Add a photo and personalize your listening experience.</Text>

        <View style={styles.avatarWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose a profile photo"
            disabled={isSaving}
            onPress={() => void pickPhoto()}
            style={styles.avatarButton}>
            <View style={styles.avatar}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} contentFit="cover" style={styles.avatarImage} />
              ) : (
                <Text style={styles.initials}>{initials}</Text>
              )}
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>+</Text>
            </View>
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={Brand.violet} />
            <Text style={styles.subtitle}>Loading your profile…</Text>
          </View>
        ) : (
          <>
            <Text style={styles.label}>Full name</Text>
            <TextInput
              accessibilityLabel="Full name"
              autoCapitalize="words"
              autoComplete="name"
              maxLength={100}
              onChangeText={(value) => {
                setName(value);
                setNameError(null);
              }}
              placeholder="Your full name"
              placeholderTextColor={Brand.textMuted}
              style={styles.input}
              value={name}
            />
            {nameError && <Text accessibilityRole="alert" style={styles.error}>{nameError}</Text>}

            <Text style={styles.label}>Gender</Text>
            <View style={styles.choices}>
              {GENDERS.map((option) => {
                const selected = gender === option.value;
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    key={option.value}
                    onPress={() => {
                      setGender(option.value);
                      setGenderError(null);
                    }}
                    style={[styles.choice, selected && styles.selectedChoice]}>
                    <Text style={[styles.choiceText, selected && styles.selectedChoiceText]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {genderError && <Text accessibilityRole="alert" style={styles.error}>{genderError}</Text>}

            <Text style={styles.label}>Appearance</Text>
            <View style={styles.themeChoices}>
              {THEME_MODES.map((themeMode) => {
                const selected = mode === themeMode;
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    key={themeMode}
                    onPress={() => void setMode(themeMode).catch((themeError: unknown) => {
                      setError(
                        themeError instanceof Error
                          ? themeError.message
                          : 'Unable to save your appearance setting.',
                      );
                    })}
                    style={[styles.themeChoice, selected && styles.selectedThemeChoice]}>
                    <Text style={[styles.themeText, selected && styles.selectedThemeText]}>
                      {themeMode.charAt(0).toUpperCase()}{themeMode.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {error && !isLoading && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setIsLoading(true);
              setError(null);
              setProfileLoadAttempt((attempt) => attempt + 1);
            }}
            style={styles.retry}>
            <Text style={styles.skipText}>Retry loading profile</Text>
          </Pressable>
        )}
        <PrimaryButton
          title="Save profile"
          disabled={isLoading || isSaving}
          loading={isSaving}
          onPress={() => void finishSetup()}
        />
        <Pressable
          accessibilityRole="button"
          disabled={isSaving}
          onPress={() => void skipForNow()}
          style={({ pressed }) => [styles.skip, pressed && styles.pressed]}>
          <Text style={styles.skipText}>Skip for now</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
    gap: 12,
    padding: 24,
  },
  eyebrow: {
    color: Brand.pink,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  title: {
    color: Brand.text,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  avatarWrap: {
    alignItems: 'center',
    marginVertical: 8,
  },
  avatarButton: {
    position: 'relative',
  },
  avatar: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Brand.violet,
    borderRadius: 48,
    backgroundColor: Brand.surfaceRaised,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  initials: {
    color: Brand.violet,
    fontSize: 30,
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Brand.background,
    borderRadius: 16,
    backgroundColor: Brand.gold,
  },
  badgeText: {
    color: '#14082E',
    fontSize: 18,
    fontWeight: '700',
  },
  label: {
    marginTop: 6,
    color: Brand.text,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Brand.textMuted,
    borderRadius: 12,
    color: Brand.text,
    backgroundColor: Brand.surface,
    fontSize: 16,
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choice: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Brand.textMuted,
    borderRadius: 20,
  },
  selectedChoice: {
    borderColor: Brand.violet,
    backgroundColor: Brand.violet,
  },
  choiceText: {
    color: Brand.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  selectedChoiceText: {
    color: '#FFFFFF',
  },
  themeChoices: {
    flexDirection: 'row',
    gap: 8,
  },
  themeChoice: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Brand.surfaceRaised,
  },
  selectedThemeChoice: {
    backgroundColor: Brand.violet,
  },
  themeText: {
    color: Brand.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  selectedThemeText: {
    color: '#FFFFFF',
  },
  loading: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 20,
  },
  error: {
    color: Brand.danger,
    fontSize: 13,
    lineHeight: 18,
  },
  skip: {
    alignSelf: 'center',
    padding: 12,
  },
  retry: {
    alignSelf: 'center',
    padding: 8,
  },
  skipText: {
    color: Brand.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
});
