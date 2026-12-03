import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MiniPlayer } from '@/components/MiniPlayer';
import { Brand } from '@/constants/theme';

type AppTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

function getTabConfig(name: string) {
  switch (name) {
    case 'songs':
      return {
        label: 'Songs',
        icon: { ios: 'music.note.list', android: 'library_music', web: 'music_note' } as const,
      };
    case 'videos':
      return {
        label: 'Videos',
        icon: { ios: 'film', android: 'video_library', web: 'video_library' } as const,
      };
    case 'playlists':
      return {
        label: 'Playlists',
        icon: { ios: 'music.note.list', android: 'queue_music', web: 'queue_music' } as const,
      };
    case 'equalizer':
      return {
        label: 'Equalizer',
        icon: { ios: 'slider.horizontal.3', android: 'equalizer', web: 'tune' } as const,
      };
    case 'profile':
      return {
        label: 'Profile',
        icon: { ios: 'person.crop.circle', android: 'person', web: 'person' } as const,
      };
    default:
      return {
        label: name,
        icon: { ios: 'circle', android: 'circle', web: 'circle' } as const,
      };
  }
}

export function AppTabBar({ state, emitter, navigateToTab }: AppTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <MiniPlayer />
      <View style={[styles.tabs, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {state.routes.map((route, index) => {
          const tab = getTabConfig(route.name);
          const focused = state.index === index;
          const color = focused ? '#D8B4FE' : Brand.textMuted;
          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: focused }}
              key={route.key}
              onPress={onPress}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
              <SymbolView
                name={tab.icon}
                size={21}
                tintColor={color}
              />
              <Text style={[styles.label, { color }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Brand.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  tabs: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Brand.surface,
    paddingTop: 7,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pressed: {
    opacity: 0.72,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
  },
});
