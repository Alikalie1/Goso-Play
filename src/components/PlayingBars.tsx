import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { Brand } from '@/constants/theme';

export function PlayingBars() {
  const [levels] = useState(() =>
    Array.from({ length: 3 }, () => new Animated.Value(0.35)),
  );

  useEffect(() => {
    const animations = levels.map((level, index) => {
      const up = Animated.timing(level, {
        toValue: index === 1 ? 1 : 0.75,
        duration: 180 + index * 45,
        useNativeDriver: true,
      });
      const down = Animated.timing(level, {
        toValue: 0.2,
        duration: 210 + index * 35,
        useNativeDriver: true,
      });
      const loop = Animated.loop(Animated.sequence(index % 2 ? [down, up] : [up, down]));
      loop.start();
      return loop;
    });
    return () => animations.forEach((animation) => animation.stop());
  }, [levels]);

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {levels.map((level, index) => (
        <Animated.View
          key={index}
          style={[styles.bar, { transform: [{ scaleY: level }] }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
    paddingBottom: 11,
    borderRadius: 13,
    backgroundColor: 'rgba(20,8,46,0.55)',
  },
  bar: {
    width: 3,
    height: 15,
    borderRadius: 2,
    backgroundColor: Brand.gold,
  },
});
