import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

export function GosoLogo() {
  return (
    <Image
      source={require('@/assets/images/goso-play-logo.svg')}
      contentFit="contain"
      accessibilityLabel="Goso Play logo"
      style={styles.logo}
    />
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 84,
    height: 84,
  },
});
