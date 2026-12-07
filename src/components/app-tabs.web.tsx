import { Tabs } from 'expo-router';

export default function AppTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: '#14082E' },
        tabBarActiveTintColor: '#FBBF24',
        tabBarInactiveTintColor: '#A99BD1',
      }}>
      <Tabs.Screen name="index" options={{ title: 'Songs' }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
    </Tabs>
  );
}
