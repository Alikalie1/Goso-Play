import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { G, Path } from 'react-native-svg';
import { useEffect } from 'react';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedGroup = Animated.createAnimatedComponent(G);
const splashArtwork = require('@/assets/images/goso-splash-animated.svg');

export function AnimatedSplash({ onFinish }: { onFinish: () => void }) {
  const ringProgress = useSharedValue(0);
  const triangleScale = useSharedValue(0.15);
  const nameOpacity = useSharedValue(0);
  const fadeOpacity = useSharedValue(1);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: 1700 * (1 - ringProgress.value),
  }));
  const triangleProps = useAnimatedProps(() => ({
    opacity: triangleScale.value,
    transform: `translate(520 800) scale(${triangleScale.value}) translate(-520 -800)`,
  }));
  const nameStyle = useAnimatedStyle(() => ({
    opacity: nameOpacity.value,
    transform: [{ translateY: (1 - nameOpacity.value) * 12 }],
  }));
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fadeOpacity.value }));

  useEffect(() => {
    ringProgress.value = withDelay(
      120,
      withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) }),
    );
    triangleScale.value = withDelay(1050, withSpring(1, { damping: 7, stiffness: 160 }));
    nameOpacity.value = withDelay(1750, withTiming(1, { duration: 500 }));
    fadeOpacity.value = withDelay(
      3400,
      withTiming(0, { duration: 500 }, (finished) => {
        if (finished) scheduleOnRN(onFinish);
      }),
    );
  }, [fadeOpacity, nameOpacity, onFinish, ringProgress, triangleScale]);

  return (
    <Animated.View
      onLayout={() => {
        void SplashScreen.hideAsync().catch((error: unknown) => {
          console.error('Could not hide the native splash screen.', error);
        });
      }}
      pointerEvents="auto"
      style={[styles.overlay, fadeStyle]}>
      {Platform.OS === 'web' ? (
        <Image source={splashArtwork} contentFit="cover" style={StyleSheet.absoluteFill} />
      ) : (
        <>
          <LinearGradient
            colors={['#7C3AED', '#DB2777']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Svg
            viewBox="0 0 1080 1920"
            preserveAspectRatio="xMidYMid meet"
            style={StyleSheet.absoluteFill}>
            <AnimatedPath
              d="M710 314 A280 280 0 1 0 792 512 L665 512"
              transform="translate(28 288)"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={72}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="1700"
              animatedProps={ringProps}
            />
            <AnimatedGroup animatedProps={triangleProps}>
              <Path
                d="M448 410 L448 614 L592 512 Z"
                transform="translate(28 288)"
                fill="#FBBF24"
                stroke="#FBBF24"
                strokeWidth={30}
                strokeLinejoin="round"
              />
            </AnimatedGroup>
          </Svg>
          <Animated.Text style={[styles.name, nameStyle]}>Goso Play</Animated.Text>
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    zIndex: 1000,
  },
  name: {
    position: 'absolute',
    top: '64%',
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 2,
  },
});
