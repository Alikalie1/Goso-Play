import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const SPLASH_DURATION = 3200;
const LOGO_DURATION = 600;
const logoSource = require('@/assets/images/goso-play-logo.svg');
const splashSource = require('@/assets/images/goso-splash-animated.svg');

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

export function AnimatedSplashOverlay() {
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const splash = <Image style={styles.splashImage} source={splashSource} contentFit="cover" />;

  return animate ? (
    <Animated.View
      entering={splashKeyframe.duration(SPLASH_DURATION).withCallback((finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      })}
      style={styles.splashOverlay}>
      {splash}
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => {
          setAnimate(true);
        });
      }}
      style={styles.splashOverlay}>
      {splash}
    </View>
  );
}

export function AnimatedIcon() {
  return (
    <Animated.View entering={logoKeyframe.duration(LOGO_DURATION)}>
      <Image
        style={styles.appLogo}
        source={logoSource}
        contentFit="contain"
        accessibilityLabel="Goso Play logo"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  appLogo: {
    width: 48,
    height: 48,
  },
  splashImage: {
    width: '100%',
    height: '100%',
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    zIndex: 1000,
  },
});
