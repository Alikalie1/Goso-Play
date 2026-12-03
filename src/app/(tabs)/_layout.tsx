import { SymbolView } from 'expo-symbols';
import { Tabs } from 'expo-router';

import { AppTabBar } from '@/components/AppTabBar';
import { Brand } from '@/constants/theme';

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen
        name="songs"
        options={{
          title: 'Songs',
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: 'music.note.list', android: 'library_music', web: 'music_note' }}
              size={size}
              tintColor={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="videos"
        options={{
          title: 'Videos',
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{ ios: 'film', android: 'video_library', web: 'video_library' }}
              size={size}
              tintColor={color}
            />
          ),
        }}
      />
      <Tabs.Screen name="playlists" options={{ title: 'Playlists' }} />
      <Tabs.Screen name="equalizer" options={{ title: 'Equalizer' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
