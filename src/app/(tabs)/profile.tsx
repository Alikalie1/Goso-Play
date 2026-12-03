import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import { getMyProfile, getRecentlyPlayed, type CloudHistoryItem, type CloudProfile } from '@/lib/cloud';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import { requireAccount } from '@/lib/requireAccount';
import { useAuth } from '@/providers/AuthProvider';

export default function ProfileScreen() {
  const { isGuest, session, signOut } = useAuth();
  const userId = session?.user.id;
  const router = useRouter();
  const { isAdmin, error: roleError, isLoading: isRoleLoading, refresh } = useAdminAccess();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<CloudProfile | null>(null);
  const [recentlyPlayed, setRecentlyPlayed] = useState<CloudHistoryItem[]>([]);
  const [isLoadingCloudProfile, setIsLoadingCloudProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadCloudProfile = useCallback(async () => {
    if (isGuest || !userId) return;
    setIsLoadingCloudProfile(true);
    setProfileError(null);
    try {
      const [nextProfile, history] = await Promise.all([getMyProfile(), getRecentlyPlayed()]);
      if (!nextProfile) throw new Error('No profile row exists for this account. Apply the Supabase schema and retry.');
      setProfile(nextProfile);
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
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.comingSoon}>
          {isGuest
            ? 'Your local library is available as a guest. Sign up to use cloud features.'
            : 'Your Goso Play account'}
        </Text>
        {session?.user.email && <Text style={styles.email}>{profile?.full_name || session.user.email}</Text>}
        {!isGuest && profile && (
          <View style={styles.profileCard}>
            <Text style={styles.profileLine}>Email: {profile.email}</Text>
            <Text style={styles.profileLine}>
              Gender: {profile.gender ? profile.gender.replace(/_/g, ' ') : 'Not set'}
            </Text>
            <Text style={styles.profileLine}>Account role: {profile.role.replace(/_/g, ' ')}</Text>
          </View>
        )}
        {isLoadingCloudProfile && <ActivityIndicator color={Brand.gold} />}
        {profileError && (
          <>
            <Text accessibilityRole="alert" style={styles.error}>{profileError}</Text>
            <PrimaryButton title="Retry profile" onPress={() => void loadCloudProfile()} loading={isLoadingCloudProfile} />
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
        {!isGuest && recentlyPlayed.length > 0 && (
          <View style={styles.historyCard}>
            <Text style={styles.historyHeading}>Recently played</Text>
            {recentlyPlayed.slice(0, 5).map((entry, index) => (
              <Text key={`${entry.played_at}-${index}`} numberOfLines={1} style={styles.profileLine}>
                {entry.tracks?.title ?? 'Unknown track'}
              </Text>
            ))}
          </View>
        )}
        {!isGuest && !isRoleLoading && isAdmin && (
          <PrimaryButton
            title="Admin dashboard"
            onPress={() => router.push('/admin')}
          />
        )}
        {isGuest ? (
          <PrimaryButton
            title="Sign up"
            onPress={() => router.push('/(auth)/signup')}
          />
        ) : (
          <PrimaryButton title="Log out" onPress={handleSignOut} loading={isSigningOut} />
        )}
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
    justifyContent: 'center',
    alignItems: 'stretch',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
    gap: 16,
    padding: 28,
  },
  title: {
    color: Brand.text,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  comingSoon: {
    color: Brand.textMuted,
    fontSize: 15,
    textAlign: 'center',
  },
  email: {
    color: Brand.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
  profileCard: {
    gap: 8,
    padding: 16,
    borderRadius: 16,
    backgroundColor: Brand.surface,
  },
  profileLine: {
    color: Brand.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  historyCard: {
    gap: 8,
    padding: 16,
    borderRadius: 16,
    backgroundColor: Brand.surface,
  },
  historyHeading: {
    color: Brand.text,
    fontSize: 15,
    fontWeight: '700',
  },
  error: {
    color: Brand.danger,
    fontSize: 14,
    textAlign: 'center',
  },
});
