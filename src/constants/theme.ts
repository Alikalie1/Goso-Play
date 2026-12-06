/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import {
  DynamicColorIOS,
  Platform,
  PlatformColor,
  type ColorValue,
} from 'react-native';

function adaptiveColor(
  light: string,
  dark: string,
  androidResource: string,
  webVariable: string,
): ColorValue {
  if (Platform.OS === 'ios') return DynamicColorIOS({ light, dark });
  if (Platform.OS === 'android') return PlatformColor(`?attr/${androidResource}`);
  if (Platform.OS === 'web') return `var(--goso-${webVariable})`;
  return dark;
}

export const Brand = {
  violet: '#7C3AED',
  pink: '#DB2777',
  gold: adaptiveColor('#845800', '#FBBF24', 'colorAccent', 'gold'),
  background: adaptiveColor('#F8F5FC', '#14082E', 'colorBackground', 'background'),
  surface: adaptiveColor('#FFFFFF', '#21113B', 'colorBackgroundFloating', 'surface'),
  surfaceRaised: adaptiveColor('#EEE7F7', '#2A1748', 'colorBackgroundFloating', 'surface-raised'),
  text: Platform.OS === 'android'
    ? '#7C3AED'
    : adaptiveColor('#7C3AED', '#F0ABFC', 'textColorPrimary', 'text'),
  textMuted: adaptiveColor('#6B4E91', '#E0B8F5', 'textColorSecondary', 'text-muted'),
  danger: adaptiveColor('#B42344', '#FB7185', 'colorError', 'danger'),
  success: adaptiveColor('#087443', '#34D399', 'colorAccent', 'success'),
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
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
