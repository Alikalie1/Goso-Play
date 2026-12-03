import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import { requireAccount } from '@/lib/requireAccount';
import { useAuth } from '@/providers/AuthProvider';

export default function ProfileScreen() {
  const { isGuest, session, signOut } = useAuth();
  const router = useRouter();
  const { isAdmin, error: roleError, isLoading: isRoleLoading, refresh } = useAdminAccess();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      requireAccount(isGuest, 'your cloud profile');
    }, [isGuest]),
  );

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
      <View style={styles.content}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.comingSoon}>
          {isGuest
            ? 'Your local library is available as a guest. Sign up to use cloud features.'
            : 'Coming soon'}
        </Text>
        {session?.user.email && <Text style={styles.email}>{session.user.email}</Text>}
        {!isGuest && roleError && (
          <>
            <Text accessibilityRole="alert" style={styles.error}>
              Admin status unavailable: {roleError}
            </Text>
            <PrimaryButton title="Retry admin status" onPress={() => void refresh()} />
          </>
        )}
        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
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
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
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
  error: {
    color: Brand.danger,
    fontSize: 14,
    textAlign: 'center',
  },
});
