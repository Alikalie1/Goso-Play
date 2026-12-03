import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdminPlaylistsPanel } from '@/components/admin/AdminPlaylistsPanel';
import { AdminSettingsPanel } from '@/components/admin/AdminSettingsPanel';
import { AdminUsersPanel } from '@/components/admin/AdminUsersPanel';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenNavigation } from '@/components/ScreenNavigation';
import { Brand } from '@/constants/theme';
import { useAdminAccess } from '@/hooks/useAdminAccess';

type AdminDashboardSection = 'playlists' | 'settings' | 'users';

export default function AdminDashboardScreen() {
  const { isAdmin, isSuperAdmin, isLoading, error, refresh } = useAdminAccess();
  const [section, setSection] = useState<AdminDashboardSection>('playlists');

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ScreenNavigation title="ADMIN" />
        <ActivityIndicator color={Brand.gold} size="large" />
        <Text style={styles.helper}>Checking admin access…</Text>
      </SafeAreaView>
    );
  }

  if (error || !isAdmin) {
    return (
      <SafeAreaView style={styles.centered}>
        <ScreenNavigation title="ADMIN" />
        <Text style={styles.heading}>{error ? 'Admin access unavailable' : 'Admin access required'}</Text>
        <Text accessibilityRole={error ? 'alert' : undefined} style={styles.helper}>
          {error ?? 'This account does not have an admin role.'}
        </Text>
        {error && <PrimaryButton title="Retry" onPress={refresh} />}
      </SafeAreaView>
    );
  }

  const sections: { key: AdminDashboardSection; label: string }[] = [
    { key: 'playlists', label: 'Playlists' },
    { key: 'settings', label: 'Settings' },
    ...(isSuperAdmin ? [{ key: 'users' as const, label: 'Users' }] : []),
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScreenNavigation title="ADMIN DASHBOARD" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.intro}>
          <Text style={styles.heading}>Manage Goso Play</Text>
          <Text style={styles.helper}>
            {isSuperAdmin
              ? 'Super admin: manage content and account roles.'
              : 'Admin: manage published content and app settings.'}
          </Text>
        </View>
        <View style={styles.sectionTabs}>
          {sections.map((item) => (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: section === item.key }}
              key={item.key}
              onPress={() => setSection(item.key)}
              style={({ pressed }) => [
                styles.sectionTab,
                section === item.key && styles.selectedTab,
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.sectionText, section === item.key && styles.selectedText]}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
        {section === 'playlists' && <AdminPlaylistsPanel />}
        {section === 'settings' && <AdminSettingsPanel />}
        {section === 'users' && isSuperAdmin && <AdminUsersPanel onRoleChanged={refresh} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: Brand.background,
  },
  content: {
    gap: 20,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  intro: {
    gap: 6,
  },
  heading: {
    color: Brand.text,
    fontSize: 24,
    fontWeight: '800',
  },
  helper: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  sectionTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionTab: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: Brand.surface,
  },
  selectedTab: {
    backgroundColor: Brand.violet,
  },
  pressed: {
    opacity: 0.76,
  },
  sectionText: {
    color: Brand.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  selectedText: {
    color: Brand.text,
  },
});
