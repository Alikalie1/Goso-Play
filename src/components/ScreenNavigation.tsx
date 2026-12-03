import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/theme';

type ScreenNavigationProps = {
  title?: string;
  fallbackHref?: Href;
  showHome?: boolean;
};

export function ScreenNavigation({
  title,
  fallbackHref = '/(tabs)/songs',
  showHome = true,
}: ScreenNavigationProps) {
  const router = useRouter();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(fallbackHref);
  };

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        onPress={goBack}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Text style={styles.buttonText}>Back</Text>
      </Pressable>
      {title ? <Text numberOfLines={1} style={styles.title}>{title}</Text> : <View style={styles.spacer} />}
      {showHome ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to Songs"
          onPress={() => router.replace('/(tabs)/songs')}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>Home</Text>
        </Pressable>
      ) : (
        <View style={styles.spacer} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
  },
  button: {
    minWidth: 62,
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: Brand.surface,
  },
  pressed: {
    opacity: 0.72,
  },
  buttonText: {
    color: Brand.text,
    fontSize: 13,
    fontWeight: '700',
  },
  title: {
    flex: 1,
    color: Brand.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
  },
  spacer: {
    width: 62,
  },
});
