import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePlayer } from '@/components/PlayerProvider';
import { PrimaryButton } from '@/components/PrimaryButton';
import {
  EQ_PRESETS,
  EqualizerPanel,
  type EqualizerValue,
} from '@/components/EqualizerPanel';
import { Brand } from '@/constants/theme';
import {
  deleteEqPreset,
  getEqPresets,
  getSettings,
  saveEqPreset,
  saveSettings,
  type EqPreset,
} from '@/lib/cloud';
import { requireAccount } from '@/lib/requireAccount';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';

const VOLUME_PRESETS = [
  { label: 'Quiet', value: 0.25 },
  { label: 'Balanced', value: 0.65 },
  { label: 'Full', value: 1 },
] as const;

const VOLUME_STEP = 0.05;

function validGains(value: unknown): value is number[] {
  return Array.isArray(value)
    && value.length === 5
    && value.every((band: unknown) => typeof band === 'number' && Number.isFinite(band));
}

export default function EqualizerScreen() {
  const { currentTrack, error, setVolume, volume } = usePlayer();
  const { isGuest, session } = useAuth();
  const { colorScheme } = useAppTheme();
  const userId = session?.user.id;
  const [sliderWidth, setSliderWidth] = useState(1);
  const [presets, setPresets] = useState<EqPreset[]>([]);
  const [presetName, setPresetName] = useState('');
  const [activePreset, setActivePreset] = useState('Flat');
  const [eqValue, setEqValue] = useState<EqualizerValue>({
    enabled: true,
    gains: [0, 0, 0, 0, 0],
    bass: 30,
  });
  const [presetsLoadedForUserId, setPresetsLoadedForUserId] = useState<string | null>(null);
  const [isSavingPreset, setIsSavingPreset] = useState(false);
  const [deletePresetId, setDeletePresetId] = useState<string | null>(null);
  const [presetError, setPresetError] = useState<string | null>(null);
  const [presetMessage, setPresetMessage] = useState<string | null>(null);
  const volumePercent = Math.round(volume * 100);
  const isLoadingPresets = Boolean(userId && !isGuest && presetsLoadedForUserId !== userId);

  useEffect(() => {
    let active = true;
    if (!userId || isGuest) {
      return () => {
        active = false;
      };
    }
    void Promise.all([getEqPresets(), getSettings()])
      .then(([nextPresets, settings]) => {
        if (active) {
          setPresets(nextPresets);
          const currentPreset = settings?.active_eq_preset ?? 'Flat';
          const selected = nextPresets.find((preset) => preset.name === currentPreset);
          const gains = selected && validGains(selected.bands)
            ? selected.bands
            : EQ_PRESETS[currentPreset];
          if (gains) {
            setActivePreset(currentPreset);
            setEqValue((current) => ({
              ...current,
              gains: gains.map((gain) => Math.max(-12, Math.min(12, gain))),
              bass: selected
                ? Math.max(0, Math.min(100, selected.bass_boost / 10))
                : currentPreset === 'Bass'
                  ? 72
                  : 30,
            }));
          } else {
            setActivePreset('Flat');
          }
          setPresetError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setPresetError(
            loadError instanceof Error ? loadError.message : 'Unable to load saved presets.',
          );
        }
      })
      .finally(() => {
        if (active) setPresetsLoadedForUserId(userId);
      });
    return () => {
      active = false;
    };
  }, [isGuest, userId]);

  const adjustVolume = (amount: number) => setVolume(volume + amount);

  const saveActivePreset = async (name: string) => {
    if (!userId || isGuest || name === 'Custom') return;
    try {
      await saveSettings({ active_eq_preset: name });
      setPresetError(null);
    } catch (saveError: unknown) {
      setPresetError(
        saveError instanceof Error ? saveError.message : 'Unable to save the active preset.',
      );
    }
  };

  const handlePresetChange = (name: string) => {
    setActivePreset(name);
    void saveActivePreset(name);
  };

  const applySavedPreset = async (preset: EqPreset) => {
    if (!validGains(preset.bands)) {
      setPresetError(`The saved preset "${preset.name}" has invalid band values.`);
      return;
    }
    setEqValue((current) => ({
      ...current,
      gains: preset.bands.map((gain) => Math.max(-12, Math.min(12, gain))),
      bass: Math.max(0, Math.min(100, preset.bass_boost / 10)),
    }));
    handlePresetChange(preset.name);
  };

  const createPreset = async () => {
    if (!userId || isGuest) {
      requireAccount(isGuest, 'saved equalizer presets');
      return;
    }
    if (!presetName.trim()) {
      setPresetError('Enter a name for this preset.');
      return;
    }
    setIsSavingPreset(true);
    setPresetError(null);
    setPresetMessage(null);
    try {
      const preset = await saveEqPreset(
        presetName,
        eqValue.gains,
        Math.round(eqValue.bass * 10),
      );
      setPresets((current) => [...current, preset]);
      setActivePreset(preset.name);
      await saveSettings({ active_eq_preset: preset.name });
      setPresetName('');
      setPresetMessage('Preset saved to your account.');
    } catch (saveError: unknown) {
      setPresetError(saveError instanceof Error ? saveError.message : 'Unable to save preset.');
    } finally {
      setIsSavingPreset(false);
    }
  };

  const removePreset = async (presetId: string) => {
    setIsSavingPreset(true);
    setPresetError(null);
    try {
      await deleteEqPreset(presetId);
      setPresets((current) => current.filter((preset) => preset.id !== presetId));
      setDeletePresetId(null);
      setPresetMessage('Preset deleted.');
    } catch (deleteError: unknown) {
      setPresetError(deleteError instanceof Error ? deleteError.message : 'Unable to delete preset.');
    } finally {
      setIsSavingPreset(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>GOSO PLAY</Text>
          <Text style={styles.title}>Equalizer</Text>
          <Text style={styles.description}>
            Shape your sound with five adjustable bands. These controls are visual for now and
            do not change playback audio.
          </Text>
        </View>

        <EqualizerPanel
          theme={colorScheme}
          value={eqValue}
          preset={activePreset}
          onChange={setEqValue}
          onPresetChange={handlePresetChange}
        />

        <View style={styles.card}>
          <View style={styles.cardHeading}>
            <View>
              <Text style={styles.cardTitle}>Playback volume</Text>
              <Text style={styles.trackName} numberOfLines={1}>
                {currentTrack?.title ?? 'Applies to your next song'}
              </Text>
            </View>
            <Text accessibilityLiveRegion="polite" style={styles.percentage}>
              {volumePercent}%
            </Text>
          </View>

          <View style={styles.volumeControls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Decrease playback volume"
              accessibilityState={{ disabled: volume <= 0 }}
              disabled={volume <= 0}
              onPress={() => adjustVolume(-VOLUME_STEP)}
              style={({ pressed }) => [
                styles.adjustButton,
                pressed && styles.pressed,
                volume <= 0 && styles.disabled,
              ]}>
              <Text style={styles.adjustText}>−</Text>
            </Pressable>

            <Pressable
              accessibilityRole="adjustable"
              accessibilityLabel="Playback volume"
              accessibilityValue={{ min: 0, max: 100, now: volumePercent }}
              onAccessibilityAction={({ nativeEvent }) => {
                if (nativeEvent.actionName === 'increment') adjustVolume(VOLUME_STEP);
                if (nativeEvent.actionName === 'decrement') adjustVolume(-VOLUME_STEP);
              }}
              accessibilityActions={[
                { name: 'increment', label: 'Increase volume' },
                { name: 'decrement', label: 'Decrease volume' },
              ]}
              onLayout={(event) => setSliderWidth(event.nativeEvent.layout.width)}
              onPress={(event) =>
                setVolume(event.nativeEvent.locationX / Math.max(sliderWidth, 1))
              }
              style={styles.sliderTrack}>
              <LinearGradient
                colors={[Brand.violet, Brand.pink]}
                end={{ x: 1, y: 0 }}
                start={{ x: 0, y: 0 }}
                style={[styles.sliderFill, { width: `${volumePercent}%` }]}
              />
              <View style={[styles.sliderThumb, { left: `${volumePercent}%` }]} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase playback volume"
              accessibilityState={{ disabled: volume >= 1 }}
              disabled={volume >= 1}
              onPress={() => adjustVolume(VOLUME_STEP)}
              style={({ pressed }) => [
                styles.adjustButton,
                pressed && styles.pressed,
                volume >= 1 && styles.disabled,
              ]}>
              <Text style={styles.adjustText}>+</Text>
            </Pressable>
          </View>

          <View style={styles.rangeLabels}>
            <Text style={styles.secondaryText}>0%</Text>
            <Text style={styles.secondaryText}>100%</Text>
          </View>

          <Text style={styles.sectionLabel}>Quick volume</Text>
          <View style={styles.presetRow}>
            {VOLUME_PRESETS.map((preset) => {
              const selected = Math.abs(volume - preset.value) < 0.005;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Set volume to ${preset.label}, ${Math.round(preset.value * 100)} percent`}
                  accessibilityState={{ selected }}
                  key={preset.label}
                  onPress={() => setVolume(preset.value)}
                  style={({ pressed }) => [
                    styles.preset,
                    selected && styles.selectedPreset,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.presetLabel, selected && styles.selectedPresetLabel]}>
                    {preset.label}
                  </Text>
                  <Text style={[styles.presetValue, selected && styles.selectedPresetLabel]}>
                    {Math.round(preset.value * 100)}%
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <Text style={styles.note}>
          These controls affect local audio volume only. Video playback and device volume use
          their own controls.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Saved EQ presets</Text>
          <Text style={styles.note}>
            Presets sync to your Supabase account. The active preset and bass boost are saved with
            your settings.
          </Text>
          {!userId || isGuest ? (
            <PrimaryButton
              title="Sign up to sync presets"
              onPress={() => requireAccount(isGuest, 'saved equalizer presets')}
            />
          ) : (
            <>
              {isLoadingPresets ? (
                <Text style={styles.secondaryText}>Loading saved presets…</Text>
              ) : presets.length === 0 ? (
                <Text style={styles.secondaryText}>No saved presets yet.</Text>
              ) : (
                presets.map((preset) => (
                  <View key={preset.id} style={styles.presetEntry}>
                    <View style={styles.trackDetails}>
                      <Text style={styles.presetLabel}>{preset.name}</Text>
                      <Text style={styles.secondaryText}>
                        {preset.bands.join(' · ')} dB · Bass {Math.round(preset.bass_boost / 10)}%
                      </Text>
                    </View>
                    <View style={styles.presetActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Apply ${preset.name} preset`}
                        onPress={() => void applySavedPreset(preset)}
                        style={({ pressed }) => [styles.deleteAction, pressed && styles.pressed]}>
                        <Text style={styles.applyText}>Apply</Text>
                      </Pressable>
                      {deletePresetId === preset.id ? (
                        <>
                          <Pressable
                            accessibilityRole="button"
                            disabled={isSavingPreset}
                            onPress={() => void removePreset(preset.id)}
                            style={({ pressed }) => [styles.deleteAction, pressed && styles.pressed]}>
                            <Text style={styles.deleteText}>Confirm</Text>
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => setDeletePresetId(null)}
                            style={({ pressed }) => [styles.deleteAction, pressed && styles.pressed]}>
                            <Text style={styles.secondaryText}>Cancel</Text>
                          </Pressable>
                        </>
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Delete ${preset.name}`}
                          disabled={isSavingPreset}
                          onPress={() => setDeletePresetId(preset.id)}
                          style={({ pressed }) => [styles.deleteAction, pressed && styles.pressed]}>
                          <Text style={styles.deleteText}>Delete</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                ))
              )}
              <TextInput
                onChangeText={setPresetName}
                placeholder="Preset name"
                placeholderTextColor={Brand.textMuted}
                style={styles.input}
                value={presetName}
              />
              <PrimaryButton
                title="Save EQ preset"
                onPress={() => void createPreset()}
                loading={isSavingPreset}
              />
            </>
          )}
          {presetError && <Text accessibilityRole="alert" style={styles.error}>{presetError}</Text>}
          {presetMessage && <Text accessibilityRole="status" style={styles.success}>{presetMessage}</Text>}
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
    gap: 22,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 36,
  },
  header: {
    gap: 8,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 560,
  },
  eyebrow: {
    color: Brand.gold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  title: {
    color: Brand.text,
    fontSize: 28,
    fontWeight: '800',
  },
  description: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  card: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 560,
    gap: 22,
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: Brand.surface,
  },
  cardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTitle: {
    color: Brand.text,
    fontSize: 18,
    fontWeight: '700',
  },
  trackName: {
    maxWidth: 320,
    marginTop: 5,
    color: Brand.textMuted,
    fontSize: 13,
  },
  percentage: {
    color: Brand.gold,
    fontSize: 24,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  volumeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  adjustButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: Brand.surfaceRaised,
  },
  adjustText: {
    color: Brand.text,
    fontSize: 24,
    fontWeight: '600',
    lineHeight: 28,
  },
  sliderTrack: {
    flex: 1,
    height: 30,
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#120822',
  },
  sliderFill: {
    height: 8,
    borderRadius: 4,
  },
  sliderThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    marginLeft: -9,
    borderWidth: 3,
    borderColor: Brand.text,
    borderRadius: 9,
    backgroundColor: Brand.pink,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -14,
  },
  secondaryText: {
    color: Brand.textMuted,
    fontSize: 12,
  },
  sectionLabel: {
    marginBottom: -12,
    color: Brand.text,
    fontSize: 13,
    fontWeight: '700',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  presetEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  trackDetails: {
    flex: 1,
    gap: 4,
  },
  presetActions: {
    flexDirection: 'row',
    gap: 4,
  },
  deleteAction: {
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  deleteText: {
    color: Brand.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  applyText: {
    color: Brand.violet,
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    backgroundColor: Brand.surfaceRaised,
    color: Brand.text,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  preset: {
    flex: 1,
    minWidth: 90,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: Brand.surfaceRaised,
  },
  selectedPreset: {
    borderColor: Brand.gold,
    backgroundColor: '#3A2455',
  },
  presetLabel: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '700',
  },
  presetValue: {
    color: Brand.textMuted,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  selectedPresetLabel: {
    color: Brand.gold,
  },
  pressed: {
    opacity: 0.76,
  },
  disabled: {
    opacity: 0.45,
  },
  error: {
    alignSelf: 'center',
    maxWidth: 560,
    color: Brand.danger,
    fontSize: 13,
  },
  success: {
    alignSelf: 'center',
    maxWidth: 560,
    color: Brand.success,
    fontSize: 13,
  },
  note: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 560,
    color: Brand.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
});
