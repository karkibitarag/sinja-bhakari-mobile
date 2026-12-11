/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

// Colours from the Figma design file (Koseli Tokens).
// Keys used by the template components (text, background, backgroundElement,
// backgroundSelected, textSecondary) are kept so nothing breaks.
export const Colors = {
  light: {
    text: '#1A1F1C',
    textSecondary: '#5B6661',
    background: '#F4F7F5',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#DCE3DE',
    border: '#DCE3DE',
    primary: '#1E8A4C',
    accent: '#E8A317',
    danger: '#C62828',
    success: '#2E7D4F',
    onPrimary: '#FFFFFF',
  },
  dark: {
    text: '#EEF3F0',
    textSecondary: '#A3B0A8',
    background: '#101512',
    backgroundElement: '#18201B',
    backgroundSelected: '#2A3731',
    border: '#2A3731',
    primary: '#34A565',
    accent: '#E8A317',
    danger: '#FF8A80',
    success: '#3DA66A',
    onPrimary: '#101512',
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
