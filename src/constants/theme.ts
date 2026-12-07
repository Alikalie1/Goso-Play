/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';
import { Platform } from 'react-native';
import { colors, spacing } from '@/theme/tokens';

export const Brand = {
  violet: colors.primary,
  primarySoft: colors.primarySoft,
  pink: '#DB2777',
  gold: colors.accent,
  background: colors.bg,
  surface: colors.surface,
  surfaceRaised: colors.surfaceHigh,
  text: colors.text,
  textMuted: colors.textMuted,
  danger: colors.danger,
  success: colors.success,
} as const;

export const Colors = {
  dark: {
    text: '#F0ABFC',
    background: '#14082E',
    backgroundElement: '#21113B',
    backgroundSelected: '#2A1748',
    textSecondary: '#E0B8F5',
  },
  light: {
    text: '#7C3AED',
    background: '#F8F5FC',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EEE7F7',
    textSecondary: '#6B4E91',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: spacing[1],
  three: spacing[2],
  four: spacing[3],
  five: spacing[4],
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
