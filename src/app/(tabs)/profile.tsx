import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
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

import { Brand } from '@/constants/theme';
import {
  getMyProfile,
  updateMyProfile,
  type CloudProfile,
  type ProfileGender,
} from '@/lib/cloud';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import { requireAccount } from '@/lib/requireAccount';
import { getProfileAvatarUri } from '@/lib/profileSetup';
import { useAuth } from '@/providers/AuthProvider';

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
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<CloudProfile | null>(null);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<ProfileGender>('prefer_not_to_say');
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
      const [nextProfile, nextAvatarUri] = await Promise.all([
        getMyProfile(),
        getProfileAvatarUri(userId),
      ]);
      if (!nextProfile) {
        throw new Error('No profile row exists for this account. Apply the Supabase schema and retry.');
      }
      setProfile(nextProfile);
      setAvatarUri(nextAvatarUri);
      setFullName(nextProfile.full_name);
      setGender(nextProfile.gender ?? 'prefer_not_to_say');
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
        <View style={styles.pageHeader}>
          <Text style={styles.eyebrow}>YOUR ACCOUNT</Text>
          <Text style={styles.title}>Profile</Text>
          <Text style={styles.subtitle}>Manage your personal details and account preferences.</Text>
        </View>

        <LinearGradient
          colors={['#4C1D95', Brand.surface]}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={styles.profileCard}>
          <View style={styles.identity}>
            <View style={styles.avatar}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} contentFit="cover" style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>
                  {(profile?.full_name || session?.user.email || 'G').trim().charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
            <View style={styles.identityDetails}>
              <Text numberOfLines={1} style={styles.accountName}>
                {isGuest ? 'Guest profile' : profile?.full_name || session?.user.email || 'Your account'}
              </Text>
              <Text numberOfLines={1} style={styles.email}>
                {isGuest ? 'Your account details stay on this device.' : session?.user.email || profile?.email}
              </Text>
            </View>
          </View>
          {!isGuest && profile && (
            <View style={styles.roleBadge}>
              <Text style={styles.role}>{profile.role.replace(/_/g, ' ')}</Text>
            </View>
          )}
        </LinearGradient>

        {!isGuest && profile && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionEyebrow}>ACCOUNT</Text>
                <Text style={styles.sectionTitle}>Personal details</Text>
              </View>
              {!isEditingProfile && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setError(null);
                    setIsEditingProfile(true);
                  }}
                  style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
                  <SymbolView
                    name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                    size={15}
                    tintColor={Brand.gold}
                  />
                  <Text style={styles.editButtonText}>Edit</Text>
                </Pressable>
              )}
            </View>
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
                <View style={styles.formActions}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isSavingProfile}
                    onPress={() => {
                      setFullName(profile.full_name);
                      setGender(profile.gender ?? 'prefer_not_to_say');
                      setIsEditingProfile(false);
                      setError(null);
                    }}
                    style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ busy: isSavingProfile, disabled: isSavingProfile }}
                    disabled={isSavingProfile}
                    onPress={() => void handleSaveProfile()}
                    style={({ pressed }) => [
                      styles.saveButton,
                      pressed && !isSavingProfile && styles.pressed,
                    ]}>
                    {isSavingProfile ? (
                      <ActivityIndicator color={Brand.background} />
                    ) : (
                      <Text style={styles.saveButtonText}>Save changes</Text>
                    )}
                  </Pressable>
                </View>
              </>
            ) : (
              <View style={styles.detailList}>
                <DetailRow label="Full name" value={profile.full_name || 'Not set'} />
                <DetailRow label="Email address" value={session?.user.email || profile.email} />
                <DetailRow
                  label="Gender"
                  value={profile.gender ? profile.gender.replace(/_/g, ' ') : 'Not set'}
                  last
                />
              </View>
            )}
          </View>
        )}

        {isGuest && (
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionEyebrow}>GET MORE FROM GOSO PLAY</Text>
              <Text style={styles.sectionTitle}>Create your account</Text>
            </View>
            <Text style={styles.sectionDescription}>
              Sign up to sync playlists and favorites across your devices.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/(auth)/signup')}
              style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
              <Text style={styles.saveButtonText}>Create account</Text>
            </Pressable>
          </View>
        )}

        {isLoadingCloudProfile && <ActivityIndicator accessibilityLabel="Loading profile" color={Brand.gold} />}
        {profileError && (
          <View style={styles.messageCard}>
            <Text accessibilityRole="alert" style={styles.error}>{profileError}</Text>
            <ActionRow
              icon={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }}
              label="Try loading profile again"
              onPress={() => void loadCloudProfile()}
            />
          </View>
        )}
        {!isGuest && roleError && (
          <View style={styles.messageCard}>
            <Text accessibilityRole="alert" style={styles.error}>
              Admin status unavailable: {roleError}
            </Text>
            <ActionRow
              icon={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }}
              label="Retry admin status"
              onPress={() => void refresh()}
            />
          </View>
        )}
        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionEyebrow}>PREFERENCES</Text>
            <Text style={styles.sectionTitle}>Account &amp; support</Text>
          </View>
          {!isGuest && !isRoleLoading && isAdmin && (
            <ActionRow
              icon={{ ios: 'shield.lefthalf.filled', android: 'shield', web: 'shield' }}
              label="Admin dashboard"
              onPress={() => router.push('/admin')}
            />
          )}
          <ActionRow
            icon={{ ios: 'hand.raised', android: 'privacy_tip', web: 'privacy_tip' }}
            label="Privacy policy"
            onPress={() => router.push('/privacy')}
          />
          <ActionRow
            icon={{ ios: 'doc.text', android: 'description', web: 'description' }}
            label="Terms and conditions"
            onPress={() => router.push('/terms')}
            last
          />
        </View>

        {!isGuest && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: isSigningOut, disabled: isSigningOut }}
            disabled={isSigningOut}
            onPress={() => void handleSignOut()}
            style={({ pressed }) => [styles.signOutButton, pressed && styles.pressed]}>
            {isSigningOut ? (
              <ActivityIndicator color={Brand.danger} />
            ) : (
              <>
                <SymbolView
                  name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }}
                  size={18}
                  tintColor={Brand.danger}
                />
                <Text style={styles.signOutText}>Log out</Text>
              </>
            )}
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !last && styles.detailRowBorder]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text numberOfLines={2} style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function ActionRow({
  icon,
  label,
  onPress,
  last = false,
}: {
  icon: { ios: SFSymbol; android: AndroidSymbol; web: AndroidSymbol };
  label: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionRow,
        !last && styles.detailRowBorder,
        pressed && styles.pressed,
      ]}>
      <SymbolView name={icon} size={19} tintColor={Brand.textMuted} />
      <Text style={styles.actionLabel}>{label}</Text>
      <SymbolView
        name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        size={15}
        tintColor={Brand.textMuted}
      />
    </Pressable>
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
    maxWidth: 640,
    gap: 18,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 36,
  },
  pageHeader: {
    gap: 5,
    marginBottom: 2,
  },
  eyebrow: {
    color: Brand.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  title: {
    color: Brand.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    maxWidth: 440,
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  profileCard: {
    alignItems: 'stretch',
    gap: 16,
    padding: 22,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  identityDetails: {
    flex: 1,
    gap: 5,
  },
  avatar: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.28)',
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
    fontSize: 21,
    fontWeight: '800',
  },
  email: {
    color: '#D8CCF2',
    fontSize: 14,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(251,191,36,0.14)',
  },
  role: {
    color: Brand.gold,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'capitalize',
    letterSpacing: 0.6,
  },
  section: {
    gap: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(169,155,209,0.18)',
    borderRadius: 20,
    backgroundColor: Brand.surface,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionHeading: {
    gap: 4,
  },
  sectionEyebrow: {
    color: Brand.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  sectionTitle: {
    color: Brand.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionDescription: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  editButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Brand.surfaceRaised,
  },
  editButtonText: {
    color: Brand.gold,
    fontSize: 13,
    fontWeight: '700',
  },
  detailList: {
    marginTop: 2,
  },
  detailRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 12,
  },
  detailRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(169,155,209,0.18)',
  },
  detailLabel: {
    color: Brand.textMuted,
    fontSize: 13,
  },
  detailValue: {
    flex: 1,
    color: Brand.text,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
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
    borderColor: 'rgba(169,155,209,0.18)',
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
    borderColor: 'rgba(169,155,209,0.18)',
    borderRadius: 20,
    backgroundColor: Brand.background,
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
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  cancelButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: 'rgba(169,155,209,0.18)',
    borderRadius: 14,
  },
  cancelButtonText: {
    color: Brand.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  saveButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: Brand.gold,
  },
  saveButtonText: {
    color: Brand.background,
    fontSize: 14,
    fontWeight: '800',
  },
  actionRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 10,
  },
  actionLabel: {
    flex: 1,
    color: Brand.text,
    fontSize: 14,
    fontWeight: '600',
  },
  messageCard: {
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(169,155,209,0.18)',
    borderRadius: 16,
    backgroundColor: Brand.surface,
  },
  signOutButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.45)',
    borderRadius: 16,
    backgroundColor: 'rgba(248,113,113,0.06)',
  },
  signOutText: {
    color: Brand.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.76,
  },
  error: {
    color: Brand.danger,
    fontSize: 14,
    textAlign: 'center',
  },
});
