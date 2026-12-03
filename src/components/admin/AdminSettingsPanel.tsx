import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '@/components/PrimaryButton';
import { Brand } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

type AppSetting = {
  key: string;
  value: unknown;
  description: string;
};

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to save app settings.';
}

export function AdminSettingsPanel() {
  const { session } = useAuth();
  const [settings, setSettings] = useState<AppSetting[]>([]);
  const [key, setKey] = useState('');
  const [jsonValue, setJsonValue] = useState('""');
  const [description, setDescription] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const { data, error: queryError } = await supabase
        .from('app_settings')
        .select('key,value,description')
        .order('key');
      if (queryError) throw queryError;
      setSettings((data ?? []) as AppSetting[]);
      setError(null);
    } catch (loadError: unknown) {
      setError(messageFrom(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const selectSetting = (setting: AppSetting) => {
    setSelectedKey(setting.key);
    setKey(setting.key);
    setJsonValue(JSON.stringify(setting.value, null, 2));
    setDescription(setting.description);
    setError(null);
    setMessage(null);
  };

  const startNew = () => {
    setSelectedKey(null);
    setKey('');
    setJsonValue('""');
    setDescription('');
    setError(null);
    setMessage(null);
  };

  const saveSetting = async () => {
    if (!supabase || !session) {
      setError('A signed-in admin session is required.');
      return;
    }

    let value: unknown;
    try {
      value = JSON.parse(jsonValue);
    } catch {
      setError('Value must be valid JSON. Use quotes around text values.');
      return;
    }

    const normalizedKey = key.trim();
    if (!normalizedKey) {
      setError('Enter a settings key.');
      return;
    }

    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const { error: saveError } = await supabase.from('app_settings').upsert(
        {
          key: normalizedKey,
          value,
          description: description.trim(),
          updated_by: session.user.id,
        },
        { onConflict: 'key' },
      );
      if (saveError) throw saveError;
      setSelectedKey(normalizedKey);
      setMessage('Setting saved.');
      await loadSettings();
    } catch (saveError: unknown) {
      setError(messageFrom(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const deleteSetting = async () => {
    if (!supabase || !selectedKey) return;
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const { error: deleteError } = await supabase
        .from('app_settings')
        .delete()
        .eq('key', selectedKey);
      if (deleteError) throw deleteError;
      startNew();
      setMessage('Setting deleted.');
      await loadSettings();
    } catch (deleteError: unknown) {
      setError(messageFrom(deleteError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Public app settings</Text>
      <Text style={styles.helper}>
        Values are JSON. The app reads `auth_tagline` and `home_announcement`.
      </Text>

      <View style={styles.settingsList}>
        {isLoading ? (
          <Text style={styles.muted}>Loading settings…</Text>
        ) : settings.length === 0 ? (
          <Text style={styles.muted}>No settings are available yet.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.settingRows}>
              {settings.map((setting) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedKey === setting.key }}
                  key={setting.key}
                  onPress={() => selectSetting(setting)}
                  style={({ pressed }) => [
                    styles.settingChip,
                    selectedKey === setting.key && styles.selectedChip,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.settingChipText}>{setting.key}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        )}
      </View>

      <TextInput
        autoCapitalize="none"
        onChangeText={setKey}
        placeholder="setting.key"
        placeholderTextColor={Brand.textMuted}
        style={styles.input}
        value={key}
      />
      <TextInput
        onChangeText={setDescription}
        placeholder="Description"
        placeholderTextColor={Brand.textMuted}
        style={styles.input}
        value={description}
      />
      <TextInput
        multiline
        onChangeText={setJsonValue}
        placeholder={'"Your value"'}
        placeholderTextColor={Brand.textMuted}
        style={[styles.input, styles.jsonInput]}
        textAlignVertical="top"
        value={jsonValue}
      />

      {error && (
        <>
          <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
          <PrimaryButton title="Reload settings" onPress={() => void loadSettings()} loading={isLoading} />
        </>
      )}
      {message && <Text accessibilityRole="status" style={styles.success}>{message}</Text>}
      <View style={styles.actions}>
        <View style={styles.action}>
          <PrimaryButton title="Save setting" onPress={() => void saveSetting()} loading={isSaving} />
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={isSaving}
          onPress={startNew}
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
          <Text style={styles.secondaryText}>New</Text>
        </Pressable>
        {selectedKey && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete selected setting"
            disabled={isSaving}
            onPress={() => void deleteSetting()}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        )}
      </View>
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
  settingsList: {
    minHeight: 38,
    justifyContent: 'center',
  },
  settingRows: {
    flexDirection: 'row',
    gap: 8,
  },
  settingChip: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: Brand.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectedChip: {
    borderColor: Brand.gold,
  },
  settingChipText: {
    color: Brand.text,
    fontSize: 12,
  },
  muted: {
    color: Brand.textMuted,
    fontSize: 13,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    backgroundColor: Brand.surface,
    color: Brand.text,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
  },
  jsonInput: {
    minHeight: 110,
    fontFamily: 'monospace',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  action: {
    flexGrow: 1,
    minWidth: 150,
  },
  secondaryButton: {
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Brand.surfaceRaised,
  },
  pressed: {
    opacity: 0.72,
  },
  secondaryText: {
    color: Brand.text,
    fontWeight: '700',
  },
  deleteText: {
    color: Brand.danger,
    fontWeight: '700',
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
