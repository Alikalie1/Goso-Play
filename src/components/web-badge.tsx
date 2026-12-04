import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { ThemedView } from './themed-view';

import { Spacing } from '@/constants/theme';

export function WebBadge() {
  return (
    <ThemedView style={styles.container}>
      <Image
        source={require('@/assets/images/goso-play-logo.svg')}
        contentFit="contain"
        accessibilityLabel="Goso Play logo"
        style={styles.badgeImage}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.five,
    alignItems: 'center',
  },
  badgeImage: {
    width: 84,
    height: 84,
  },
});
