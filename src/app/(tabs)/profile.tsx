import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import {
  getMyProfile,
  getRecentlyPlayed,
  updateMyProfile,
  type CloudHistoryItem,
  type CloudProfile,
  type ProfileGender,
} from '@/lib/cloud';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import { requireAccount } from '@/lib/requireAccount';
import { getProfileAvatarUri } from '@/lib/profileSetup';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme, type ThemeMode } from '@/providers/ThemeProvider';

const GENDERS: { value: ProfileGender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

export default function ProfileScreen() {
  const { isGuest, session, signOut } = useAuth();
  const userId = session?.user.id;
  const router = useRouter();
  const { isAdmin, error: roleError, isLoading: isRoleLoading, refresh } = useAdminAccess();
  const { mode, colorScheme, error: themeError, setMode } = useAppTheme();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [themeSaveError, setThemeSaveError] = useState<string | null>(null);
  const [profile, setProfile] = useState<CloudProfile | null>(null);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<ProfileGender>('prefer_not_to_say');
  const [recentlyPlayed, setRecentlyPlayed] = useState<CloudHistoryItem[]>([]);
  const [isLoadingCloudProfile, setIsLoadingCloudProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadCloudProfile = useCallback(async () => {
    if (isGuest || !userId) {
      setAvatarUri(null);
      return;
    }
    setIsLoadingCloudProfile(true);
    setProfileError(null);
    try {
      const [nextProfile, history, nextAvatarUri] = await Promise.all([
        getMyProfile(),
        getRecentlyPlayed(),
        getProfileAvatarUri(userId),
      ]);
      if (!nextProfile) {
        throw new Error('No profile row exists for this account. Apply the Supabase schema and retry.');
      }
      setProfile(nextProfile);
      setAvatarUri(nextAvatarUri);
      setFullName(nextProfile.full_name);
      setGender(nextProfile.gender ?? 'prefer_not_to_say');
      setRecentlyPlayed(history);
    } catch (profileLoadError: unknown) {
      setProfileError(
        profileLoadError instanceof Error
          ? profileLoadError.message
          : 'Unable to load your cloud profile.',
      );
    } finally {
      setIsLoadingCloudProfile(false);
    }
  }, [isGuest, userId]);

  useFocusEffect(useCallback(() => {
    requireAccount(isGuest, 'your cloud profile');
    void loadCloudProfile();
  }, [isGuest, loadCloudProfile]));

  const handleSaveProfile = async () => {
    if (isSavingProfile) return;
    setIsSavingProfile(true);
    setError(null);
    try {
      const updatedProfile = await updateMyProfile(fullName, gender);
      setProfile(updatedProfile);
      setFullName(updatedProfile.full_name);
      setIsEditingProfile(false);
    } catch (profileSaveError: unknown) {
      setError(
        profileSaveError instanceof Error
          ? profileSaveError.message
          : 'Unable to save your profile. Try again.',
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleThemeChange = async (nextMode: ThemeMode) => {
    setThemeSaveError(null);
    try {
      await setMode(nextMode);
    } catch (themeSaveError: unknown) {
      setThemeSaveError(
        themeSaveError instanceof Error
          ? themeSaveError.message
          : 'Unable to save your appearance setting.',
      );
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setError(null);
    try {
      await signOut();
    } catch (signOutError: unknown) {
      setError(
        signOutError instanceof Error ? signOutError.message : 'Unable to sign out. Try again.',
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Profile &amp; settings</Text>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} contentFit="cover" style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>
                {(profile?.full_name || session?.user.email || 'G').trim().charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <Text style={styles.accountName}>
            {isGuest ? 'Guest profile' : profile?.full_name || session?.user.email || 'Your account'}
          </Text>
          <Text style={styles.email}>
            {isGuest
              ? 'Your account details stay on this device.'
              : session?.user.email || profile?.email}
          </Text>
          {!isGuest && profile && (
            <Text style={styles.role}>Account role: {profile.role.replace(/_/g, ' ')}</Text>
          )}
        </View>

        {!isGuest && profile && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Personal details</Text>
            {isEditingProfile ? (
              <>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  accessibilityLabel="Profile name"
                  autoCapitalize="words"
                  autoComplete="name"
                  maxLength={100}
                  onChangeText={setFullName}
                  placeholder="Your name"
                  placeholderTextColor={Brand.textMuted}
                  style={styles.input}
                  value={fullName}
                />
                <Text style={styles.label}>Gender</Text>
                <View style={styles.choices}>
                  {GENDERS.map((option) => {
                    const selected = gender === option.value;
                    return (
                      <Pressable
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        key={option.value}
                        onPress={() => setGender(option.value)}
                        style={[styles.choice, selected && styles.selectedChoice]}>
                        <Text style={[styles.choiceText, selected && styles.selectedChoiceText]}>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <PrimaryButton
                  title="Save profile"
                  onPress={() => void handleSaveProfile()}
                  loading={isSavingProfile}
                />
                <Pressable
                  accessibilityRole="button"
                  disabled={isSavingProfile}
                  onPress={() => {
                    setFullName(profile.full_name);
                    setGender(profile.gender ?? 'prefer_not_to_say');
                    setIsEditingProfile(false);
                    setError(null);
                  }}
                  style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Cancel</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.detail}>Name: {profile.full_name || 'Not set'}</Text>
                <Text style={styles.detail}>
                  Gender: {profile.gender ? profile.gender.replace(/_/g, ' ') : 'Not set'}
                </Text>
                <PrimaryButton
                  title="Edit profile"
                  onPress={() => {
                    setError(null);
                    setIsEditingProfile(true);
                  }}
                />
              </>
            )}
          </View>
        )}

        {isLoadingCloudProfile && <ActivityIndicator color={Brand.gold} />}
        {profileError && (
          <>
            <Text accessibilityRole="alert" style={styles.error}>{profileError}</Text>
            <PrimaryButton
              title="Retry profile"
              onPress={() => void loadCloudProfile()}
              loading={isLoadingCloudProfile}
            />
          </>
        )}
        {!isGuest && roleError && (
          <>
            <Text accessibilityRole="alert" style={styles.error}>
              Admin status unavailable: {roleError}
            </Text>
            <PrimaryButton title="Retry admin status" onPress={() => void refresh()} />
          </>
        )}
        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={styles.themeRow}>
            <View style={styles.themeDescription}>
              <Text style={styles.detail}>App theme</Text>
              <Text style={styles.hint}>
                {mode === 'system'
                  ? `Following your device (${colorScheme} mode)`
                  : `${mode.charAt(0).toUpperCase()}${mode.slice(1)} mode`}
              </Text>
            </View>
            <Switch
              accessibilityLabel="Dark theme"
              accessibilityRole="switch"
              onValueChange={(enabled) => {
                void handleThemeChange(enabled ? 'dark' : 'light');
              }}
              thumbColor={colorScheme === 'dark' ? Brand.violet : '#FFFFFF'}
              trackColor={{ false: '#B9A8D4', true: Brand.pink }}
              value={colorScheme === 'dark'}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: mode === 'system' }}
            onPress={() => void handleThemeChange('system')}
            style={[styles.systemButton, mode === 'system' && styles.systemButtonSelected]}>
            <Text style={[styles.systemButtonText, mode === 'system' && styles.selectedChoiceText]}>
              Use device setting
            </Text>
          </Pressable>
          {(themeError || themeSaveError) && (
            <Text accessibilityRole="alert" style={styles.error}>
              {themeSaveError ?? themeError}
            </Text>
          )}
        </View>

        {!isGuest && recentlyPlayed.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recently played</Text>
            {recentlyPlayed.slice(0, 5).map((entry, index) => (
              <Text key={`${entry.played_at}-${index}`} numberOfLines={1} style={styles.detail}>
                {entry.tracks?.title ?? 'Unknown track'}
              </Text>
            ))}
          </View>
        )}

        {!isGuest && !isRoleLoading && isAdmin && (
          <PrimaryButton title="Admin dashboard" onPress={() => router.push('/admin')} />
        )}
        {isGuest ? (
          <PrimaryButton title="Sign up" onPress={() => router.push('/(auth)/signup')} />
        ) : (
          <PrimaryButton title="Log out" onPress={handleSignOut} loading={isSigningOut} />
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Legal &amp; support</Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/privacy')}
            style={styles.linkRow}>
            <Text style={styles.linkText}>Privacy policy</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/terms')}
            style={styles.linkRow}>
            <Text style={styles.linkText}>Terms and conditions</Text>
          </Pressable>
        </View>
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
    gap: 16,
    padding: 24,
  },
  title: {
    color: Brand.text,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  profileCard: {
    alignItems: 'center',
    gap: 8,
    padding: 20,
    borderRadius: 18,
    backgroundColor: Brand.surface,
  },
  avatar: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 32,
    backgroundColor: Brand.surfaceRaised,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    color: Brand.text,
    fontSize: 28,
    fontWeight: '800',
  },
  accountName: {
    color: Brand.text,
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  email: {
    color: Brand.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
  role: {
    color: Brand.gold,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  section: {
    gap: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: Brand.surface,
  },
  sectionTitle: {
    color: Brand.text,
    fontSize: 16,
    fontWeight: '700',
  },
  detail: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textTransform: 'capitalize',
  },
  label: {
    color: Brand.text,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Brand.textMuted,
    borderRadius: 12,
    color: Brand.text,
    backgroundColor: Brand.background,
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
  secondaryButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  secondaryButtonText: {
    color: Brand.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  themeDescription: {
    flex: 1,
    gap: 2,
  },
  hint: {
    color: Brand.textMuted,
    fontSize: 12,
  },
  systemButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: Brand.surfaceRaised,
  },
  systemButtonSelected: {
    backgroundColor: Brand.violet,
  },
  systemButtonText: {
    color: Brand.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  linkRow: {
    paddingVertical: 5,
  },
  linkText: {
    color: Brand.gold,
    fontSize: 14,
    fontWeight: '600',
  },
  error: {
    color: Brand.danger,
    fontSize: 14,
    textAlign: 'center',
  },
});
