import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import type { AppRole } from '@/hooks/useAdminAccess';

type AdminProfile = {
  id: string;
  email: string;
  full_name: string;
  gender: string | null;
  role: AppRole;
};

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to update account roles.';
}

export function AdminUsersPanel({ onRoleChanged }: { onRoleChanged: () => void }) {
  const { session } = useAuth();
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [targetRole, setTargetRole] = useState<AppRole>('user');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const { data, error: queryError } = await supabase
        .from('profiles')
        .select('id,email,full_name,gender,role')
        .order('created_at', { ascending: false });
      if (queryError) throw queryError;
      setProfiles((data ?? []) as AdminProfile[]);
      setError(null);
    } catch (loadError: unknown) {
      setError(messageFrom(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const selectProfile = (profile: AdminProfile) => {
    setSelectedId(profile.id);
    setTargetRole(profile.role);
    setError(null);
    setMessage(null);
  };

  const saveRole = async () => {
    if (!supabase || !selectedId || !session) {
      setError('Select an account to update.');
      return;
    }
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ role: targetRole })
        .eq('id', selectedId);
      if (updateError) throw updateError;
      setMessage('Account role updated.');
      await loadProfiles();
      onRoleChanged();
    } catch (updateError: unknown) {
      setError(messageFrom(updateError));
    } finally {
      setIsSaving(false);
    }
  };

  const selectedProfile = profiles.find((profile) => profile.id === selectedId);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>User accounts</Text>
      <Text style={styles.helper}>
        Super admins can promote users to admin or super admin. Admins do not manage roles.
      </Text>

      {isLoading ? (
        <Text style={styles.muted}>Loading accounts…</Text>
      ) : profiles.length === 0 ? (
        <Text style={styles.muted}>No accounts found.</Text>
      ) : (
        <ScrollView style={styles.profilesList}>
          {profiles.map((profile) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: selectedId === profile.id }}
              key={profile.id}
              onPress={() => selectProfile(profile)}
              style={({ pressed }) => [
                styles.profileRow,
                selectedId === profile.id && styles.selectedRow,
                pressed && styles.pressed,
              ]}>
              <View style={styles.profileDetails}>
                <Text numberOfLines={1} style={styles.profileName}>
                  {profile.full_name || profile.email}
                </Text>
                <Text numberOfLines={1} style={styles.muted}>{profile.email}</Text>
              </View>
              <Text style={styles.role}>{profile.role.replace('_', ' ')}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {selectedProfile && (
        <View style={styles.roleEditor}>
          <Text style={styles.profileName}>
            Role for {selectedProfile.full_name || selectedProfile.email}
          </Text>
          <View style={styles.roleOptions}>
            {(['user', 'admin', 'super_admin'] as const).map((role) => (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: targetRole === role }}
                disabled={isSaving}
                key={role}
                onPress={() => setTargetRole(role)}
                style={({ pressed }) => [
                  styles.roleOption,
                  targetRole === role && styles.selectedRole,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.roleOptionText}>{role.replace('_', ' ')}</Text>
              </Pressable>
            ))}
          </View>
          {selectedProfile.id === session?.user.id && (
            <Text style={styles.warning}>
              Changing your own role may remove access to this dashboard.
            </Text>
          )}
          <PrimaryButton title="Save role" onPress={() => void saveRole()} loading={isSaving} />
        </View>
      )}

      {error && (
        <>
          <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
          <PrimaryButton title="Reload accounts" onPress={() => void loadProfiles()} loading={isLoading} />
        </>
      )}
      {message && <Text accessibilityRole="status" style={styles.success}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    paddingBottom: 24,
  },
  heading: {
    color: Brand.text,
    fontSize: 20,
    fontWeight: '800',
  },
  helper: {
    color: Brand.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  profilesList: {
    maxHeight: 300,
    borderRadius: 14,
    backgroundColor: Brand.surface,
  },
  profileRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  selectedRow: {
    backgroundColor: Brand.surfaceRaised,
  },
  pressed: {
    opacity: 0.76,
  },
  profileDetails: {
    flex: 1,
    gap: 4,
  },
  profileName: {
    color: Brand.text,
    fontSize: 14,
    fontWeight: '700',
  },
  muted: {
    color: Brand.textMuted,
    fontSize: 12,
  },
  role: {
    color: Brand.gold,
    fontSize: 11,
    textTransform: 'capitalize',
  },
  roleEditor: {
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: Brand.surfaceRaised,
  },
  roleOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleOption: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
  },
  selectedRole: {
    borderColor: Brand.violet,
    backgroundColor: Brand.violet,
  },
  roleOptionText: {
    color: Brand.text,
    fontSize: 12,
    textTransform: 'capitalize',
  },
  warning: {
    color: Brand.gold,
    fontSize: 12,
    lineHeight: 18,
  },
  error: {
    color: Brand.danger,
    fontSize: 13,
  },
  success: {
    color: Brand.success,
    fontSize: 13,
  },
});
