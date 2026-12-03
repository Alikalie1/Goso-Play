import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';

const SPLASH_DURATION = 3200;
const LOGO_DURATION = 300;
const splashSource = require('@/assets/images/goso-splash-animated.svg');

const logoKeyframe = new Keyframe({
  0: {
    transform: [{ scale: 0.8 }],
    opacity: 0,
  },
  100: {
    transform: [{ scale: 1 }],
    opacity: 1,
    easing: Easing.out(Easing.cubic),
  },
});

const splashKeyframe = new Keyframe({
  0: {
    opacity: 1,
  },
  80: {
    opacity: 1,
  },
  100: {
    opacity: 0,
    easing: Easing.out(Easing.cubic),
  },
});

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => setVisible(false), SPLASH_DURATION);
    return () => clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  return (
    <Animated.View
      entering={splashKeyframe.duration(SPLASH_DURATION)}
      style={styles.splashOverlay}>
      <Image source={splashSource} contentFit="cover" style={styles.splashImage} />
    </Animated.View>
  );
}

export function AnimatedIcon() {
  return (
    <Animated.View entering={logoKeyframe.duration(LOGO_DURATION)}>
      <Image
        style={styles.logo}
        source={require('@/assets/images/goso-play-logo.svg')}
        contentFit="contain"
        accessibilityLabel="Goso Play logo"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  splashImage: {
    width: '100%',
    height: '100%',
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#7C3AED',
    overflow: 'hidden',
    zIndex: 1000,
  },
  logo: {
    width: 48,
    height: 48,
  },
});
