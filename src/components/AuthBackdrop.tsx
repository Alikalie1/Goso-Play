import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

export function AuthBackdrop() {
  return (
    <>
      <Image
        source={require('@/assets/images/goso-background.png')}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
        accessibilityLabel="Goso Play background"
      />
      <LinearGradient
        colors={['rgba(20,8,46,0.42)', 'rgba(20,8,46,0.96)']}
        locations={[0, 0.9]}
        style={StyleSheet.absoluteFill}
      />
    </>
  );
}
